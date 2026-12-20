import { getClaimViewStates } from "./get-claim-view-states.js";
import { STATUS as status } from "ffc-ahwr-common-library";
import { permissions } from "../../auth/permissions.js";
import { config } from "../../config/index.js";
const { administrator, recommender, processor, authoriser, user } = permissions;

jest.mock("../../config", () => ({
  config: require("../../../test/helpers/mock-config.js").asConvict({
    superAdmins: ["currentuser@test"],
    withdrawClaimEnabled: true,
    withdrawalRequestEnabled: true,
  }),
}));

const currentUser = "testUser";

const buildRequest = ({ scope, query = {}, username = "" }) => ({
  query,
  auth: {
    isAuthenticated: true,
    credentials: {
      account: { name: currentUser, username },
      scope: [scope],
    },
  },
});

const noPermissions = {
  withdrawAction: false,
  changeTestResultAction: false,
  moveToInCheckAction: false,
  moveToInCheckForm: false,
  recommendAction: false,
  recommendToPayForm: false,
  recommendToRejectForm: false,
  authoriseAction: false,
  authoriseForm: false,
  rejectAction: false,
  rejectForm: false,
  updateStatusAction: false,
  updateStatusForm: false,
  updateDateOfVisitAction: false,
  updateDateOfVisitForm: false,
  updateVetRCVSNumberAction: false,
  updateVetRCVSNumberForm: false,
  updateVetsNameAction: false,
  updateVetsNameForm: false,
};

const changeDataActions = {
  updateDateOfVisitAction: true,
  updateVetRCVSNumberAction: true,
  updateVetsNameAction: true,
};

describe("getClaimViewStates", () => {
  describe("user: admin", () => {
    test("no claim status", () => {
      const request = buildRequest({ scope: administrator });
      const state = getClaimViewStates({ request });

      expect(state).toEqual(noPermissions);
    });

    test("status: on hold", () => {
      const request = buildRequest({ scope: administrator, query: { moveToInCheck: false } });
      const state = getClaimViewStates({ request, claimStatus: status.ON_HOLD });

      expect(state).toEqual({
        ...noPermissions,
        moveToInCheckAction: true,
      });
    });

    test("status: on hold, query: moveToInCheck", () => {
      const request = buildRequest({ scope: administrator, query: { moveToInCheck: true } });
      const state = getClaimViewStates({ request, claimStatus: status.ON_HOLD });

      expect(state).toEqual({
        ...noPermissions,
        moveToInCheckForm: true,
      });
    });

    test("status: in check", () => {
      const request = buildRequest({
        scope: administrator,
        query: { recommendToPay: false, recommendToReject: false },
      });
      const state = getClaimViewStates({ request, claimStatus: status.IN_CHECK });

      expect(state).toEqual({
        ...noPermissions,
        withdrawAction: true,
        recommendAction: true,
      });
    });

    test("status: in check, query: recommendToPay", () => {
      const request = buildRequest({ scope: administrator, query: { recommendToPay: true } });
      const state = getClaimViewStates({ request, claimStatus: status.IN_CHECK });

      expect(state).toEqual({
        ...noPermissions,
        withdrawAction: true,
        recommendToPayForm: true,
      });
    });

    test("status: in check, query: recommendToReject", () => {
      const request = buildRequest({ scope: administrator, query: { recommendToReject: true } });
      const state = getClaimViewStates({ request, claimStatus: status.IN_CHECK });

      expect(state).toEqual({
        ...noPermissions,
        withdrawAction: true,
        recommendToRejectForm: true,
      });
    });

    test("status: in recommended to pay, recommender: different person", () => {
      const request = buildRequest({ scope: administrator, query: { approve: false } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_PAY,
        currentStatusEvent,
      });

      expect(state).toEqual({ ...noPermissions, authoriseAction: true });
    });

    test("status: in recommended to pay, recommender: same person", () => {
      const request = buildRequest({ scope: administrator, query: { approve: false } });
      const currentStatusEvent = {
        updatedBy: currentUser,
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_PAY,
        currentStatusEvent,
      });

      expect(state).toEqual(noPermissions);
    });

    test("status: in recommended to pay, query: approve, recommender: different person", () => {
      const request = buildRequest({ scope: administrator, query: { approve: true } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_PAY,
        currentStatusEvent,
      });

      expect(state).toEqual({
        ...noPermissions,
        authoriseForm: true,
      });
    });

    test("status: in recommended to reject, recommender: different person", () => {
      const request = buildRequest({ scope: administrator, query: { reject: false } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_REJECT,
        currentStatusEvent,
      });

      expect(state).toEqual({
        ...noPermissions,
        rejectAction: true,
      });
    });

    test("status: in recommended to reject, recommender: same person", () => {
      const request = buildRequest({ scope: administrator, query: { reject: false } });
      const currentStatusEvent = {
        updatedBy: currentUser,
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_REJECT,
        currentStatusEvent,
      });

      expect(state).toEqual(noPermissions);
    });

    test("status: in recommended to reject, query: reject, recommender: different person", () => {
      const request = buildRequest({ scope: administrator, query: { reject: true } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_REJECT,
        currentStatusEvent,
      });

      expect(state).toEqual({
        ...noPermissions,
        rejectForm: true,
      });
    });

    test("status: in recommended to reject, query: reject, recommender: same person", () => {
      const request = buildRequest({ scope: administrator, query: { reject: true } });
      const currentStatusEvent = {
        updatedBy: currentUser,
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_REJECT,
        currentStatusEvent,
      });

      expect(state).toEqual(noPermissions);
    });

    test("statusUpdateAction, claimStatus: any", () => {
      const request = buildRequest({
        scope: administrator,
        query: { updateStatus: false },
        username: "notSuperAdmin@test",
      });

      const state = getClaimViewStates({ request, claimStatus: status.REJECTED });

      expect(state).toEqual(noPermissions);
    });

    test("statusUpdateForm, claimStatus: any, query: update", () => {
      const request = buildRequest({
        scope: administrator,
        query: { update: true },
        username: "notSuperAdmin@test",
      });

      const state = getClaimViewStates({ request, claimStatus: status.REJECTED });

      expect(state).toEqual(noPermissions);
    });
  });

  describe("user: recommender", () => {
    test("no claim status", () => {
      const request = buildRequest({ scope: recommender });
      const state = getClaimViewStates({ request });

      expect(state).toEqual(noPermissions);
    });

    test("status: on hold", () => {
      const request = buildRequest({ scope: recommender, query: { moveToInCheck: false } });
      const state = getClaimViewStates({ request, claimStatus: status.ON_HOLD });

      expect(state).toEqual({
        ...noPermissions,
        moveToInCheckAction: true,
      });
    });

    test("status: on hold, query: moveToInCheck", () => {
      const request = buildRequest({ scope: recommender, query: { moveToInCheck: true } });
      const state = getClaimViewStates({ request, claimStatus: status.ON_HOLD });

      expect(state).toEqual({
        ...noPermissions,
        moveToInCheckForm: true,
      });
    });

    test("status: in check", () => {
      const request = buildRequest({
        scope: recommender,
        query: { recommendToPay: false, recommendToReject: false },
      });
      const state = getClaimViewStates({ request, claimStatus: status.IN_CHECK });

      expect(state).toEqual({
        ...noPermissions,
        withdrawAction: true,
        recommendAction: true,
      });
    });

    test("status: in check, query: recommendToPay", () => {
      const request = buildRequest({ scope: recommender, query: { recommendToPay: true } });
      const state = getClaimViewStates({ request, claimStatus: status.IN_CHECK });

      expect(state).toEqual({ ...noPermissions, withdrawAction: true, recommendToPayForm: true });
    });

    test("status: in check, query: recommendToReject", () => {
      const request = buildRequest({ scope: recommender, query: { recommendToReject: true } });
      const state = getClaimViewStates({ request, claimStatus: status.IN_CHECK });

      expect(state).toEqual({
        ...noPermissions,
        withdrawAction: true,
        recommendToRejectForm: true,
      });
    });

    test("status: in recommended to pay, recommender: different person", () => {
      const request = buildRequest({ scope: recommender, query: { approve: false } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_PAY,
        currentStatusEvent,
      });

      expect(state).toEqual(noPermissions);
    });

    test("status: in recommended to pay, query: approve, recommender: different person", () => {
      const request = buildRequest({ scope: recommender, query: { approve: true } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_PAY,
        currentStatusEvent,
      });

      expect(state).toEqual(noPermissions);
    });

    test("status: in recommended to reject, recommender: different person", () => {
      const request = buildRequest({ scope: recommender, query: { reject: false } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_REJECT,
        currentStatusEvent,
      });

      expect(state).toEqual(noPermissions);
    });

    test("status: in recommended to reject, query: reject, recommender: different person", () => {
      const request = buildRequest({ scope: recommender, query: { reject: true } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_REJECT,
        currentStatusEvent,
      });

      expect(state).toEqual(noPermissions);
    });
  });

  describe("user: authoriser", () => {
    test("no claim status", () => {
      const request = buildRequest({ scope: authoriser });
      const state = getClaimViewStates({ request });

      expect(state).toEqual(noPermissions);
    });

    test("status: on hold", () => {
      const request = buildRequest({ scope: authoriser, query: { moveToInCheck: false } });
      const state = getClaimViewStates({ request, claimStatus: status.ON_HOLD });

      expect(state).toEqual({
        ...noPermissions,
        moveToInCheckAction: true,
      });
    });

    test("status: on hold, query: moveToInCheck", () => {
      const request = buildRequest({ scope: authoriser, query: { moveToInCheck: true } });
      const state = getClaimViewStates({ request, claimStatus: status.ON_HOLD });

      expect(state).toEqual({
        ...noPermissions,
        moveToInCheckForm: true,
      });
    });

    test("status: in check", () => {
      const request = buildRequest({
        scope: authoriser,
        query: { recommendToPay: false, recommendToReject: false },
      });
      const state = getClaimViewStates({ request, claimStatus: status.IN_CHECK });

      expect(state).toEqual(noPermissions);
    });

    test("status: in check, query: recommendToPay", () => {
      const request = buildRequest({ scope: authoriser, query: { recommendToPay: true } });
      const state = getClaimViewStates({ request, claimStatus: status.IN_CHECK });

      expect(state).toEqual(noPermissions);
    });

    test("status: in check, query: recommendToReject", () => {
      const request = buildRequest({ scope: authoriser, query: { recommendToReject: true } });
      const state = getClaimViewStates({ request, claimStatus: status.IN_CHECK });

      expect(state).toEqual(noPermissions);
    });

    test("status: in recommended to pay, recommender: different person", () => {
      const request = buildRequest({ scope: authoriser, query: { approve: false } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_PAY,
        currentStatusEvent,
      });

      expect(state).toEqual({
        ...noPermissions,
        authoriseAction: true,
      });
    });

    test("status: in recommended to pay, query: approve, recommender: different person", () => {
      const request = buildRequest({ scope: authoriser, query: { approve: true } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_PAY,
        currentStatusEvent,
      });

      expect(state).toEqual({
        ...noPermissions,
        authoriseForm: true,
      });
    });

    test("status: in recommended to reject, recommender: different person", () => {
      const request = buildRequest({ scope: authoriser, query: { reject: false } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_REJECT,
        currentStatusEvent,
      });

      expect(state).toEqual({
        ...noPermissions,
        rejectAction: true,
      });
    });

    test("status: in recommended to reject, query: reject, recommender: different person", () => {
      const request = buildRequest({ scope: authoriser, query: { reject: true } });
      const currentStatusEvent = {
        updatedBy: "someone else",
      };
      const state = getClaimViewStates({
        request,
        claimStatus: status.RECOMMENDED_TO_REJECT,
        currentStatusEvent,
      });

      expect(state).toEqual({
        ...noPermissions,
        rejectForm: true,
      });
    });
  });

  describe("user: user", () => {
    test("status: on hold", () => {
      const request = buildRequest({ scope: user, query: { moveToInCheck: false } });
      const state = getClaimViewStates({ request, claimStatus: status.ON_HOLD });

      expect(state).toEqual(noPermissions);
    });
  });

  describe("user: super admin", () => {
    test("claimStatus: withdrawn, cannot change claim data", () => {
      const request = buildRequest({
        scope: administrator,
        username: "currentUser@test",
      });

      const state = getClaimViewStates({ request, claimStatus: status.WITHDRAWN });

      expect(state).toEqual(noPermissions);
    });

    test("no claim status", () => {
      const request = buildRequest({
        scope: administrator,
        username: "currentUser@test",
      });

      const state = getClaimViewStates({ request });

      expect(state).toEqual({
        ...noPermissions,
        ...changeDataActions,
        updateStatusAction: true,
      });
    });

    test("statusUpdateAction, claimStatus: any", () => {
      const request = buildRequest({
        scope: administrator,
        query: { updateStatus: false },
        username: "currentUser@test",
      });

      const state = getClaimViewStates({ request, claimStatus: status.REJECTED });

      expect(state).toEqual({
        ...noPermissions,
        ...changeDataActions,
        updateStatusAction: true,
      });
    });

    test("statusUpdateForm, claimStatus: any, query: updateStatus", () => {
      const request = buildRequest({
        scope: administrator,
        query: { updateStatus: true },
        username: "currentUser@test",
      });

      const state = getClaimViewStates({ request, claimStatus: status.REJECTED });

      expect(state).toEqual({
        ...noPermissions,
        ...changeDataActions,
        updateStatusAction: true,
        updateStatusForm: true,
      });
    });

    test("statusUpdateForm, claimStatus: ready to pay, query: updateStatus", () => {
      const request = buildRequest({
        scope: administrator,
        query: { updateStatus: true },
        username: "currentUser@test",
      });

      const state = getClaimViewStates({ request, claimStatus: status.READY_TO_PAY });

      expect(state).toEqual(noPermissions);
    });

    describe.each([
      ["in check", status.IN_CHECK],
      ["paid", status.PAID],
      ["rejected", status.REJECTED],
    ])("claimStatus: %s", (_, claimStatus) => {
      test("vet name, RCVS number and date of visit changes are available", () => {
        const request = buildRequest({
          scope: administrator,
          username: "currentUser@test",
        });

        const state = getClaimViewStates({ request, claimStatus });

        expect(state.updateVetsNameAction).toBe(true);
        expect(state.updateVetRCVSNumberAction).toBe(true);
        expect(state.updateDateOfVisitAction).toBe(true);
      });
    });

    describe.each([
      ["agreed", status.AGREED],
      ["not agreed", status.NOT_AGREED],
      ["on hold", status.ON_HOLD],
      ["ready to pay", status.READY_TO_PAY],
      ["recommended to pay", status.RECOMMENDED_TO_PAY],
      ["recommended to reject", status.RECOMMENDED_TO_REJECT],
    ])("claimStatus: %s", (_, claimStatus) => {
      test("vet name, RCVS number and date of visit changes are not available", () => {
        const request = buildRequest({
          scope: administrator,
          username: "currentUser@test",
        });

        const state = getClaimViewStates({ request, claimStatus });

        expect(state.updateVetsNameAction).toBe(false);
        expect(state.updateVetRCVSNumberAction).toBe(false);
        expect(state.updateDateOfVisitAction).toBe(false);
      });

      test("status change remains available (unaffected by data-edit restriction)", () => {
        const request = buildRequest({
          scope: administrator,
          username: "currentUser@test",
        });

        const state = getClaimViewStates({ request, claimStatus });

        expect(state.updateStatusAction).toBe(
          ![status.READY_TO_PAY, status.PAID].includes(claimStatus),
        );
      });
    });
  });
});

describe("withdraw button", () => {
  const buildInCheckRequest = (scope, username = "someone@test") =>
    buildRequest({
      scope,
      query: { recommendToPay: false, recommendToReject: false },
      username,
    });

  afterEach(() => {
    config.set("withdrawClaimEnabled", true);
    config.set("withdrawalRequestEnabled", true);
  });

  test("withdrawAction: true for recommender, status in check and toggle enabled", () => {
    const state = getClaimViewStates({
      request: buildInCheckRequest(recommender),
      claimStatus: status.IN_CHECK,
    });

    expect(state.withdrawAction).toBe(true);
  });

  test.each([
    ["recommender", recommender],
    ["processor", processor],
  ])("withdrawAction: true for a case officer (%s)", (_label, scope) => {
    const state = getClaimViewStates({
      request: buildInCheckRequest(scope),
      claimStatus: status.IN_CHECK,
    });

    expect(state.withdrawAction).toBe(true);
  });

  test("withdrawAction: false for an authoriser", () => {
    const state = getClaimViewStates({
      request: buildInCheckRequest(authoriser),
      claimStatus: status.IN_CHECK,
    });

    expect(state.withdrawAction).toBe(false);
  });

  test("withdrawAction: true for a user (case officer role)", () => {
    const state = getClaimViewStates({
      request: buildInCheckRequest(user),
      claimStatus: status.IN_CHECK,
    });

    expect(state.withdrawAction).toBe(true);
  });

  test("withdrawAction: true for an administrator or super admin", () => {
    const state = getClaimViewStates({
      request: buildInCheckRequest(administrator, "currentUser@test"),
      claimStatus: status.IN_CHECK,
    });

    expect(state.withdrawAction).toBe(true);
  });

  test("withdrawAction: false when toggle disabled", () => {
    config.set("withdrawClaimEnabled", false);

    const state = getClaimViewStates({
      request: buildInCheckRequest(recommender),
      claimStatus: status.IN_CHECK,
    });

    expect(state.withdrawAction).toBe(false);
  });

  test("withdrawAction: false when status is not in check", () => {
    const state = getClaimViewStates({
      request: buildInCheckRequest(recommender),
      claimStatus: status.READY_TO_PAY,
    });

    expect(state.withdrawAction).toBe(false);
  });

  test("withdrawAction: false when the application is flagged", () => {
    const state = getClaimViewStates({
      request: buildInCheckRequest(recommender),
      claimStatus: status.IN_CHECK,
      isFlagged: true,
    });

    expect(state.withdrawAction).toBe(false);
  });

  test("withdrawAction: false when a withdrawal request is already pending", () => {
    const state = getClaimViewStates({
      request: buildInCheckRequest(recommender),
      claimStatus: status.IN_CHECK,
      isWithdrawalRequested: true,
    });

    expect(state.withdrawAction).toBe(false);
  });

  describe("when withdrawalRequestEnabled is off (pre AHWR-2298 behaviour)", () => {
    beforeEach(() => {
      config.set("withdrawalRequestEnabled", false);
    });

    test.each([
      ["recommender", recommender],
      ["processor", processor],
      ["user", user],
      ["authoriser", authoriser],
    ])("withdrawAction: false for a %s", (_label, scope) => {
      const state = getClaimViewStates({
        request: buildInCheckRequest(scope),
        claimStatus: status.IN_CHECK,
      });

      expect(state.withdrawAction).toBe(false);
    });

    test("withdrawAction: false for an administrator who is not a super admin", () => {
      const state = getClaimViewStates({
        request: buildInCheckRequest(administrator, "notsuperadmin@test"),
        claimStatus: status.IN_CHECK,
      });

      expect(state.withdrawAction).toBe(false);
    });

    test("withdrawAction: true for a super admin on an in check, unflagged claim", () => {
      const state = getClaimViewStates({
        request: buildInCheckRequest(administrator, "currentUser@test"),
        claimStatus: status.IN_CHECK,
      });

      expect(state.withdrawAction).toBe(true);
    });

    test("withdrawAction: still true for a super admin when a withdrawal request flag is set (flag ignored)", () => {
      const state = getClaimViewStates({
        request: buildInCheckRequest(administrator, "currentUser@test"),
        claimStatus: status.IN_CHECK,
        isWithdrawalRequested: true,
      });

      expect(state.withdrawAction).toBe(true);
    });

    test.each([
      ["not in check", { claimStatus: status.READY_TO_PAY }],
      ["flagged", { claimStatus: status.IN_CHECK, isFlagged: true }],
    ])("withdrawAction: false for a super admin when the claim is %s", (_label, extra) => {
      const state = getClaimViewStates({
        request: buildInCheckRequest(administrator, "currentUser@test"),
        ...extra,
      });

      expect(state.withdrawAction).toBe(false);
    });

    test("withdrawAction: false when the withdraw claim toggle is disabled", () => {
      config.set("withdrawClaimEnabled", false);

      const state = getClaimViewStates({
        request: buildInCheckRequest(administrator, "currentUser@test"),
        claimStatus: status.IN_CHECK,
      });

      expect(state.withdrawAction).toBe(false);
    });
  });
});

describe("change test result link", () => {
  const buildInCheckRequest = (scope) =>
    buildRequest({
      scope,
      query: { recommendToPay: false, recommendToReject: false },
      username: "someone@test",
    });

  beforeEach(() => {
    config.set("testResultChangeEnabled", true);
  });

  afterEach(() => {
    config.set("testResultChangeEnabled", false);
  });

  test.each([
    ["recommender", recommender],
    ["processor", processor],
    ["user", user],
    ["authoriser", authoriser],
    ["administrator", administrator],
  ])("changeTestResultAction: true for a %s when the claim is in check", (_label, scope) => {
    const state = getClaimViewStates({
      request: buildInCheckRequest(scope),
      claimStatus: status.IN_CHECK,
    });

    expect(state.changeTestResultAction).toBe(true);
  });

  test.each([
    status.ON_HOLD,
    status.RECOMMENDED_TO_PAY,
    status.RECOMMENDED_TO_REJECT,
    status.READY_TO_PAY,
    status.PAID,
    status.REJECTED,
    status.WITHDRAWN,
  ])("changeTestResultAction: false when the claim status is %s", (claimStatus) => {
    const state = getClaimViewStates({
      request: buildInCheckRequest(recommender),
      claimStatus,
    });

    expect(state.changeTestResultAction).toBe(false);
  });

  test("changeTestResultAction: false when the toggle is disabled", () => {
    config.set("testResultChangeEnabled", false);

    const state = getClaimViewStates({
      request: buildInCheckRequest(recommender),
      claimStatus: status.IN_CHECK,
    });

    expect(state.changeTestResultAction).toBe(false);
  });
});
