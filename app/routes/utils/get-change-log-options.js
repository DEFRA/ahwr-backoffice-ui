import { CHANGELOG_TYPE, CHANGELOG_STATUS } from "../../constants/index.js";

export const getChangeTypeOptions = (selectedChangeType) =>
  Object.values(CHANGELOG_TYPE).map(({ value, text }) => ({
    value,
    text,
    selected: value === selectedChangeType,
  }));

export const getChangeStatusOptions = (selectedChangeStatus) =>
  Object.values(CHANGELOG_STATUS).map(({ value, text }) => ({
    value,
    text,
    selected: value === selectedChangeStatus,
  }));
