import joi from "joi";
import boom from "@hapi/boom";
import { StatusCodes } from "http-status-codes";
import { permissions } from "../auth/permissions.js";
import { getErrorMessagesByKey } from "./utils/get-error-messages-by-key.js";
import { canWithdrawClaim } from "./utils/can-withdraw-claim.js";
import { canApproveWithdrawClaim } from "./utils/can-approve-withdraw-claim.js";
import { mapAuth } from "../auth/map-auth.js";
import {
  getClaim,
  withdrawClaim,
  getWithdrawalClaimById,
  processWithdrawClaim,
} from "../api/claims.js";
import { getApplication } from "../api/applications.js";
import { WITHDRAWAL_REASONS, WITHDRAWAL_ISSUE_DISCOVERIES } from "../constants/withdrawal.js";

const { administrator, recommender, processor, user, authoriser } = permissions;
const requiredSelection = (message) =>
  joi.string().required().messages({ "any.required": message, "string.empty": message });

// Gate both routes with the same rules that reveal the withdraw button on view-claim
const ensureClaimIsWithdrawable = async (request, h) => {
  const { reference } = request.params;
  const claim = await getClaim(reference, request.logger);
  const application = await getApplication(claim.applicationReference, request.logger);
  const { isSuperAdmin, isAdministrator, isRecommender, isProcessor, isUser } = mapAuth(request);
  const isFlagged = application.flags.length > 0;

  if (
    !canWithdrawClaim({
      isSuperAdmin,
      isAdministrator,
      isRecommender,
      isProcessor,
      isUser,
      status: claim.status,
      isFlagged,
      isWithdrawalRequested: claim.isWithdrawalRequested === true,
    })
  ) {
    return boom.forbidden("This claim cannot be withdrawn");
  }

  return h.continue;
};

// Route scope is fixed when routes are registered, so it allows every role that can submit a request
// (withdrawalRequestEnabled on). With the flag off, ensureClaimIsWithdrawable (canWithdrawClaim)
// still limits it to super admins and answers 403, as before.
const withdrawalRouteGuards = {
  auth: { scope: [administrator, recommender, processor, user] },
  ext: {
    onPostAuth: { method: ensureClaimIsWithdrawable },
  },
};

// Gate both routes with the same rules that reveal the withdraw button on view-claim
const ensureClaimIsApprovable = async (request, h) => {
  const { id } = request.params;
  const withdrawalRequest = await getWithdrawalClaimById(id, request.logger);

  const { isAdministrator, isAuthoriser } = mapAuth(request);

  if (
    !canApproveWithdrawClaim({
      isAdministrator,
      isAuthoriser,
      status: withdrawalRequest.claim.status,
      isWithdrawalRequested: withdrawalRequest.claim.isWithdrawalRequested === true,
    })
  ) {
    return boom.forbidden("This claim cannot be approved");
  }

  return h.continue;
};

const approveWithdrawalRouteGuards = {
  auth: { scope: [administrator, authoriser] },
  ext: {
    onPostAuth: { method: ensureClaimIsApprovable },
  },
};

const viewClaimLink = (reference, page, returnPage) => {
  const query = new URLSearchParams({ page });
  if (returnPage) {
    query.append("returnPage", returnPage);
  }
  return `/view-claim/${reference}?${query.toString()}`;
};

// These are pass through from the view-claims page
const returnParams = {
  page: joi.string().default("1").allow(null, ""),
  returnPage: joi.string().optional().allow("").valid("agreement", "claims"),
};

const withdrawalFields = ["reasonForWithdrawal", "issueDiscovery", "withdrawalDetails"];

const renderWithdrawalPage = (h, { reference, page, returnPage, values = {}, errors = [] }) =>
  h.view("withdrawal-claim", {
    reference,
    page,
    returnPage,
    backLink: viewClaimLink(reference, page, returnPage),
    errors,
    errorMessages: getErrorMessagesByKey(errors),
    reasonForWithdrawalItems: WITHDRAWAL_REASONS,
    issueDiscoveryItems: WITHDRAWAL_ISSUE_DISCOVERIES,
    ...values,
  });

const renderWithdrawalViewPage = (
  h,
  {
    id,
    reference,
    page = undefined,
    returnPage = undefined,
    values = {},
    errors = [],
    canApproveWithdrawal,
    withdrawalRequest,
    backLink = "claims",
  },
) => {
  // Back link to be updated once the change log page is available
  return h.view("view-withdrawal-claim", {
    id,
    reference,
    withdrawalRequest,
    page,
    returnPage,
    backLink,
    errors,
    errorMessages: getErrorMessagesByKey(errors),
    ...values,
    canApproveWithdrawal,
  });
};

const formatWithdrawalErrors = (details) =>
  details.map(({ message, context }) => ({
    text: message,
    href: `#${context.key}`,
    key: context.key,
  }));

export const withdrawalClaimGetRoute = {
  method: "GET",
  path: "/withdraw-claim/{reference}",
  options: {
    ...withdrawalRouteGuards,
    validate: {
      params: joi.object({ reference: joi.string() }),
      query: joi.object(returnParams),
    },
    handler: (request, h) => {
      const { reference } = request.params;
      const { page, returnPage } = request.query;
      return renderWithdrawalPage(h, { reference, page, returnPage });
    },
  },
};
export const viewWithdrawalClaimGetRoute = {
  method: "GET",
  path: "/view-withdraw-claim/{id}",
  options: {
    auth: {
      scope: [administrator, processor, user, recommender, authoriser],
    },
    handler: async (request, h) => {
      const { id } = request.params;
      const { withdrawalRequest, canApproveWithdrawal } = await ensureWithdrawalIsApprovable(
        id,
        request,
      );
      return renderWithdrawalViewPage(h, {
        id,
        reference: withdrawalRequest.claimReference,
        canApproveWithdrawal,
        withdrawalRequest,
        backLink: `/${request.query.returnPage}`,
      });
    },
  },
};

export const processWithdrawalRequestRoute = {
  method: "POST",
  path: "/process-withdraw-request/{id}",
  options: {
    ...approveWithdrawalRouteGuards,
    validate: {
      options: { abortEarly: false },
      params: joi.object({ id: joi.string() }),
      payload: joi.object({
        ...returnParams,
        changeDecision: requiredSelection("Select if you want to approve or reject the changes"),
        crumb: joi.string().optional(),
      }),
      failAction: async (request, h, error) => {
        const { id } = request.params;
        const { page, returnPage } = request.payload;
        request.logger.error({ error, id });
        const { withdrawalRequest, canApproveWithdrawal } = await ensureWithdrawalIsApprovable(
          id,
          request,
        );

        return renderWithdrawalViewPage(h, {
          id,
          reference: withdrawalRequest.claimReference,
          page,
          returnPage,
          values: Object.fromEntries(
            withdrawalFields.map((field) => [field, request.payload[field]]),
          ),
          errors: formatWithdrawalErrors(error.details),
          canApproveWithdrawal,
          withdrawalRequest,
        })
          .code(StatusCodes.BAD_REQUEST)
          .takeover();
      },
    },
    handler: async (request, h) => {
      const { id } = request.params;
      const { page, returnPage, changeDecision } = request.payload;
      const { name } = request.auth.credentials.account;

      const { withdrawalRequest } = await ensureWithdrawalIsApprovable(id, request);
      const reference = withdrawalRequest.claimReference;

      await processWithdrawClaim(id, reference, name, changeDecision, request.logger);
      return h.redirect(viewClaimLink(reference, page, returnPage));
    },
  },
};

export const ensureWithdrawalIsApprovable = async (id, request) => {
  const withdrawalRequest = await getWithdrawalClaimById(id, request.logger);

  const { isAdministrator, isAuthoriser } = mapAuth(request);
  const canApproveWithdrawal =
    withdrawalRequest.createdBy !== request.auth.credentials.account.name &&
    canApproveWithdrawClaim({
      isAdministrator,
      isAuthoriser,
      status: withdrawalRequest.claim.status,
      isWithdrawalRequested: withdrawalRequest.claim.isWithdrawalRequested,
    });
  return { withdrawalRequest, canApproveWithdrawal };
};

export const withdrawalClaimPostRoute = {
  method: "POST",
  path: "/withdraw-claim/{reference}",
  options: {
    ...withdrawalRouteGuards,
    validate: {
      options: { abortEarly: false },
      params: joi.object({ reference: joi.string() }),
      payload: joi.object({
        ...returnParams,
        reasonForWithdrawal: requiredSelection("Select a reason for withdrawal"),
        issueDiscovery: requiredSelection("Select how the issue was discovered"),
        withdrawalDetails: requiredSelection(
          "Enter details for why this claim should be withdrawn",
        ),
        crumb: joi.string().optional(),
      }),
      failAction: (request, h, error) => {
        const { reference } = request.params;
        const { page, returnPage } = request.payload;
        request.logger.error({ error, reference });

        return renderWithdrawalPage(h, {
          reference,
          page,
          returnPage,
          values: Object.fromEntries(
            withdrawalFields.map((field) => [field, request.payload[field]]),
          ),
          errors: formatWithdrawalErrors(error.details),
        })
          .code(StatusCodes.BAD_REQUEST)
          .takeover();
      },
    },
    handler: async (request, h) => {
      const { reference } = request.params;
      const { page, returnPage, reasonForWithdrawal, issueDiscovery, withdrawalDetails } =
        request.payload;
      const { name } = request.auth.credentials.account;

      await withdrawClaim(
        reference,
        name,
        { reasonForWithdrawal, issueDiscovery, withdrawalDetails },
        request.logger,
      );
      // Redirect to the change log page once it is ready
      return h.redirect(viewClaimLink(reference, page, returnPage));
    },
  },
};

export const withdrawalClaimRoutes = [
  withdrawalClaimGetRoute,
  withdrawalClaimPostRoute,
  viewWithdrawalClaimGetRoute,
  processWithdrawalRequestRoute,
];
