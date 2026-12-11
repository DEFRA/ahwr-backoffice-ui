import { CHANGE_TYPE, CHANGE_STATUS } from "../../constants/index.js";

const changeTypeLabels = {
  [CHANGE_TYPE.ALL]: "All types of changes",
  [CHANGE_TYPE.CLAIM_WITHDRAWN]: "Claim withdrawn",
  [CHANGE_TYPE.DATE_OF_VISIT_CHANGED]: "Date of visit changed",
  [CHANGE_TYPE.URN_CHANGED]: "URN changed",
};

const changeStatusLabels = {
  [CHANGE_STATUS.ALL]: "All changes",
  [CHANGE_STATUS.PENDING]: "Pending changes",
  [CHANGE_STATUS.APPROVED]: "Approved changes",
  [CHANGE_STATUS.REJECTED]: "Rejected changes",
};

export const getChangeTypeOptions = (selectedChangeType) =>
  Object.entries(changeTypeLabels).map(([value, text]) => ({
    value,
    text,
    selected: value === selectedChangeType,
  }));

export const getChangeStatusOptions = (selectedChangeStatus) =>
  Object.entries(changeStatusLabels).map(([value, text]) => ({
    value,
    text,
    selected: value === selectedChangeStatus,
  }));
