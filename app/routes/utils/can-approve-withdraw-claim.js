import { STATUS } from "ffc-ahwr-common-library";
import { config } from "../../config/index.js";

// Case officers (recommender / processor / user) and administrators (super admins are administrators) can submit a withdrawal request. Whoever submits can never be the one who authorises it; that is
// enforced when the request is reviewed (separate ticket), by comparing with the request's createdBy.
const hasWithdrawRole = ({ isAdministrator, isAuthoriser }) => isAdministrator || isAuthoriser;

export const canApproveWithdrawClaim = ({
  isAdministrator,
  isAuthoriser,
  status,
  isWithdrawalRequested,
}) =>
  hasWithdrawRole({ isAdministrator, isAuthoriser }) &&
  status === STATUS.IN_CHECK &&
  isWithdrawalRequested &&
  config.get("withdrawalRequestEnabled");
