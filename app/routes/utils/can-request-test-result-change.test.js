import { STATUS } from "ffc-ahwr-common-library";
import { canRequestTestResultChange } from "./can-request-test-result-change.js";
import { config } from "../../config/index.js";

jest.mock("../../config", () => ({
  config: require("../../../test/helpers/mock-config.js").asConvict({
    changeTestResultEnabled: true,
  }),
}));

const eligibleClaim = { status: STATUS.IN_CHECK, isFlagged: false };

describe("canRequestTestResultChange", () => {
  beforeEach(() => config.set("changeTestResultEnabled", true));

  test("allows a change request for an administrator", () => {
    expect(
      canRequestTestResultChange({
        isAdministrator: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("allows a change request for a recommender", () => {
    expect(
      canRequestTestResultChange({
        isRecommender: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("allows a change request for a processor", () => {
    expect(
      canRequestTestResultChange({
        isProcessor: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("allows a change request for a user", () => {
    expect(
      canRequestTestResultChange({
        isUser: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
  });

  test("treats a claim as having no pending request when isTestResultChangeRequested is not passed", () => {
    expect(canRequestTestResultChange({ isProcessor: true, ...eligibleClaim })).toBe(true);
  });

  test("refuses a change request when a request is already pending", () => {
    expect(
      canRequestTestResultChange({
        isProcessor: true,
        ...eligibleClaim,
        isTestResultChangeRequested: true,
      }),
    ).toBe(false);
  });

  test("refuses a change request when no change role is held", () => {
    expect(canRequestTestResultChange(eligibleClaim)).toBe(false);
  });

  test("refuses a change request when the claim is not in check", () => {
    expect(
      canRequestTestResultChange({
        isProcessor: true,
        status: STATUS.IN_CHECK + "-other",
        isFlagged: false,
      }),
    ).toBe(false);
  });

  test("refuses a change request for a flagged claim", () => {
    expect(
      canRequestTestResultChange({
        isProcessor: true,
        status: STATUS.IN_CHECK,
        isFlagged: true,
      }),
    ).toBe(false);
  });

  test("allows only a super admin when changeTestResultEnabled is off", () => {
    config.set("changeTestResultEnabled", false);

    expect(
      canRequestTestResultChange({
        isSuperAdmin: true,
        ...eligibleClaim,
      }),
    ).toBe(true);
    expect(
      canRequestTestResultChange({
        isAdministrator: true,
        ...eligibleClaim,
      }),
    ).toBe(false);
  });
});
