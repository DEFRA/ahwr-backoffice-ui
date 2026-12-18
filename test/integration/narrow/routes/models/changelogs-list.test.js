import {
  getChangeLogTableHeader,
  getChangeLogTableRows,
} from "../../../../../app/routes/models/changelogs-list.js";
import { CHANGELOG_TYPE } from "../../../../../app/constants/index.js";

jest.mock("../../../../../app/config/index.js", () => ({
  config: require("../../../../helpers/mock-config.js").asConvict({
    serviceUri: "test-uri",
  }),
}));

describe("getChangeLogTableHeader", () => {
  it("uses the default sort and URL prefix when no sort is provided", () => {
    const header = getChangeLogTableHeader();
    const changeDateHeader = header[3];

    expect(header).toHaveLength(6);
    expect(changeDateHeader.attributes["aria-sort"]).toBe("none");
    expect(changeDateHeader.attributes["data-url"]).toBe("/change-logs/sort/claim date");
  });

  it("shows descending sort for a claim-date field sorted by descending", () => {
    const header = getChangeLogTableHeader({
      field: "claim date",
      direction: "DESC",
    });

    expect(header[3].attributes["aria-sort"]).toBe("descending");
  });

  it("shows ascending sort for a claim-date field sorted by ascending", () => {
    const header = getChangeLogTableHeader({
      field: "claim date",
      direction: "ASC",
    });

    expect(header[3].attributes["aria-sort"]).toBe("ascending");
  });

  it("shows no claim-date sort state for another sort field", () => {
    const header = getChangeLogTableHeader({
      field: "status",
      direction: "DESC",
    });

    expect(header[3].attributes["aria-sort"]).toBe("none");
  });

  it("uses a custom data URL prefix", () => {
    const header = getChangeLogTableHeader(null, "/agreement/IAHW-1234-5678/");

    expect(header[3].attributes["data-url"]).toBe(
      "/agreement/IAHW-1234-5678/change-logs/sort/claim date",
    );
  });
});

describe("getChangeLogTableRows", () => {
  it("builds all six change-log row fields", () => {
    const changelogs = [
      {
        _id: "change-1",
        agreementReference: "IAHW-1234-5678",
        claimReference: "RESH-1234-5678",
        claimType: "FOLLOW_UP",
        typeOfChange: CHANGELOG_TYPE.DATE_OF_VISIT_CHANGED.value,
        createdAt: "2024-01-15T12:00:00.000Z",
        status: "RECOMMENDED_TO_REJECT",
      },
    ];

    const rows = getChangeLogTableRows(changelogs, 2, "change-logs");
    const row = rows[0];

    expect(rows).toHaveLength(1);
    expect(row[0]).toEqual({
      html: '<a class="govuk-!-margin-0 responsive-text" href="test-uri/agreement/IAHW-1234-5678/claims?page=2&returnPage=change-logs">IAHW-1234-5678</a>',
      classes: "responsive-text",
    });
    expect(row[1].html).toContain(
      'href="test-uri/view-claim/RESH-1234-5678?page=2&returnPage=change-logs"',
    );
    expect(row[1].html).toContain('<p class="govuk-!-margin-0 responsive-text">Endemics</p>');
    expect(row[2]).toEqual({
      text: "Date of visit changed",
      classes: "responsive-text",
    });
    expect(row[3].text).toBe("15/01/2024");
    expect(row[3].format).toBe("date");
    expect(row[3].attributes["data-sort-value"]).toBe("2024-01-15T12:00:00.000Z");
    expect(row[4].html).toContain("govuk-tag--orange");
    expect(row[4].html).toContain("Recommended to reject");
    expect(row[4].attributes["data-sort-value"]).toBe("RECOMMENDED_TO_REJECT");
    expect(row[5]).toEqual({
      html: '<a class="govuk-!-margin-0 responsive-text" href="test-uri/view-withdraw-claim/change-1?page=2&returnPage=change-logs">Details</a>',
      classes: "responsive-text",
    });
  });

  it("formats review claims and a known status", () => {
    const rows = getChangeLogTableRows(
      [
        {
          _id: "change-2",
          agreementReference: "IAHW-1111-2222",
          claimReference: "RESH-1111-2222",
          claimType: "REVIEW",
          typeOfChange: CHANGELOG_TYPE.CLAIM_WITHDRAWN.value,
          createdAt: "2024-02-20",
          status: "WITHDRAWN",
        },
      ],
      1,
      "change-logs",
    );

    expect(rows[0][1].html).toContain('<p class="govuk-!-margin-0 responsive-text">Review</p>');
    expect(rows[0][2].text).toBe("Claim withdrawn");
    expect(rows[0][4].html).toContain("govuk-tag--grey");
    expect(rows[0][4].html).toContain("Withdrawn");
  });

  it("returns an empty array when there are no change logs", () => {
    expect(getChangeLogTableRows([], 1, "change-logs")).toEqual([]);
  });
});
