import { STATUS } from "ffc-ahwr-common-library";
import { canWithdrawClaim } from "./can-withdraw-claim.js";
import { config } from "../../config/index.js";

jest.mock("../../config", () => ({
  config: require("../../../test/helpers/mock-config.js").asConvict({
    withdrawClaimEnabled: true,
    withdrawalRequestEnabled: false,
  }),
}));

const allOtherRoles = {
  isAdministrator: true,
  isRecommender: true,
  isProcessor: true,
  isUser: true,
};
const eligibleClaim = { status: STATUS.IN_CHECK, isFlagged: false };

describe("canWithdrawClaim", () => {
  describe("when withdrawalRequestEnabled is off", () => {
    beforeEach(() => config.set("withdrawalRequestEnabled", false));

    test("refuses when isSuperAdmin is not passed, whatever other roles are held", () => {
      expect(canWithdrawClaim({ ...allOtherRoles, ...eligibleClaim })).toBe(false);
    });

    test("allows a super admin", () => {
      expect(canWithdrawClaim({ isSuperAdmin: true, ...eligibleClaim })).toBe(true);
    });
  });

  describe("when withdrawalRequestEnabled is on", () => {
    beforeEach(() => config.set("withdrawalRequestEnabled", true));

    test("treats a claim as having no pending request when isWithdrawalRequested is not passed", () => {
      expect(canWithdrawClaim({ isProcessor: true, ...eligibleClaim })).toBe(true);
    });
  });
});
