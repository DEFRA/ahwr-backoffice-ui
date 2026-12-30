import { STATUS } from "ffc-ahwr-common-library";
import { canRequestChange } from "./can-request-test-result-change.js";
import { config } from "../../config/index.js";

jest.mock("../../config", () => ({
  config: require("../../../test/helpers/mock-config.js").asConvict({
    changeTestResultEnabled: true,
  }),
}));

const eligibleClaim = { status: STATUS.IN_CHECK, isFlagged: false };

describe("canRequestChange", () => {
  beforeEach(() => config.set("changeTestResultEnabled", true));

  test("allows a change request for an administrator", () => {
    expect(
      canRequestChange({
        isAdministrator: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("allows a change request for a recommender", () => {
    expect(
      canRequestChange({
        isRecommender: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("allows a change request for a processor", () => {
    expect(
      canRequestChange({
        isProcessor: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("allows a change request for a user", () => {
    expect(
      canRequestChange({
        isUser: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("treats a claim as having no pending request when isTestResultChangeRequested is not passed", () => {
    expect(canRequestChange({ isProcessor: true, ...eligibleClaim })).toBe(true);
  });

  test("refuses a change request when a request is already pending", () => {
    expect(
      canRequestChange({
        isProcessor: true,
        ...eligibleClaim,
        isTestResultChangeRequested: true,
      }),
    ).toBe(false);
  });

  test("refuses a change request when no change role is held", () => {
    expect(canRequestChange(eligibleClaim)).toBe(false);
  });

  test("refuses a change request when the claim is not in check", () => {
    expect(
      canRequestChange({
        isProcessor: true,
        status: STATUS.IN_CHECK + "-other",
        isFlagged: false,
      }),
    ).toBe(false);
  });

  test("refuses a change request for a flagged claim", () => {
    expect(
      canRequestChange({
        isProcessor: true,
        status: STATUS.IN_CHECK,
        isFlagged: true,
      }),
    ).toBe(false);
  });

  test("allows only a super admin when changeTestResultEnabled is off", () => {
    config.set("changeTestResultEnabled", false);

    expect(
      canRequestChange({
        isSuperAdmin: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
    expect(
      canRequestChange({
        isAdministrator: true,
        ...eligibleClaim,
      }),
    ).toBe(false);
  });
});
