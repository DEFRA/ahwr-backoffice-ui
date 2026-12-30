import {
  STATUS,
  claimType,
  PIG_GENETIC_SEQUENCING_VALUES,
  TYPE_OF_LIVESTOCK,
} from "ffc-ahwr-common-library";
import { buildKeyValueJson } from "./row-helper.js";
import { formattedDateToUk, upperFirstLetter } from "./display-helper.js";
import { getReviewType } from "./get-review-type.js";
import { getLivestockTypes } from "./get-livestock-types.js";
import { sheepPackages } from "../constants/sheep-test-types.js";
import { speciesEligibleNumber } from "../constants/species-numbers.js";
import { getHerdRowData } from "./get-herd-row-data.js";
import {
  createDateOfVisitRow,
  createStatusRow,
  getAction,
  getVetRows,
} from "./common-claim-rows.js";

const { BEEF, PIGS, DAIRY, SHEEP } = TYPE_OF_LIVESTOCK;

const returnClaimDetailIfExist = (property, value) => property && value;

const testResultText = "Test result";

const getVaccinationStatusLabel = (vaccinationStatus) => {
  if (vaccinationStatus === "notVaccinated") {
    return "Not vaccinated";
  }

  if (vaccinationStatus === "vaccinated") {
    return "Vaccinated";
  }

  return "N/A";
};

export const getPigTestResultRows = (data, type, testResultActions) => {
  if (type === claimType.review) {
    return [
      {
        key: { text: testResultText },
        value: { html: upperFirstLetter(data.testResults) },
        actions: testResultActions,
      },
    ];
  }

  const testResultType = upperFirstLetter(data.pigsFollowUpTest);
  const testResult = data[`pigs${testResultType}TestResult`];

  const pigTestResultRows = [
    {
      ...buildKeyValueJson(testResultText, `${testResultType.toUpperCase()} ${testResult}`, true),
      actions: testResultActions,
    },
  ];

  const geneticSequencing = data?.pigsGeneticSequencing;

  if (geneticSequencing) {
    const geneticSequencingLabel = PIG_GENETIC_SEQUENCING_VALUES.find(
      (keyValuePair) => keyValuePair.value === geneticSequencing,
    ).label;

    pigTestResultRows.push(
      buildKeyValueJson("Genetic sequencing test results", geneticSequencingLabel, true),
    );
  }

  return pigTestResultRows;
};

export function prepareLivestockClaimDisplayRows(
  data,
  claimInformation,
  urlParameters,
  actions,
  showWithdrawalRequested,
  showTestResultChangeLink,
) {
  const { isBeef, isDairy, isPigs, isSheep } = getLivestockTypes(data?.typeOfLivestock);
  const { isReview, isEndemicsFollowUp } = getReviewType(claimInformation.type);

  const dateOfSampling = createDateOfSamplingRow(data);
  const typeOfLivestock = createTypeOfLivestockRow(data);
  const vetRows = getVetRows(data, actions, urlParameters);

  const testResultActions = getAction(
    actions.updateTestResultAction &&
      showTestResultChangeLink &&
      claimInformation.claimStatus === STATUS.IN_CHECK,
    "updateTestResult",
    "test results",
    "update-test-result",
    urlParameters,
  );
  const testRows = getTestRows(
    data,
    isEndemicsFollowUp,
    isBeef,
    isDairy,
    claimInformation.type,
    testResultActions,
  );

  // There are more common rows than this, but the ordering matters and things get more complicated after these
  const { commonRows, commonCowRows } = createCommonRows(
    data,
    { ...claimInformation, showWithdrawalRequested },
    isReview,
    actions,
    isSheep,
    testRows.reviewTestResults,
    urlParameters,
  );

  if (isBeef || isDairy) {
    return selectCowRows(
      commonCowRows,
      isReview,
      dateOfSampling,
      typeOfLivestock,
      vetRows,
      testRows,
      isEndemicsFollowUp,
    );
  }

  if (isPigs) {
    return selectPigRows(commonRows, dateOfSampling, typeOfLivestock, testRows, vetRows);
  }

  if (isSheep) {
    return selectSheepRows(commonRows, dateOfSampling, typeOfLivestock, vetRows, testRows);
  }

  return [];
}

function selectCowRows(
  commonCowRows,
  isReview,
  dateOfSampling,
  typeOfLivestock,
  vetRows,
  testRows,
  isEndemicsFollowUp,
) {
  return [
    ...commonCowRows,
    isReview && dateOfSampling,
    typeOfLivestock,
    ...vetRows,
    ...testRows.piHuntRows,
    isEndemicsFollowUp && dateOfSampling,
    testRows.laboratoryURN,
    testRows.testResults,
    testRows.getBiosecurityRow(),
  ];
}

function selectSheepRows(commonRows, dateOfSampling, typeOfLivestock, vetRows, testRows) {
  return [
    ...commonRows,
    dateOfSampling,
    typeOfLivestock,
    ...vetRows,
    testRows.laboratoryURN,
    testRows.numberAnimalsTested,
    testRows.testResults,
    testRows.vetVisitsReviewTestResults,
    testRows.diseaseStatus,
    testRows.numberOfSamplesTested,
    testRows.herdVaccinationStatus,
    testRows.sheepEndemicsPackage,
    testRows.getBiosecurityRow(),
    ...testRows.getSheepDiseasesTestedRow(),
  ];
}

function selectPigRows(commonRows, dateOfSampling, typeOfLivestock, testRows, vetRows) {
  return [
    ...commonRows,
    dateOfSampling,
    typeOfLivestock,
    testRows.numberOfOralFluidSamples,
    testRows.numberOfBloodSamples,
    ...vetRows,
    testRows.piHuntRows[0],
    testRows.numberAnimalsTested,
    testRows.reviewTestResults,
    testRows.herdVaccinationStatus,
    testRows.laboratoryURN,
    testRows.numberOfSamplesTested,
    ...testRows.pigFollowUpTestResultRows,
    testRows.getBiosecurityRow(),
  ];
}

function createTypeOfLivestockRow(data) {
  return buildKeyValueJson(
    speciesEligibleNumber[data?.typeOfLivestock],
    upperFirstLetter(data?.speciesNumbers),
    true,
  );
}

function createDateOfSamplingRow(data) {
  return buildKeyValueJson(
    "Date of sampling",
    data?.dateOfTesting && formattedDateToUk(data?.dateOfTesting),
    true,
  );
}

function getTestRows(data, isEndemicsFollowUp, isBeef, isDairy, type, testResultActions) {
  const piHunt = buildKeyValueJson("PI hunt", upperFirstLetter(data?.piHunt), true);
  const laboratoryURN = buildKeyValueJson(
    isBeef || isDairy ? "URN or test certificate" : "URN",
    data?.laboratoryURN,
    true,
  );
  const numberOfOralFluidSamples = buildKeyValueJson(
    "Number of oral fluid samples taken",
    data?.numberOfOralFluidSamples,
    true,
  );
  const numberOfBloodSamples = buildKeyValueJson(
    "Number of blood samples taken",
    data?.numberOfBloodSamples,
    true,
  );
  const numberAnimalsTested = buildKeyValueJson(
    "Number of animals tested",
    data?.numberAnimalsTested,
    true,
  );
  const reviewTestResults = buildKeyValueJson(
    "Review test result",
    upperFirstLetter(data?.reviewTestResults),
    true,
  );
  const vetVisitsReviewTestResults = buildKeyValueJson(
    "Vet Visits Review Test results",
    upperFirstLetter(data?.vetVisitsReviewTestResults),
    true,
  );
  const diseaseStatus = buildKeyValueJson("Disease status category", data?.diseaseStatus, true);
  const numberOfSamplesTested = buildKeyValueJson(
    "Samples tested",
    data?.numberOfSamplesTested,
    true,
  );

  const sheepEndemicsPackage = buildKeyValueJson(
    "Sheep health package",
    upperFirstLetter(sheepPackages[data?.sheepEndemicsPackage]?.label),
    true,
  );
  const piHuntRecommendedRow = buildKeyValueJson(
    "Vet recommended PI hunt",
    upperFirstLetter(data?.piHuntRecommended),
    true,
  );
  const piHuntAllAnimalsRow = buildKeyValueJson(
    "PI hunt done on all cattle in herd",
    upperFirstLetter(data?.piHuntAllAnimals),
    true,
  );
  const pigFollowUpTestResultRows = getPigTestResultRows(data, type, testResultActions);
  return {
    reviewTestResults,
    piHuntRows: [piHunt, piHuntRecommendedRow, piHuntAllAnimalsRow],
    laboratoryURN,
    testResults: createTestResultsRow(data, testResultActions),
    getBiosecurityRow: createBiosecurityRow(data, isEndemicsFollowUp),
    numberAnimalsTested,
    vetVisitsReviewTestResults,
    diseaseStatus,
    numberOfSamplesTested,
    herdVaccinationStatus: createHerdVaccinationStatusRow(data),
    sheepEndemicsPackage,
    getSheepDiseasesTestedRow: createSheepDiseasesTestedRow(
      data,
      isEndemicsFollowUp,
      testResultActions,
    ),
    numberOfOralFluidSamples,
    numberOfBloodSamples,
    pigFollowUpTestResultRows,
  };
}

function createHerdVaccinationStatusRow(data) {
  return buildKeyValueJson(
    "Herd vaccination status",
    data?.herdVaccinationStatus ? getVaccinationStatusLabel(data.herdVaccinationStatus) : undefined,
    true,
  );
}

function createTestResultsRow(data, testResultActions) {
  const row = returnClaimDetailIfExist(
    data?.testResults && typeof data?.testResults === "string",
    buildKeyValueJson(
      data?.reviewTestResults ? "Follow-up test result" : testResultText,
      upperFirstLetter(data?.testResults),
      true,
    ),
  );

  return row && { ...row, actions: testResultActions };
}

function createCommonRows(
  data,
  { claimStatus, createdAt, organisation, herd, showWithdrawalRequested },
  isReview,
  { updateStatusAction, updateDateOfVisitAction },
  isSheep,
  reviewTestResults,
  urlParameters,
) {
  const statusActions = getAction(
    updateStatusAction,
    "updateStatus",
    "status",
    "update-status",
    urlParameters,
  );

  const status = createStatusRow(claimStatus, statusActions, showWithdrawalRequested);

  const claimDate = buildKeyValueJson("Claim date", formattedDateToUk(createdAt), true);

  const organisationName = buildKeyValueJson(
    "Business name",
    upperFirstLetter(organisation?.name),
    true,
  );

  const livestock = buildKeyValueJson(
    "Livestock",
    upperFirstLetter(
      [PIGS, SHEEP].includes(data?.typeOfLivestock)
        ? data?.typeOfLivestock
        : `${data?.typeOfLivestock} cattle`,
    ),
    true,
  );

  const typeOfVisit = buildKeyValueJson(
    "Type of visit",
    isReview ? "Animal health and welfare review" : "Endemic disease follow-ups",
    true,
  );

  const dateOfVisitActions = getAction(
    updateDateOfVisitAction,
    "updateDateOfVisit",
    "date of review",
    "update-date-of-visit",
    urlParameters,
  );

  const dateOfVisit = createDateOfVisitRow(data?.dateOfVisit, dateOfVisitActions);

  const herdRowData = getHerdRowData(herd, isSheep);

  const commonRows = [
    status,
    claimDate,
    organisationName,
    livestock,
    typeOfVisit,
    dateOfVisit,
    ...herdRowData,
  ];

  const commonCowRows = [
    ...commonRows.slice(0, commonRows.indexOf(typeOfVisit)),
    reviewTestResults,
    ...commonRows.slice(commonRows.indexOf(typeOfVisit)),
  ];

  return {
    commonRows,
    commonCowRows,
  };
}

function createBiosecurityRow(data, isEndemicsFollowUp) {
  return () =>
    data?.biosecurity &&
    isEndemicsFollowUp &&
    [PIGS, BEEF, DAIRY].includes(data?.typeOfLivestock) &&
    buildKeyValueJson(
      "Biosecurity assessment",
      data?.typeOfLivestock === PIGS
        ? upperFirstLetter(
            `${data?.biosecurity?.biosecurity}, Assessment percentage: ${data?.biosecurity?.assessmentPercentage}%`,
          )
        : upperFirstLetter(data?.biosecurity),
      true,
    );
}

function createSheepDiseasesTestedRow(data, isEndemicsFollowUp, testResultActions) {
  return () =>
    data?.typeOfLivestock === SHEEP &&
    isEndemicsFollowUp &&
    typeof data.testResults === "object" &&
    data.testResults.length
      ? data.testResults.map((sheepTest, index) => {
          const key = index === 0 ? "Disease or condition test result" : "";
          const relevantSheepPackage = sheepPackages[data?.sheepEndemicsPackage];
          const relevantDiseaseType = relevantSheepPackage.testTypes.find(
            (test) => test.value === sheepTest.diseaseType,
          );
          const value =
            typeof sheepTest.result === "object"
              ? sheepTest.result
                  .map((testResult) => `${testResult.diseaseType} (${testResult.result})</br>`)
                  .join(" ")
              : `${relevantSheepPackage.testTypes.find((test) => test.value === sheepTest.diseaseType)?.text} (${relevantDiseaseType.resultType.find((resultType) => resultType.value === sheepTest.result).text})`;
          return {
            ...buildKeyValueJson(key, value, true),
            actions: index === 0 ? testResultActions : null,
          };
        })
      : [];
}
