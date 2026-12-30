import { STATUS } from "ffc-ahwr-common-library";
import { canApproveChangeRequest } from "./can-approve-test-result-changes.js";
import { config } from "../../config/index.js";

jest.mock("../../config", () => ({
  config: require("../../../test/helpers/mock-config.js").asConvict({
    changeTestResultEnabled: true,
  }),
}));

const eligibleClaim = {
  status: STATUS.IN_CHECK,
  isChangeRequested: true,
};

describe("canApproveChangeRequest", () => {
  beforeEach(() => config.set("changeTestResultEnabled", true));

  test("allows an administrator to approve a requested change", () => {
    expect(
      canApproveChangeRequest({
        isAdministrator: true,
        isAuthoriser: false,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("allows an authoriser to approve a requested change", () => {
    expect(
      canApproveChangeRequest({
        isAdministrator: false,
        isAuthoriser: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("refuses approval when neither approving role is held", () => {
    expect(
      canApproveChangeRequest({
        isAdministrator: false,
        isAuthoriser: false,
        ...eligibleClaim,
      }),
    ).toBe(false);
  });

  test("refuses approval when the claim is not in check", () => {
    expect(
      canApproveChangeRequest({
        isAdministrator: true,
        isAuthoriser: false,
        status: STATUS.IN_CHECK + "-other",
        isChangeRequested: true,
      }),
    ).toBe(false);
  });

  test("refuses approval when no change is requested", () => {
    expect(
      canApproveChangeRequest({
        isAdministrator: true,
        isAuthoriser: false,
        status: STATUS.IN_CHECK,
        isChangeRequested: false,
      }),
    ).toBe(false);
  });

  test("treats a missing change request flag as not requested", () => {
    expect(
      canApproveChangeRequest({
        isAdministrator: true,
        isAuthoriser: false,
        status: STATUS.IN_CHECK,
      }),
    ).toBe(false);
  });

  test("refuses approval when test result changes are disabled", () => {
    config.set("changeTestResultEnabled", false);

    expect(
      canApproveChangeRequest({
        isAdministrator: true,
        isAuthoriser: false,
        ...eligibleClaim,
      }),
    ).toBe(false);
  });
});
