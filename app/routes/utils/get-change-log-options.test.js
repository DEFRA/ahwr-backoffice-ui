import { getChangeTypeOptions, getChangeStatusOptions } from "./get-change-log-options.js";
import { CHANGE_TYPE, CHANGE_STATUS } from "../../constants/index.js";

describe("getChangeTypeOptions", () => {
  test("returns the all, claim withdrawn, date of vist changed & urn changed options in order", () => {
    const options = getChangeTypeOptions(CHANGE_TYPE.ALL);

    expect(options).toEqual([
      { value: CHANGE_TYPE.ALL, text: "All types of changes", selected: true },
      { value: CHANGE_TYPE.CLAIM_WITHDRAWN, text: "Claim withdrawn", selected: false },
      { value: CHANGE_TYPE.DATE_OF_VISIT_CHANGED, text: "Date of visit changed", selected: false },
      { value: CHANGE_TYPE.URN_CHANGED, text: "URN changed", selected: false },
    ]);
  });

  test("marks the given change type as selected", () => {
    const options = getChangeTypeOptions(CHANGE_TYPE.DATE_OF_VISIT_CHANGED);

    expect(options.find((option) => option.selected)).toEqual({
      value: CHANGE_TYPE.DATE_OF_VISIT_CHANGED,
      text: "Date of visit changed",
      selected: true,
    });
  });
});

describe("getChangeStatusOptions", () => {
  test("returns the all, pending, approved, rejected options in order", () => {
    const options = getChangeStatusOptions(CHANGE_STATUS.ALL);

    expect(options).toEqual([
      { value: CHANGE_STATUS.ALL, text: "All changes", selected: true },
      { value: CHANGE_STATUS.PENDING, text: "Pending changes", selected: false },
      { value: CHANGE_STATUS.APPROVED, text: "Approved changes", selected: false },
      { value: CHANGE_STATUS.REJECTED, text: "Rejected changes", selected: false },
    ]);
  });

  test("marks the given change type as selected", () => {
    const options = getChangeStatusOptions(CHANGE_STATUS.PENDING);

    expect(options.find((option) => option.selected)).toEqual({
      value: CHANGE_STATUS.PENDING,
      text: "Pending changes",
      selected: true,
    });
  });
});
