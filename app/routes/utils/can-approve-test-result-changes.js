import { STATUS } from "ffc-ahwr-common-library";
import { config } from "../../config/index.js";

/** @param {{ isAdministrator: boolean, isAuthoriser: boolean }} roles */
const canApproveChanges = ({ isAdministrator, isAuthoriser }) =>
  !!(isAdministrator || isAuthoriser);

/** @param {{ isAdministrator: boolean, isAuthoriser: boolean, status: unknown, isChangeRequested?: boolean }} params */
export const canApproveChangeRequest = ({
  isAdministrator,
  isAuthoriser,
  status,
  isChangeRequested = false,
}) =>
  canApproveChanges({ isAdministrator, isAuthoriser }) &&
  status === STATUS.IN_CHECK &&
  isChangeRequested &&
  config.get("changeTestResultEnabled");
