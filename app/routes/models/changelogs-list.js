import { getStyleClassByStatus } from "../../constants/status.js";
import { CHANGELOG_TYPE } from "../../constants/index.js";
import {
  upperFirstLetter,
  formattedDateToUk,
  formatTypeOfVisit,
} from "../../lib/display-helper.js";
import { config } from "../../config/index.js";

const serviceUri = config.get("serviceUri");

const respText = "responsive-text";
const col6RespText = `col-6 ${respText}`;

export const getChangeLogTableHeader = (sortField, dataURLPrefix = "/") => {
  const direction = sortField?.direction === "DESC" ? "descending" : "ascending";
  const sort = sortField ? sortField.field : "";

  return [
    {
      text: "Agreement number",
      classes: `col-12 ${respText}`,
    },
    {
      text: "Claim number and type",
      classes: `col-12 ${respText}`,
    },
    {
      text: "Change",
      classes: `col-25 ${respText}`,
    },
    {
      text: "Change date",
      attributes: {
        "aria-sort": sort === "claim date" ? direction : "none",
        "data-url": `${dataURLPrefix}change-logs/sort/claim date`,
      },
      format: "date",
      classes: `col-6 align-left ${respText}`,
    },
    {
      text: "Status",
      classes: col6RespText,
    },
    {
      text: "Details",
      classes: col6RespText,
    },
  ].filter(Boolean);
};

export const getChangeLogTableRows = (changelogs, page, returnPage) =>
  changelogs.map(
    ({ _id, agreementReference, claimReference, claimType, typeOfChange, createdAt, status }) => {
      const row = [
        {
          html: `<a class="govuk-!-margin-0 ${respText}" href="${serviceUri}/agreement/${agreementReference}/claims?page=${page}&returnPage=${returnPage}">${agreementReference}</a>`,
          classes: respText,
        },
        {
          html: `<div>
                <a class="govuk-!-margin-0 ${respText}" href="${serviceUri}/view-claim/${claimReference}?page=${page}&returnPage=${returnPage}">${claimReference}</a>
                <p class="govuk-!-margin-0 ${respText}">${formatTypeOfVisit(claimType)}</p>
              </div>`,
        },
        {
          text: Object.values(CHANGELOG_TYPE).find(({ value }) => value === typeOfChange).text,
          classes: respText,
        },
        {
          text: formattedDateToUk(createdAt),
          format: "date",
          attributes: {
            "data-sort-value": createdAt,
          },
          classes: `${respText} align-left`,
        },
        {
          html: `<span class="app-long-tag"><span class="govuk-tag ${respText} ${getStyleClassByStatus(status)}">${upperFirstLetter(status.toLowerCase()).replaceAll("_", " ")}</span></span>`,
          attributes: {
            "data-sort-value": `${status}`,
          },
        },
        {
          html: `<a class="govuk-!-margin-0 ${respText}" href="${serviceUri}/view-withdraw-claim/${_id}?page=${page}&returnPage=${returnPage}">Details</a>`,
          classes: respText,
        },
      ];

      return row;
    },
  );
