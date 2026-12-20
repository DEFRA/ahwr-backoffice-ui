import { STATUS } from "ffc-ahwr-common-library";
import { canChangeTestResult, hasChangeableTestResult } from "./can-change-test-result.js";
import { config } from "../../config/index.js";

jest.mock("../../config", () => ({
  config: require("../../../test/helpers/mock-config.js").asConvict({
    testResultChangeEnabled: true,
  }),
}));

describe("canChangeTestResult", () => {
  afterEach(() => config.set("testResultChangeEnabled", true));

  test.each(["isAdministrator", "isAuthoriser", "isRecommender", "isProcessor", "isUser"])(
    "allows %s on an in-check claim",
    (role) => {
      expect(canChangeTestResult({ [role]: true, status: STATUS.IN_CHECK })).toBe(true);
    },
  );

  test("refuses without a backoffice role", () => {
    expect(canChangeTestResult({ status: STATUS.IN_CHECK })).toBe(false);
  });

  test("refuses when the claim is not in check", () => {
    expect(canChangeTestResult({ isRecommender: true, status: STATUS.ON_HOLD })).toBe(false);
  });

  test("refuses when the toggle is off", () => {
    config.set("testResultChangeEnabled", false);

    expect(canChangeTestResult({ isRecommender: true, status: STATUS.IN_CHECK })).toBe(false);
  });
});

describe("hasChangeableTestResult", () => {
  test.each([
    [{ testResults: "positive" }, true],
    [{ testResults: "negative" }, true],
    [{ testResults: "Positive" }, true],
    [{ testResults: "inconclusive" }, false],
    [{ testResults: [{ diseaseType: "x", result: "y" }] }, false],
    [{}, false],
    [undefined, false],
  ])("%j -> %s", (data, expected) => {
    expect(hasChangeableTestResult(data)).toBe(expected);
  });
});
