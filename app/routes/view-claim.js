import joi from "joi";
import { config } from "../config/index.js";
import { getClaim, getClaimHistory, getClaims } from "../api/claims.js";
import { getHistoryDetails } from "./models/application-history.js";
import { getStyleClassByStatus } from "../constants/status.js";
import { upperFirstLetter, formattedDateToUk } from "../lib/display-helper.js";
import { getScheme, POULTRY_SCHEME, STATUS } from "ffc-ahwr-common-library";
import { permissions } from "../auth/permissions.js";
import { getCurrentStatusEvent } from "./utils/get-current-status-event.js";
import { getClaimViewStates } from "./utils/get-claim-view-states.js";
import { getErrorMessagesByKey } from "./utils/get-error-messages-by-key.js";
import { getHerdBreakdown, getSiteBreakdown } from "../lib/get-claim-breakdown.js";
import { getApplication } from "../api/applications.js";
import { buildKeyValueJson } from "../lib/row-helper.js";
import { prepareLivestockClaimDisplayRows } from "../lib/livestock-claim-rows.js";
import { getStatusUpdateOptions } from "../routes/utils/get-status-update-options.js";
import { preparePoultryClaimDisplayRows } from "../lib/poultry-claim-rows.js";

const { administrator, authoriser, processor, recommender, user } = permissions;

const backLink = (applicationReference, returnPage, page) => {
  let backPage;
  switch (returnPage) {
    case "change-logs":
      backPage = `/change-logs?page=${page}`;
      break;

    case "agreement":
      backPage = `/agreement/${applicationReference}/claims`;
      break;

    default:
      backPage = `/claims?page=${page}`;
      break;
  }
  return backPage;
};

const withdrawClaimLink = (reference, page, returnPage) => {
  const query = new URLSearchParams({ page });
  if (returnPage) {
    query.append("returnPage", returnPage);
  }
  return `/withdraw-claim/${reference}?${query.toString()}`;
};

const buildClaimApplicationSummary = (application, applicationReference) => {
  const { organisation } = application;
  return [
    buildKeyValueJson("Agreement number", applicationReference),
    buildKeyValueJson("Agreement date", formattedDateToUk(application.createdAt)),
    buildKeyValueJson("Agreement holder", organisation.farmerName),
    buildKeyValueJson("Agreement holder email", organisation.email),
    buildKeyValueJson("SBI number", organisation.sbi),
    buildKeyValueJson("Address", organisation.address.replaceAll(",", ", ")),
    buildKeyValueJson("Business email", organisation.orgEmail),
    buildKeyValueJson("Flagged", application.flags.length > 0 ? "Yes" : "No"),
  ];
};

const prepareClaimSummaryRows = (
  scheme,
  claim,
  organisation,
  { page, returnPage },
  viewStates,
  showWithdrawalRequested,
  showTestResultChangeLink,
) => {
  const { data, reference: claimReference, type, status: claimStatus, createdAt, herd } = claim;
  const rowPreparation =
    scheme === POULTRY_SCHEME ? preparePoultryClaimDisplayRows : prepareLivestockClaimDisplayRows;

  const rows = rowPreparation(
    data,
    { type, claimStatus, createdAt, organisation, herd },
    { claimReference, page, returnPage },
    {
      updateStatusAction: viewStates.updateStatusAction,
      updateDateOfVisitAction: viewStates.updateDateOfVisitAction,
      updateVetsNameAction: viewStates.updateVetsNameAction,
      updateVetRCVSNumberAction: viewStates.updateVetRCVSNumberAction,
      updateTestResultAction: viewStates.updateTestResultAction,
    },
    showWithdrawalRequested,
    showTestResultChangeLink,
  );

  return rows.filter((row) => row?.value?.html);
};

const loadClaimsBreakdown = async (scheme, applicationReference, logger) => {
  const limit = 30;
  const offset = 0;
  const { claims } = await getClaims(
    { searchType: "appRef", searchText: applicationReference },
    limit,
    offset,
    undefined,
    logger,
  );
  return scheme === POULTRY_SCHEME ? getSiteBreakdown(claims) : getHerdBreakdown(claims);
};

const formatClaimStatus = (status) => ({
  normalType: upperFirstLetter(status.replaceAll("_", " ").toLowerCase()),
  tagClass: getStyleClassByStatus(status.replaceAll("_", " ")),
});

const getClaimDisplayFlags = (claim) => ({
  showWithdrawalRequested:
    !!config.get("withdrawClaimEnabled") &&
    !!config.get("withdrawalRequestEnabled") &&
    claim.status === STATUS.IN_CHECK &&
    claim.isWithdrawalRequested,
  showTestResultChangeLink:
    !!config.get("changeTestResultEnabled") && claim.status === STATUS.IN_CHECK,
});

export const buildViewClaim = async (
  request,
  h,
  { reference, page, returnPage, formFlags, errors = [] },
) => {
  const claim = await getClaim(reference, request.logger);
  const {
    data,
    reference: claimReference,
    applicationReference,
    status: claimStatus,
    isWithdrawalRequested,
    isTestResultChangeRequested,
  } = claim;

  const application = await getApplication(applicationReference, request.logger);
  const { organisation } = application;

  request.logger.setBindings({ sbi: organisation.sbi });

  const { historyRecords } = await getClaimHistory(claimReference, request.logger);
  const currentStatusEvent = getCurrentStatusEvent(claim, historyRecords);

  const isFlagged = application.flags.length > 0;

  const viewStates = application.redacted
    ? {}
    : getClaimViewStates({
        request,
        claimStatus: claim.status,
        currentStatusEvent,
        formFlags,
        isFlagged,
        isWithdrawalRequested,
        isTestResultChangeRequested,
      });

  const scheme = getScheme(applicationReference);

  const { showWithdrawalRequested, showTestResultChangeLink } = getClaimDisplayFlags(claim);

  return h.view("view-claim", {
    page,
    backLink: backLink(applicationReference, returnPage, page),
    withdrawLink: withdrawClaimLink(claimReference, page, returnPage),
    returnPage,
    isFlagged,
    reference: claimReference,
    applicationReference,
    claimOrAgreement: "claim",
    dateOfVisit: data?.dateOfVisit,
    title: upperFirstLetter(organisation.name),
    claimSummaryDetails: prepareClaimSummaryRows(
      scheme,
      claim,
      organisation,
      { page, returnPage },
      viewStates,
      showWithdrawalRequested,
      showTestResultChangeLink,
    ),
    status: formatClaimStatus(claim.status),
    applicationSummaryDetails: buildClaimApplicationSummary(application, applicationReference),
    historyDetails: getHistoryDetails(historyRecords),
    statusOptions: getStatusUpdateOptions(claimStatus),
    errorMessages: getErrorMessagesByKey(errors),
    showWithdrawalRequested,
    withdrawnStatus: formatClaimStatus("WITHDRAWN"),
    errors,
    ...viewStates,
    ...(await loadClaimsBreakdown(scheme, applicationReference, request.logger)),
  });
};

export const viewClaimRoute = {
  method: "get",
  path: "/view-claim/{reference}",
  options: {
    auth: { scope: [administrator, authoriser, processor, recommender, user] },
    validate: {
      params: joi.object({
        reference: joi.string().valid(),
      }),
      query: joi.object({
        page: joi.string().default(1).allow(null),
        returnPage: joi.string().optional().allow("").valid("agreement", "claims", "change-logs"),
        errors: joi.any().strip(),
        moveToInCheck: joi.bool().default(false),
        recommendToPay: joi.bool().default(false),
        recommendToReject: joi.bool().default(false),
        approve: joi.bool().default(false),
        reject: joi.bool().default(false),
        updateStatus: joi.bool().default(false),
        updateVetsName: joi.bool().default(false),
        updateDateOfVisit: joi.bool().default(false),
        updateVetRCVSNumber: joi.bool().default(false),
        updateTestResult: joi.bool().default(false),
      }),
    },
    handler: async (request, h) => {
      const { page, returnPage } = request.query;
      return buildViewClaim(request, h, {
        reference: request.params.reference,
        page,
        returnPage,
        formFlags: request.query,
        errors: [],
      });
    },
  },
};
