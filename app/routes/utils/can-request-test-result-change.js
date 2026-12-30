import { STATUS } from "ffc-ahwr-common-library";
import { config } from "../../config/index.js";

// Case officers (recommender / processor / user) and administrators (super admins are administrators) can submit a test result change request. Whoever submits can never be the one who authorises it; that is
// enforced when the request is reviewed (separate ticket), by comparing with the request's createdBy.
/** @param {{ isAdministrator?: boolean, isRecommender?: boolean, isProcessor?: boolean, isUser?: boolean }} roles */
const hasChangeRole = ({ isAdministrator, isRecommender, isProcessor, isUser }) =>
  !!(isAdministrator || isRecommender || isProcessor || isUser);

/**
 * @param {{ isSuperAdmin?: boolean, isAdministrator?: boolean, isRecommender?: boolean, isProcessor?: boolean, isUser?: boolean, status: string, isFlagged: boolean, isTestResultChangeRequested?: boolean }} options
 */
export const canRequestTestResultChange = ({
  isSuperAdmin = false,
  isAdministrator,
  isRecommender,
  isProcessor,
  isUser,
  status,
  isFlagged,
  isTestResultChangeRequested,
}) => {
  if (status !== STATUS.IN_CHECK || isFlagged) {
    return false;
  }

  if (!config.get("changeTestResultEnabled")) {
    return isSuperAdmin;
  }

  return (
    hasChangeRole({ isAdministrator, isRecommender, isProcessor, isUser }) &&
    !isTestResultChangeRequested
  );
};

export const canRequestChange = canRequestTestResultChange;
