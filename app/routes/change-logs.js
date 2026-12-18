import joi from "joi";
import { getChangeLogSearch, setChangeLogSearch } from "../session/index.js";
import { sessionKeys } from "../session/keys.js";
import { config } from "../config/index.js";
import { getChangeLogs } from "../api/change-logs.js";
import { getPagination, getPagingData } from "../pagination.js";
import { getChangeLogTableHeader, getChangeLogTableRows } from "./models/changelogs-list.js";
import { getAgreementTypeOptions } from "./utils/get-agreement-type-options.js";
import { getChangeTypeOptions, getChangeStatusOptions } from "./utils/get-change-log-options.js";
import { permissions } from "../auth/permissions.js";
import { AGREEMENT_TYPE, CHANGELOG_TYPE, CHANGELOG_STATUS } from "../constants/index.js";
import { StatusCodes } from "http-status-codes";

const { administrator, authoriser, processor, recommender, user } = permissions;
const displayPageSize = config.get("displayPageSizeChangeLogs");
const { changeLogSearch } = sessionKeys;
const viewTemplate = "change-logs";
const currentPath = `/${viewTemplate}`;

const getViewData = async (request) => {
  const { page } = request.query;
  const returnPage = viewTemplate;
  const { limit, offset } = getPagination(page, displayPageSize);

  const sort = getChangeLogSearch(request, changeLogSearch.sort) ?? {
    field: "claim date",
    direction: "DESC",
  };
  const agreementType =
    getChangeLogSearch(request, changeLogSearch.agreementType) ?? AGREEMENT_TYPE.ALL;
  const changeType =
    getChangeLogSearch(request, changeLogSearch.changeType) ?? CHANGELOG_TYPE.ALL.value;
  const changeStatus =
    getChangeLogSearch(request, changeLogSearch.changeStatus) ?? CHANGELOG_STATUS.ALL.value;

  const header = getChangeLogTableHeader(sort);
  const agreementTypeOptions = getAgreementTypeOptions(agreementType);
  const changeTypeOptions = getChangeTypeOptions(changeType);
  const changeStatusOptions = getChangeStatusOptions(changeStatus);

  const emptyViewData = () => ({
    header,
    rows: [],
    ...getPagingData(0, limit, request.query),
    error: "No changes found based on selected filters.",
    total: 0,
    agreementTypeOptions,
    changeTypeOptions,
    changeStatusOptions,
  });

  const { changelogs, total } = await getChangeLogs(
    { agreementType, changeType, changeStatus },
    limit,
    offset,
    sort,
    request.logger,
  );

  if (total === 0) {
    return emptyViewData();
  }

  const rows = getChangeLogTableRows(changelogs, page, returnPage);
  const { previous, next, pages } = getPagingData(total, limit, request.query);

  return {
    header,
    rows,
    previous,
    next,
    pages,
    error: null,
    total,
    agreementTypeOptions,
    changeTypeOptions,
    changeStatusOptions,
  };
};

export const changeLogsRoutes = [
  {
    method: "GET",
    path: currentPath,
    options: {
      auth: {
        scope: [administrator, authoriser, processor, recommender, user],
      },
      validate: {
        query: joi.object({
          page: joi.number().greater(0).default(1),
          limit: joi.number().greater(0).default(displayPageSize),
        }),
      },
      handler: async (request, h) => {
        try {
          const viewData = await getViewData(request);
          return h.view("change-logs", viewData);
        } catch (err) {
          request.logger.error({ err });
          throw err;
        }
      },
    },
  },
  {
    method: "GET",
    path: `${currentPath}/sort/{field}/{direction}`,
    options: {
      auth: {
        scope: [administrator, processor, user, recommender, authoriser],
      },
      validate: {
        params: joi.object({
          field: joi.string(),
          direction: joi.string(),
        }),
      },
      handler: async (request) => {
        request.params.direction = request.params.direction !== "descending" ? "DESC" : "ASC";
        setChangeLogSearch(request, changeLogSearch.sort, request.params);
        return 1; // NOSONAR
      },
    },
  },
  {
    method: "GET",
    path: `${currentPath}/clear`,
    options: {
      auth: {
        scope: [administrator, authoriser, processor, recommender, user],
      },
      validate: {
        query: joi.object({
          page: joi.number().greater(0).default(1),
          limit: joi.number().greater(0).default(displayPageSize),
        }),
      },
      handler: async (request, h) => {
        try {
          setChangeLogSearch(request, changeLogSearch.agreementType, AGREEMENT_TYPE.ALL);
          setChangeLogSearch(request, changeLogSearch.changeType, CHANGELOG_TYPE.ALL.value);
          setChangeLogSearch(request, changeLogSearch.changeStatus, CHANGELOG_STATUS.ALL.value);
          const viewData = await getViewData(request);
          return h.view(viewTemplate, viewData);
        } catch (err) {
          request.logger.error({ err });
          throw err;
        }
      },
    },
  },
  {
    method: "POST",
    path: `${currentPath}`,
    options: {
      auth: {
        scope: [administrator, processor, user, recommender, authoriser],
      },
      validate: {
        query: joi.object({
          page: joi.number().greater(0).default(1),
          limit: joi.number().greater(0).default(displayPageSize),
        }),
      },
      handler: async (request, h) => {
        try {
          const agreementType = request.payload?.agreementType ?? AGREEMENT_TYPE.ALL;
          const changeType = request.payload?.changeType ?? CHANGELOG_TYPE.ALL.value;
          const changeStatus = request.payload?.changeStatus ?? CHANGELOG_STATUS.ALL.value;

          setChangeLogSearch(request, changeLogSearch.agreementType, agreementType);
          setChangeLogSearch(request, changeLogSearch.changeType, changeType);
          setChangeLogSearch(request, changeLogSearch.changeStatus, changeStatus);

          const viewData = await getViewData(request);
          return h.view(viewTemplate, viewData);
        } catch (error) {
          request.logger.error({ error });

          return h
            .view(viewTemplate, { ...request.payload, error })
            .code(StatusCodes.BAD_REQUEST)
            .takeover();
        }
      },
    },
  },
];
