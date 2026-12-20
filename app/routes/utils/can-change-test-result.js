import { STATUS } from "ffc-ahwr-common-library";
import { config } from "../../config/index.js";

const TEST_RESULTS = new Set(["positive", "negative"]);

// Case officers (recommender / processor / user) and team leads (authoriser), plus administrators.
const hasChangeTestResultRole = ({
  isAdministrator,
  isAuthoriser,
  isRecommender,
  isProcessor,
  isUser,
}) => isAdministrator || isAuthoriser || isRecommender || isProcessor || isUser;

// True when the claim's test result is positive or negative
export const hasChangeableTestResult = (data) =>
  typeof data?.testResults === "string" && TEST_RESULTS.has(data.testResults.toLowerCase());

// True when the toggle is on, the claim is In Check and the user has a role allowed to change the test result
export const canChangeTestResult = ({
  isAdministrator = false,
  isAuthoriser = false,
  isRecommender = false,
  isProcessor = false,
  isUser = false,
  status,
}) =>
  !!config.get("testResultChangeEnabled") &&
  status === STATUS.IN_CHECK &&
  hasChangeTestResultRole({ isAdministrator, isAuthoriser, isRecommender, isProcessor, isUser });
