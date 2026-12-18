import { getChangeTypeOptions, getChangeStatusOptions } from "./get-change-log-options.js";
import { CHANGELOG_TYPE, CHANGELOG_STATUS } from "../../constants/index.js";

describe("getChangeTypeOptions", () => {
  test("returns the all, claim withdrawn, date of vist changed & urn changed options in order", () => {
    const options = getChangeTypeOptions(CHANGELOG_TYPE.ALL.value);

    expect(options).toEqual([
      { value: CHANGELOG_TYPE.ALL.value, text: "All types of changes", selected: true },
      { value: CHANGELOG_TYPE.CLAIM_WITHDRAWN.value, text: "Claim withdrawn", selected: false },
      {
        value: CHANGELOG_TYPE.DATE_OF_VISIT_CHANGED.value,
        text: "Date of visit changed",
        selected: false,
      },
      { value: CHANGELOG_TYPE.URN_CHANGED.value, text: "URN changed", selected: false },
    ]);
  });

  test("marks the given change type as selected", () => {
    const options = getChangeTypeOptions(CHANGELOG_TYPE.DATE_OF_VISIT_CHANGED.value);

    expect(options.find((option) => option.selected)).toEqual({
      value: CHANGELOG_TYPE.DATE_OF_VISIT_CHANGED.value,
      text: "Date of visit changed",
      selected: true,
    });
  });
});

describe("getChangeStatusOptions", () => {
  test("returns the all, pending, approved, rejected options in order", () => {
    const options = getChangeStatusOptions(CHANGELOG_STATUS.ALL.value);

    expect(options).toEqual([
      { value: CHANGELOG_STATUS.ALL.value, text: "All changes", selected: true },
      { value: CHANGELOG_STATUS.PENDING.value, text: "Pending changes", selected: false },
      { value: CHANGELOG_STATUS.APPROVED.value, text: "Approved changes", selected: false },
      { value: CHANGELOG_STATUS.REJECTED.value, text: "Rejected changes", selected: false },
    ]);
  });

  test("marks the given change type as selected", () => {
    const options = getChangeStatusOptions(CHANGELOG_STATUS.PENDING.value);

    expect(options.find((option) => option.selected)).toEqual({
      value: CHANGELOG_STATUS.PENDING.value,
      text: "Pending changes",
      selected: true,
    });
  });
});
