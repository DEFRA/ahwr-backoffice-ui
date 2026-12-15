import * as cheerio from "cheerio";
import { permissions } from "../../../../app/auth/permissions.js";
import { createServer } from "../../../../app/server.js";
import { StatusCodes } from "http-status-codes";
import { config } from "../../../../app/config/index.js";
import { getWithdrawalClaimById, processWithdrawClaim } from "../../../../app/api/claims.js";
import { getCrumbs } from "../../../utils/get-crumbs.js";

jest.mock("../../../../app/config/index.js", () => {
  const { asConvict } = require("../../../helpers/mock-config.js");
  const values = jest.requireActual("../../../../app/config/index.js").config.getProperties();
  values.superAdmins = ["superadmin@test"];
  values.withdrawClaimEnabled = true;
  values.withdrawalRequestEnabled = true;
  return { config: asConvict(values) };
});
jest.mock("../../../../app/auth");
jest.mock("../../../../app/api/claims");

const { administrator, recommender, authoriser } = permissions;

const id = "REBC-V46M-92Z2";

const withdrawalRequest = {
  id: "123",
  claimReference: "REBC-V46M-92Z2",
  agreementReference: "IAHW-GKZ8-V4U5",
  sbi: "200329191",
  reasonForChange: "vetSummaryEnteredIncorrectly",
  issueDiscovery: "customerContactedRPA",
  changeDetails: "test 2 for rejection",
  createdBy: "ddDeveloper",
  createdAt: "2024-03-25T12:20:18.307Z",
  claim: {
    reference: "REBC-V46M-92Z2",
    applicationReference: "IAHW-GKZ8-V4U5",
    status: "IN_CHECK",
    isWithdrawalRequested: true,
  },
};

const buildAuth = (scope, name, username) => ({
  strategy: "session-auth",
  credentials: { scope: [scope], account: { name, username } },
});

const adminAuth = buildAuth(administrator, "Plain Admin", "notsuperadmin@test");
const authoriserAuth = buildAuth(authoriser, "Authoriser", "authoriser@test");
const caseOfficerAuth = buildAuth(recommender, "Case Officer", "caseofficer@test");

const injectView = (server, auth) =>
  server.inject({ method: "GET", url: `/view-withdraw-claim/${id}`, auth });

describe("Withdrawal claim review page", () => {
  let server;

  beforeAll(async () => {
    server = await createServer();
  });

  afterAll(async () => {
    await server.stop();
  });

  beforeEach(() => {
    config.set("withdrawClaimEnabled", true);
    config.set("withdrawalRequestEnabled", true);
    getWithdrawalClaimById.mockResolvedValue(withdrawalRequest);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe(`GET /view-withdraw-claim/${id}`, () => {
    test("renders the withdrawal request details", async () => {
      const res = await injectView(server, adminAuth);
      const $ = cheerio.load(res.payload);

      expect(res.statusCode).toBe(StatusCodes.OK);
      expect($("h1").text()).toContain(`Claim ${withdrawalRequest.claimReference} withdrawn`);
      expect(res.payload).toContain("Claim Number");
      expect(res.payload).toContain(withdrawalRequest.claimReference);
      expect(res.payload).toContain("Date of withdrawal");
      expect(res.payload).toContain("Reason for withdrawal");
      expect(res.payload).toContain("How the issue was discovered");
      expect(res.payload).toContain("Details on why this claim should be withdrawn");
      expect(res.payload).toContain("vetSummaryEnteredIncorrectly");
      expect(res.payload).toContain("customerContactedRPA");
      expect(res.payload).toContain("test 2 for rejection");
      expect($(".govuk-back-link").attr("href")).toBe("/claims");
    });

    test("fetches the withdrawal request for the claim reference", async () => {
      await injectView(server, adminAuth);

      expect(getWithdrawalClaimById).toHaveBeenCalledWith(id, expect.anything());
    });

    describe("approve or reject form", () => {
      test("shows the form to an administrator who did not create the request", async () => {
        const res = await injectView(server, adminAuth);
        const $ = cheerio.load(res.payload);

        expect(res.statusCode).toBe(StatusCodes.OK);
        expect(res.payload).toContain("Approve or reject the change?");
        expect($("form").attr("action")).toBe(`/process-withdraw-request/${id}`);
        expect($("input[name='changeDecision'][value='APPROVED']")).toHaveLength(1);
        expect($("input[name='changeDecision'][value='REJECTED']")).toHaveLength(1);
        expect($("#btnProcessWithdrawalRequest")).toHaveLength(1);
      });

      test("shows the form to an authoriser who did not create the request", async () => {
        const res = await injectView(server, authoriserAuth);

        expect(res.statusCode).toBe(StatusCodes.OK);
        expect(res.payload).toContain("Approve or reject the change?");
      });

      test("hides the form for a case officer", async () => {
        const res = await injectView(server, caseOfficerAuth);

        expect(res.statusCode).toBe(StatusCodes.OK);
        expect(res.payload).not.toContain("Approve or reject the change?");
        expect(res.payload).not.toContain("process-withdraw-request");
      });

      test("hides the form when the user created the withdrawal request", async () => {
        const res = await injectView(
          server,
          buildAuth(administrator, "ddDeveloper", "developer@test"),
        );

        expect(res.statusCode).toBe(StatusCodes.OK);
        expect(res.payload).not.toContain("Approve or reject the change?");
      });

      test("hides the form when the claim is not in check", async () => {
        getWithdrawalClaimById.mockResolvedValue({
          ...withdrawalRequest,
          claim: { ...withdrawalRequest.claim, status: "PAID" },
        });

        const res = await injectView(server, adminAuth);

        expect(res.statusCode).toBe(StatusCodes.OK);
        expect(res.payload).not.toContain("Approve or reject the change?");
      });

      test("hides the form when no withdrawal request is pending on the claim", async () => {
        getWithdrawalClaimById.mockResolvedValue({
          ...withdrawalRequest,
          claim: { ...withdrawalRequest.claim, isWithdrawalRequested: false },
        });

        const res = await injectView(server, adminAuth);

        expect(res.statusCode).toBe(StatusCodes.OK);
        expect(res.payload).not.toContain("Approve or reject the change?");
      });

      test("hides the form when the withdrawal request feature is disabled", async () => {
        config.set("withdrawalRequestEnabled", false);

        const res = await injectView(server, adminAuth);

        expect(res.statusCode).toBe(StatusCodes.OK);
        expect(res.payload).not.toContain("Approve or reject the change?");
      });
    });
  });

  describe(`POST /process-withdraw-request/${id}`, () => {
    const injectDecision = async (server, auth, payload = {}) => {
      const crumb = await getCrumbs(server);
      return server.inject({
        method: "POST",
        url: `/process-withdraw-request/${id}`,
        auth,
        payload: { changeDecision: "APPROVED", crumb, ...payload },
        headers: { cookie: `crumb=${crumb}` },
      });
    };

    test("approving calls the backend and redirects to the claim", async () => {
      const res = await injectDecision(server, adminAuth, { page: "2" });

      expect(res.statusCode).toBe(StatusCodes.MOVED_TEMPORARILY);
      expect(res.headers.location).toBe(`/view-claim/${withdrawalRequest.claimReference}?page=2`);
      expect(processWithdrawClaim).toHaveBeenCalledWith(
        id,
        withdrawalRequest.claimReference,
        "Plain Admin",
        "APPROVED",
        expect.anything(),
      );
    });

    test("rejecting passes the rejected decision to the backend", async () => {
      const res = await injectDecision(server, authoriserAuth, { changeDecision: "REJECTED" });

      expect(res.statusCode).toBe(StatusCodes.MOVED_TEMPORARILY);
      expect(processWithdrawClaim).toHaveBeenCalledWith(
        id,
        withdrawalRequest.claimReference,
        "Authoriser",
        "REJECTED",
        expect.anything(),
      );
    });

    test("re-renders the page with a 400 when no decision is selected", async () => {
      const crumb = await getCrumbs(server);
      const res = await server.inject({
        method: "POST",
        url: `/process-withdraw-request/${id}`,
        auth: adminAuth,
        payload: { crumb },
        headers: { cookie: `crumb=${crumb}` },
      });
      const $ = cheerio.load(res.payload);

      expect(res.statusCode).toBe(StatusCodes.BAD_REQUEST);
      expect(res.payload).toContain("Select if you want to approve or reject the changes");
      expect($("h1").text()).toContain(`Claim ${withdrawalRequest.claimReference} withdrawn`);
    });

    test("forbids a case officer", async () => {
      const res = await injectDecision(server, caseOfficerAuth);

      expect(res.statusCode).toBe(StatusCodes.FORBIDDEN);
      expect(processWithdrawClaim).not.toHaveBeenCalled();
    });

    test("forbids approval when the claim is not in check", async () => {
      getWithdrawalClaimById.mockResolvedValue({
        ...withdrawalRequest,
        claim: { ...withdrawalRequest.claim, status: "PAID" },
      });

      const res = await injectDecision(server, adminAuth);

      expect(res.statusCode).toBe(StatusCodes.FORBIDDEN);
      expect(processWithdrawClaim).not.toHaveBeenCalled();
    });

    test("forbids approval when no withdrawal request is pending", async () => {
      getWithdrawalClaimById.mockResolvedValue({
        ...withdrawalRequest,
        claim: { ...withdrawalRequest.claim, isWithdrawalRequested: false },
      });

      const res = await injectDecision(server, adminAuth);

      expect(res.statusCode).toBe(StatusCodes.FORBIDDEN);
      expect(processWithdrawClaim).not.toHaveBeenCalled();
    });

    test("forbids approval when the feature is disabled", async () => {
      config.set("withdrawalRequestEnabled", false);

      const res = await injectDecision(server, adminAuth);

      expect(res.statusCode).toBe(StatusCodes.FORBIDDEN);
      expect(processWithdrawClaim).not.toHaveBeenCalled();
    });
  });
});
