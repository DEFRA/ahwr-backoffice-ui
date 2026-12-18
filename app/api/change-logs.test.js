import wreck from "@hapi/wreck";
import { config } from "../config/index.js";
import { getChangeLogs } from "./change-logs.js";

jest.mock("@hapi/wreck");
jest.mock("../config/index.js", () => ({
  config: require("../../test/helpers/mock-config.js").asConvict({
    applicationApiUri: "https://application-backend",
    apiKeys: { backofficeUiApiKey: "test-api-key" },
  }),
}));

describe("change logs API", () => {
  const applicationApiUri = config.get("applicationApiUri");
  const apiKeys = config.get("apiKeys");

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("returns the change logs payload and posts the search parameters", async () => {
    const payload = {
      changelogs: [{ _id: "change-1" }],
      total: 1,
    };
    const wreckResponse = { payload };
    const searchParameters = {
      agreementType: "IAHW",
      changeType: "CLAIM_WITHDRAWN",
      changeStatus: "PENDING",
    };
    const sort = { field: "claim date", direction: "DESC" };
    const limit = 50;
    const offset = 0;
    wreck.post = jest.fn().mockResolvedValueOnce(wreckResponse);

    const response = await getChangeLogs(searchParameters, limit, offset, sort);

    expect(response).toEqual(payload);
    expect(wreck.post).toHaveBeenCalledWith(`${applicationApiUri}/changelogs/search`, {
      payload: {
        limit,
        offset,
        agreementType: "IAHW",
        changeType: "CLAIM_WITHDRAWN",
        changeStatus: "PENDING",
        sort,
      },
      json: true,
      headers: { "x-api-key": apiKeys.backofficeUiApiKey },
    });
  });

  it("logs and rethrows errors returned while fetching change logs", async () => {
    const error = new Error("Request failed");
    const logger = { error: jest.fn() };
    wreck.post = jest.fn().mockRejectedValueOnce(error);

    await expect(
      getChangeLogs(
        {
          agreementType: "ALL",
          changeType: "ALL",
          changeStatus: "ALL",
        },
        50,
        0,
        { field: "claim date", direction: "DESC" },
        logger,
      ),
    ).rejects.toBe(error);

    expect(logger.error).toHaveBeenCalledWith({ err: error }, "Error fetching changes");
  });
});
