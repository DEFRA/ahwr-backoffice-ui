import wreck from "@hapi/wreck";
import { claims } from "../../test/data/claims.js";
import { STATUS } from "ffc-ahwr-common-library";
import {
  getClaim,
  getClaims,
  updateClaimStatus,
  updateClaimData,
  getClaimHistory,
  withdrawClaim,
  getWithdrawalClaimById,
  processWithdrawClaim,
} from "./claims.js";
import { metricsCounter } from "../lib/metrics.js";
import { config } from "../config/index.js";
import { AGREEMENT_TYPE, CLAIM_TYPE, FLAG, SPECIES } from "../constants/index.js";
import { SEARCH_STATUS } from "../routes/utils/get-claim-status-options.js";

jest.mock("@hapi/wreck");
jest.mock("../config", () => ({
  config: require("../../test/helpers/mock-config.js").asConvict({
    applicationApiUri: "https://application-backend",
    apiKeys: { backofficeUiApiKey: "test-api-key" },
  }),
}));
jest.mock("../lib/metrics.js");

const apiKeys = config.get("apiKeys");
const applicationApiUri = config.get("applicationApiUri");

describe("Claims API", () => {
  const applicationReference = "AHWR-1234-APP1";

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("GET getClaim", () => {
    test("returns payload if everything ok", async () => {
      const wreckResponse = {
        payload: claims[0],
        res: {
          statusCode: 200,
        },
        json: true,
      };

      wreck.get = jest.fn().mockResolvedValueOnce(wreckResponse);

      const response = await getClaim("RESH-1111-1111");

      expect(wreck.get).toHaveBeenCalledWith(expect.stringMatching("/claims/RESH-1111-1111"), {
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
      expect(response).toEqual(wreckResponse.payload);
    });

    test("throws error if error returned", async () => {
      const wreckResponse = {
        res: {
          statusCode: 404,
        },
        json: true,
      };

      wreck.get = jest.fn().mockRejectedValueOnce(wreckResponse);

      const logger = { error: jest.fn() };
      await expect(async () => {
        await getClaim("RESH-2222-2222", logger);
      }).rejects.toEqual(wreckResponse);
    });
  });

  describe("POST getClaims", () => {
    const limit = 20;
    const offset = 0;
    const searchText = "12345";
    const searchType = "sbi";
    const endpoint = `${applicationApiUri}/claims/search`;

    test("returns the payload and posts the base search payload", async () => {
      const wreckResponse = {
        payload: { claims, total: claims.length },
        res: {
          statusCode: 200,
        },
        json: true,
      };

      wreck.post = jest.fn().mockResolvedValueOnce(wreckResponse);

      const response = await getClaims({ searchType, searchText }, limit, offset);

      expect(response).toEqual(wreckResponse.payload);
      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          sort: undefined,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("includes agreementType in the payload when a specific type is given", async () => {
      const sort = "ASC";
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims({ searchType, searchText, agreementType: "PBR" }, limit, offset, sort);

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          agreementType: "PBR",
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("omits agreementType from the payload when the type is all", async () => {
      const sort = "ASC";
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims(
        { searchType, searchText, agreementType: AGREEMENT_TYPE.ALL },
        limit,
        offset,
        sort,
      );

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("includes claimType in the payload when a specific claim type is given", async () => {
      const sort = "ASC";
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims(
        { searchType, searchText, claimType: CLAIM_TYPE.REVIEW },
        limit,
        offset,
        sort,
      );

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          claimType: CLAIM_TYPE.REVIEW,
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("omits claimType from the payload when the claim type is all", async () => {
      const sort = "ASC";
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims({ searchType, searchText, claimType: CLAIM_TYPE.ALL }, limit, offset, sort);

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("includes species in the payload when a specific species is given", async () => {
      const sort = "ASC";
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims({ searchType, searchText, species: "sheep" }, limit, offset, sort);

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          species: "sheep",
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("omits species from the payload when the species is all", async () => {
      const sort = "ASC";
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims({ searchType, searchText, species: SPECIES.ALL }, limit, offset, sort);

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("includes flag in the payload when a specific flag is given", async () => {
      const sort = "ASC";
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims({ searchType, searchText, flag: "FLAGGED" }, limit, offset, sort);

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          flag: "FLAGGED",
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("omits flag from the payload when the flag is all", async () => {
      const sort = "ASC";
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims({ searchType, searchText, flag: FLAG.ALL }, limit, offset, sort);

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("includes status in the payload when a specific type is given", async () => {
      const sort = "ASC";
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims({ searchType, searchText, status: "AGREED" }, limit, offset, sort);

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          status: "AGREED",
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("omits status from the payload when the type is all", async () => {
      const sort = "ASC";
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims({ searchType, searchText, status: SEARCH_STATUS.ALL }, limit, offset, sort);

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("includes the date range in the payload when dateFrom and dateTo are given", async () => {
      const sort = "ASC";
      const dateFrom = new Date(Date.UTC(2026, 1, 1));
      const dateTo = new Date(Date.UTC(2026, 6, 15));
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims({ searchType, searchText, dateFrom, dateTo }, limit, offset, sort);

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          dateFrom,
          dateTo,
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("omits the date range from the payload when dateFrom and dateTo are absent", async () => {
      const sort = "ASC";
      wreck.post = jest.fn().mockResolvedValueOnce({ payload: { claims: [], total: 0 } });

      await getClaims({ searchType, searchText }, limit, offset, sort);

      expect(wreck.post).toHaveBeenCalledWith(endpoint, {
        payload: {
          search: { text: searchText, type: searchType },
          limit,
          offset,
          sort,
        },
        json: true,
        headers: { "x-api-key": apiKeys.backofficeUiApiKey },
      });
    });

    test("throws error if error returned", async () => {
      const wreckResponse = {
        res: {
          statusCode: 500,
        },
        json: true,
      };

      wreck.post = jest.fn().mockRejectedValueOnce(wreckResponse);

      const logger = { error: jest.fn() };
      await expect(async () => {
        await getClaims({ searchType: "sbi", searchText: "1010" }, 10, 10, "ASC", logger);
      }).rejects.toEqual(wreckResponse);
    });
  });

  describe("PUT updateClaimStatus", () => {
    test("returns payload if all ok", async () => {
      const wreckResponse = {
        payload: claims[0],
        res: {
          statusCode: 200,
        },
        json: true,
      };

      wreck.put = jest.fn().mockResolvedValueOnce(wreckResponse);

      const response = await updateClaimStatus(applicationReference, "Admin", STATUS.IN_CHECK);

      expect(response).toEqual(wreckResponse.payload);
      expect(metricsCounter).toHaveBeenCalledWith("claim_status_update");
    });

    test("throws error if error returned", async () => {
      const wreckResponse = {
        payload: claims[0],
        res: {
          statusCode: 400,
        },
        json: true,
      };

      wreck.put = jest.fn().mockRejectedValueOnce(wreckResponse);
      const logger = { error: jest.fn() };

      await expect(async () => {
        await updateClaimStatus(applicationReference, "Admin", STATUS.IN_CHECK, logger);
      }).rejects.toEqual(wreckResponse);
      expect(metricsCounter).not.toHaveBeenCalled();
    });
  });

  describe("POST withdrawClaim", () => {
    const withdrawal = {
      reasonForWithdrawal: "unintentionalTypingError",
      issueDiscovery: "customerContactedRPA",
      withdrawalDetails: "Wrong date entered",
    };

    describe("when the request succeeds", () => {
      const wreckResponse = {
        payload: claims[0],
        res: { statusCode: 200 },
        json: true,
      };
      let response;

      beforeEach(async () => {
        wreck.post = jest.fn().mockResolvedValueOnce(wreckResponse);
        response = await withdrawClaim(applicationReference, "Admin", withdrawal);
      });

      test("posts the withdrawal to the backend", () => {
        expect(wreck.post).toHaveBeenCalledWith(`${applicationApiUri}/claims/withdraw`, {
          payload: { reference: applicationReference, user: "Admin", ...withdrawal },
          json: true,
          headers: { "x-api-key": apiKeys.backofficeUiApiKey },
        });
        expect(metricsCounter).toHaveBeenCalledWith("claim_withdraw");
      });

      test("returns the payload", () => {
        expect(response).toEqual(wreckResponse.payload);
      });
    });

    describe("when the request fails", () => {
      const wreckResponse = { payload: claims[0], res: { statusCode: 400 }, json: true };
      const logger = { error: jest.fn() };

      beforeEach(() => {
        wreck.post = jest.fn().mockRejectedValueOnce(wreckResponse);
      });

      test("throws", async () => {
        await expect(
          withdrawClaim(applicationReference, "Admin", withdrawal, logger),
        ).rejects.toEqual(wreckResponse);
      });

      test("does not count the metric", async () => {
        await withdrawClaim(applicationReference, "Admin", withdrawal, logger).catch(() => {});

        expect(metricsCounter).not.toHaveBeenCalled();
      });
    });
  });

  describe("PUT updateClaimData", () => {
    test("returns payload if everything is ok", async () => {
      const wreckResponse = {
        payload: {},
        res: {
          statusCode: 204,
        },
        json: true,
      };
      const logger = { error: jest.fn() };

      wreck.put = jest.fn().mockResolvedValueOnce(wreckResponse);

      const response = await updateClaimData(
        applicationReference,
        {
          vetsName: "John Doe",
          dateOfVisit: "2025-01-17",
          vetRCVSNumber: "123456",
        },
        "my note",
        "Admin",
        logger,
      );

      expect(response).toEqual(wreckResponse.payload);
      expect(metricsCounter).toHaveBeenCalledWith("claim_data_update");
    });

    test("throws error if error returned", async () => {
      const wreckResponse = {
        payload: {},
        res: {
          statusCode: 400,
        },
        json: true,
      };

      wreck.put = jest.fn().mockRejectedValueOnce(wreckResponse);
      const logger = { error: jest.fn() };

      await expect(async () => {
        await updateClaimData(
          applicationReference,
          {
            vetsName: "John Doe",
            dateOfVisit: "2025-01-17",
            vetRCVSNumber: "123456",
          },
          "my note",
          "Admin",
          logger,
        );
      }).rejects.toEqual(wreckResponse);
      expect(metricsCounter).not.toHaveBeenCalled();
    });
  });

  describe("GET getClaimHistory", () => {
    test("returns payload if all fine", async () => {
      const wreckResponse = {
        payload: claims[0],
        res: {
          statusCode: 200,
        },
        json: true,
      };

      wreck.get = jest.fn().mockResolvedValueOnce(wreckResponse);

      const response = await getClaimHistory("RESH-1111-1111");

      expect(wreck.get).toHaveBeenCalledWith(
        expect.stringMatching("/claims/RESH-1111-1111/history"),
        {
          json: true,
          headers: { "x-api-key": apiKeys.backofficeUiApiKey },
        },
      );
      expect(response).toEqual(wreckResponse.payload);
    });

    test("throws error on error response", async () => {
      const wreckResponse = {
        res: {
          statusCode: 404,
        },
        json: true,
      };

      wreck.get = jest.fn().mockRejectedValueOnce(wreckResponse);

      const logger = { error: jest.fn() };
      await expect(async () => {
        await getClaimHistory("RESH-2222-2222", logger);
      }).rejects.toEqual(wreckResponse);
    });
  });

  describe("GET getWithdrawalClaimById", () => {
    test("returns payload if all fine", async () => {
      const wreckResponse = {
        payload: claims[0],
        res: {
          statusCode: 200,
        },
        json: true,
      };

      wreck.get = jest.fn().mockResolvedValueOnce(wreckResponse);

      const response = await getWithdrawalClaimById("691df90a35d046309ef9fe45");

      expect(wreck.get).toHaveBeenCalledWith(
        `${applicationApiUri}/claims/view-withdraw-claim/691df90a35d046309ef9fe45`,
        {
          json: true,
          headers: { "x-api-key": apiKeys.backofficeUiApiKey },
        },
      );
      expect(response).toEqual(wreckResponse.payload);
    });

    test("throws error on error response", async () => {
      const wreckResponse = { payload: claims[0], res: { statusCode: 500 }, json: true };
      const logger = { error: jest.fn() };

      wreck.get = jest.fn().mockRejectedValueOnce(wreckResponse);

      await expect(getWithdrawalClaimById("691df90a35d046309ef9fe45", logger)).rejects.toEqual(
        wreckResponse,
      );
      expect(logger.error).toHaveBeenCalledWith({
        error: wreckResponse,
        endpoint: `${applicationApiUri}/claims/view-withdraw-claim/691df90a35d046309ef9fe45`,
      });
    });
  });

  describe("POST processWithdrawal", () => {
    const changeDecision = "APPROVED";

    const logger = { error: jest.fn() };

    describe("when the request succeeds", () => {
      const wreckResponse = {
        payload: claims[0],
        res: { statusCode: 200 },
        json: true,
      };
      let response;

      beforeEach(async () => {
        wreck.put = jest.fn().mockResolvedValueOnce(wreckResponse);
        response = await processWithdrawClaim(
          "123",
          "RESH-1111-1111",
          "Admin",
          changeDecision,
          logger,
        );
      });

      test("posts the withdrawal to the backend", () => {
        expect(wreck.put).toHaveBeenCalledWith(
          `${applicationApiUri}/claims/process-withdrawal-claim`,
          {
            payload: { id: "123", reference: "RESH-1111-1111", user: "Admin", changeDecision },
            json: true,
            headers: { "x-api-key": apiKeys.backofficeUiApiKey },
          },
        );
        expect(metricsCounter).toHaveBeenCalledWith("claim_withdraw");
      });

      test("returns the payload", () => {
        expect(response).toEqual(wreckResponse.payload);
      });
    });

    describe("when the request fails", () => {
      const wreckResponse = { payload: claims[0], res: { statusCode: 500 }, json: true };

      beforeEach(() => {
        jest.clearAllMocks();
        wreck.put = jest.fn().mockRejectedValueOnce(wreckResponse);
      });

      test("throws", async () => {
        await expect(
          processWithdrawClaim("123", "RESH-1111-1111", "Admin", changeDecision, logger),
        ).rejects.toEqual(wreckResponse);
      });

      test("logs the error", async () => {
        await processWithdrawClaim("123", "RESH-1111-1111", "Admin", changeDecision, logger).catch(
          () => {},
        );

        expect(logger.error).toHaveBeenCalledWith({
          error: wreckResponse,
          endpoint: `${applicationApiUri}/claims/process-withdrawal-claim`,
        });
      });

      test("does not count the metric", async () => {
        await processWithdrawClaim("123", "RESH-1111-1111", "Admin", changeDecision, logger).catch(
          () => {},
        );

        expect(metricsCounter).not.toHaveBeenCalled();
      });
    });
  });
});
