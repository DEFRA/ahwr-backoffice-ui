import { CHANGE_TYPE, CHANGE_STATUS } from "../../constants/index.js";

export const getChangeTypeOptions = (selectedChangeType) =>
  Object.values(CHANGE_TYPE).map(({ value, text }) => ({
    value,
    text,
    selected: value === selectedChangeType,
  }));

export const getChangeStatusOptions = (selectedChangeStatus) =>
  Object.values(CHANGE_STATUS).map(({ value, text }) => ({
    value,
    text,
    selected: value === selectedChangeStatus,
  }));
