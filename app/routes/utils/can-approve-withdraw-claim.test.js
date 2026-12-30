import { STATUS } from "ffc-ahwr-common-library";
import { canApproveWithdrawClaim } from "./can-approve-withdraw-claim.js";
import { config } from "../../config/index.js";

jest.mock("../../config", () => ({
  config: require("../../../test/helpers/mock-config.js").asConvict({
    withdrawalRequestEnabled: true,
  }),
}));

const eligibleClaim = {
  status: STATUS.IN_CHECK,
  isWithdrawalRequested: true,
};

describe("canApproveWithdrawClaim", () => {
  beforeEach(() => config.set("withdrawalRequestEnabled", true));

  test("allows an administrator to approve a withdrawal request", () => {
    expect(
      canApproveWithdrawClaim({
        isAdministrator: true,
        isAuthoriser: false,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("allows an authoriser to approve a withdrawal request", () => {
    expect(
      canApproveWithdrawClaim({
        isAdministrator: false,
        isAuthoriser: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("refuses approval when neither approving role is held", () => {
    expect(
      canApproveWithdrawClaim({
        isAdministrator: false,
        isAuthoriser: false,
        ...eligibleClaim,
      }),
    ).toBe(false);
  });

  test("refuses approval when the claim is not in check", () => {
    expect(
      canApproveWithdrawClaim({
        isAdministrator: true,
        isAuthoriser: false,
        status: STATUS.IN_CHECK + "-other",
        isWithdrawalRequested: true,
      }),
    ).toBe(false);
  });

  test("refuses approval when no withdrawal is requested", () => {
    expect(
      canApproveWithdrawClaim({
        isAdministrator: true,
        isAuthoriser: false,
        status: STATUS.IN_CHECK,
        isWithdrawalRequested: false,
      }),
    ).toBe(false);
  });

  test("treats a missing withdrawal request flag as not requested", () => {
    expect(
      canApproveWithdrawClaim({
        isAdministrator: true,
        isAuthoriser: false,
        status: STATUS.IN_CHECK,
      }),
    ).toBe(false);
  });

  test("refuses approval when withdrawal requests are disabled", () => {
    config.set("withdrawalRequestEnabled", false);

    expect(
      canApproveWithdrawClaim({
        isAdministrator: true,
        isAuthoriser: false,
        ...eligibleClaim,
      }),
    ).toBe(false);
  });
});
