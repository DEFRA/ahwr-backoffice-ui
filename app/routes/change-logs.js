import joi from "joi";
import { getClaimSearch, setClaimSearch } from "../session/index.js";
import { sessionKeys } from "../session/keys.js";
import { config } from "../config/index.js";
import { getClaims } from "../api/claims.js";
import { getPagination, getPagingData } from "../pagination.js";
import { searchValidation } from "../lib/search-validation.js";
import { getClaimTableHeader, getClaimTableRows } from "./models/claim-list.js";
import { getAgreementTypeOptions } from "./utils/get-agreement-type-options.js";
import { getChangeTypeOptions, getChangeStatusOptions } from "./utils/get-change-log-options.js";
import { permissions } from "../auth/permissions.js";
import { AGREEMENT_TYPE, CLAIM_TYPE, FLAG, SPECIES } from "../constants/index.js";
import { StatusCodes } from "http-status-codes";
import { getClaimStatusOptions, SEARCH_STATUS } from "./utils/get-claim-status-options.js";
import {
  extractDateRangeParts,
  buildDateFilter,
  resolveDateRange,
  emptyDateParts,
} from "./utils/date-filter.js";
import { getSpeciesOptions } from "./utils/get-species-options.js";
import { getClaimTypeOptions } from "./utils/get-claim-type-options.js";
import { getClaimFlagOptions } from "./utils/get-claim-flag-options.js";

const { administrator, authoriser, processor, recommender, user } = permissions;
const displayPageSize = config.get("displayPageSize");
const { claimSearch } = sessionKeys;
const viewTemplate = "change-logs";
const currentPath = `/${viewTemplate}`;

// claims basic search supports claim number and SBI only; every other term returns no results
const SUPPORTED_SEARCH_TYPES = new Set(["ref", "sbi", "reset"]);

const getViewData = async (request) => {
  const { page } = request.query;
  const returnPage = viewTemplate;
  const { limit, offset } = getPagination(page);

  const searchText = getClaimSearch(request, claimSearch.searchText);
  // an empty/absent stored type means no basic-search term is active; treat it as the show-all "reset" type
  const searchType = getClaimSearch(request, claimSearch.searchType) || "reset";
  const sort = getClaimSearch(request, claimSearch.sort);
  const agreementType = getClaimSearch(request, claimSearch.agreementType) ?? AGREEMENT_TYPE.ALL;
  const claimType = getClaimSearch(request, claimSearch.claimType) ?? CLAIM_TYPE.ALL;
  const species = getClaimSearch(request, claimSearch.species) ?? SPECIES.ALL;
  const flag = getClaimSearch(request, claimSearch.flag) ?? FLAG.ALL;
  const status = getClaimSearch(request, claimSearch.status) ?? SEARCH_STATUS.ALL;

  const header = getClaimTableHeader(sort);
  const agreementTypeOptions = getAgreementTypeOptions(agreementType);
  const changeTypeOptions = getChangeTypeOptions("ALL");
  const changeStatusOptions = getChangeStatusOptions("ALL");
  const claimTypeOptions = getClaimTypeOptions(claimType);
  const speciesOptions = getSpeciesOptions(species);
  const flagOptions = getClaimFlagOptions(flag);
  const statusOptions = getClaimStatusOptions(status);

  const dateFromFilter = buildDateFilter(getClaimSearch(request, claimSearch.dateFrom));
  const dateToFilter = buildDateFilter(getClaimSearch(request, claimSearch.dateTo), {
    endOfDay: true,
  });

  const emptyViewData = () => ({
    searchText,
    header,
    rows: [],
    ...getPagingData(0, limit, request.query),
    error: "No claims found.",
    total: 0,
    agreementTypeOptions,
    changeTypeOptions,
    changeStatusOptions,
    claimTypeOptions,
    speciesOptions,
    flagOptions,
    statusOptions,
    claimDateFrom: dateFromFilter.items,
    claimDateTo: dateToFilter.items,
  });

  if (!SUPPORTED_SEARCH_TYPES.has(searchType)) {
    return emptyViewData();
  }

  const { dateFrom, dateTo } = resolveDateRange(dateFromFilter, dateToFilter);

  const { claims, total } = await getClaims(
    { searchText, searchType, agreementType, claimType, status, dateFrom, dateTo, species, flag },
    limit,
    offset,
    sort,
    request.logger,
  );

  if (total === 0) {
    return emptyViewData();
  }

  const rows = getClaimTableRows(claims, page, returnPage);
  const { previous, next, pages } = getPagingData(total, limit, request.query);

  return {
    searchText,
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
    claimTypeOptions,
    speciesOptions,
    flagOptions,
    statusOptions,
    claimDateFrom: dateFromFilter.items,
    claimDateTo: dateToFilter.items,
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
        setClaimSearch(request, claimSearch.sort, request.params);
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
          setClaimSearch(request, claimSearch.searchText, "");
          setClaimSearch(request, claimSearch.searchType, "");
          setClaimSearch(request, claimSearch.agreementType, AGREEMENT_TYPE.ALL);
          setClaimSearch(request, claimSearch.claimType, CLAIM_TYPE.ALL);
          setClaimSearch(request, claimSearch.species, SPECIES.ALL);
          setClaimSearch(request, claimSearch.flag, FLAG.ALL);
          setClaimSearch(request, claimSearch.status, SEARCH_STATUS.ALL);
          setClaimSearch(request, claimSearch.dateFrom, emptyDateParts);
          setClaimSearch(request, claimSearch.dateTo, emptyDateParts);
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
          let agreementType, claimType, status, species, flag;

          const isAdvancedSearch = request.payload?.submit === "advancedSearch";
          if (isAdvancedSearch) {
            agreementType = request.payload.agreementType ?? AGREEMENT_TYPE.ALL;
            claimType = request.payload.claimType ?? CLAIM_TYPE.ALL;
            species = request.payload.species ?? SPECIES.ALL;
            flag = request.payload.flag ?? FLAG.ALL;
            status = request.payload.status ?? SEARCH_STATUS.ALL;
          } else {
            agreementType = AGREEMENT_TYPE.ALL;
            claimType = CLAIM_TYPE.ALL;
            species = SPECIES.ALL;
            flag = FLAG.ALL;
            status = SEARCH_STATUS.ALL;
          }

          setClaimSearch(request, claimSearch.agreementType, agreementType);
          setClaimSearch(request, claimSearch.claimType, claimType);
          setClaimSearch(request, claimSearch.species, species);
          setClaimSearch(request, claimSearch.flag, flag);
          setClaimSearch(request, claimSearch.status, status);

          const { dateFrom, dateTo } = extractDateRangeParts(request.payload, isAdvancedSearch);
          setClaimSearch(request, claimSearch.dateFrom, dateFrom);
          setClaimSearch(request, claimSearch.dateTo, dateTo);

          const { searchText, searchType } = isAdvancedSearch
            ? { searchText: "", searchType: "" }
            : searchValidation(request.payload?.searchText);
          setClaimSearch(request, claimSearch.searchText, searchText ?? "");
          setClaimSearch(request, claimSearch.searchType, searchType ?? "");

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
