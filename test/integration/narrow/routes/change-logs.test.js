import { changeLogsRoutes } from "../../../../app/routes/change-logs.js";
import { getChangeLogSearch, setChangeLogSearch } from "../../../../app/session/index.js";
import { getChangeLogs } from "../../../../app/api/change-logs.js";
import { getPagination, getPagingData } from "../../../../app/pagination.js";
import {
  getChangeLogTableHeader,
  getChangeLogTableRows,
} from "../../../../app/routes/models/changelogs-list.js";
import { getAgreementTypeOptions } from "../../../../app/routes/utils/get-agreement-type-options.js";
import {
  getChangeTypeOptions,
  getChangeStatusOptions,
} from "../../../../app/routes/utils/get-change-log-options.js";
import {
  AGREEMENT_TYPE,
  CHANGELOG_TYPE,
  CHANGELOG_STATUS,
} from "../../../../app/constants/index.js";
import { StatusCodes } from "http-status-codes";

const MAIN_FOLDER = "../../../../";

jest.mock(`${MAIN_FOLDER}app/session/index.js`, () => ({
  getChangeLogSearch: jest.fn(),
  setChangeLogSearch: jest.fn(),
}));

jest.mock(`${MAIN_FOLDER}app/api/change-logs.js`, () => ({
  getChangeLogs: jest.fn(),
}));

jest.mock(`${MAIN_FOLDER}app/pagination.js`, () => ({
  getPagination: jest.fn(),
  getPagingData: jest.fn(),
}));

jest.mock(`${MAIN_FOLDER}app/routes/models/changelogs-list.js`, () => ({
  getChangeLogTableHeader: jest.fn(),
  getChangeLogTableRows: jest.fn(),
}));

jest.mock(`${MAIN_FOLDER}app/routes/utils/get-agreement-type-options.js`, () => ({
  getAgreementTypeOptions: jest.fn(),
}));

jest.mock(`${MAIN_FOLDER}app/routes/utils/get-change-log-options.js`, () => ({
  getChangeTypeOptions: jest.fn(),
  getChangeStatusOptions: jest.fn(),
}));

jest.mock(`${MAIN_FOLDER}app/config/index.js`, () => ({
  config: require(`${MAIN_FOLDER}test/helpers/mock-config.js`).asConvict({
    displayPageSizeChangeLogs: 50,
  }),
}));

describe("changeLogsRoutes", () => {
  const getRoute = (method, path) =>
    changeLogsRoutes.find((route) => route.method === method && route.path === path);

  const mockLogger = {
    error: jest.fn(),
  };

  let h;

  beforeEach(() => {
    jest.clearAllMocks();
    setChangeLogSearch.mockReset();

    h = {
      view: jest.fn(() => h),
      code: jest.fn(() => h),
      takeover: jest.fn(() => "takeover-result"),
    };

    getPagination.mockReturnValue({ limit: 50, offset: 0 });
    getPagingData.mockReturnValue({
      previous: null,
      next: null,
      pages: null,
    });
    getChangeLogSearch.mockReturnValue(undefined);
    getChangeLogTableHeader.mockReturnValue(["header"]);
    getAgreementTypeOptions.mockReturnValue(["agreement-option"]);
    getChangeTypeOptions.mockReturnValue(["change-type-option"]);
    getChangeStatusOptions.mockReturnValue(["change-status-option"]);
    getChangeLogTableRows.mockReturnValue(["row"]);
  });

  it("renders the default change logs view when no changes are found", async () => {
    getChangeLogs.mockResolvedValue({ changelogs: [], total: 0 });
    const request = {
      query: { page: 1 },
      logger: mockLogger,
    };

    await getRoute("GET", "/change-logs").options.handler(request, h);

    expect(getPagination).toHaveBeenCalledWith(1, 50);
    expect(getChangeLogTableHeader).toHaveBeenCalledWith({
      field: "claim date",
      direction: "DESC",
    });
    expect(getChangeLogs).toHaveBeenCalledWith(
      {
        agreementType: AGREEMENT_TYPE.ALL,
        changeType: CHANGELOG_TYPE.ALL.value,
        changeStatus: CHANGELOG_STATUS.ALL.value,
      },
      50,
      0,
      { field: "claim date", direction: "DESC" },
      mockLogger,
    );
    expect(h.view).toHaveBeenCalledWith("change-logs", {
      header: ["header"],
      rows: [],
      previous: null,
      next: null,
      pages: null,
      error: "No changes found based on selected filters.",
      total: 0,
      agreementTypeOptions: ["agreement-option"],
      changeTypeOptions: ["change-type-option"],
      changeStatusOptions: ["change-status-option"],
    });
  });

  it("renders saved search values and change log rows", async () => {
    const sort = { field: "change date", direction: "ASC" };
    getChangeLogSearch.mockImplementation((request, key) => {
      if (key === "sort") return sort;
      if (key === "agreementType") return AGREEMENT_TYPE.IAHW;
      if (key === "changeType") return CHANGELOG_TYPE.URN_CHANGED.value;
      if (key === "changeStatus") return CHANGELOG_STATUS.APPROVED.value;
      return undefined;
    });
    getChangeLogs.mockResolvedValue({
      changelogs: [{ _id: "change-1" }],
      total: 1,
    });
    const request = {
      query: { page: 1 },
      logger: mockLogger,
    };

    await getRoute("GET", "/change-logs").options.handler(request, h);

    expect(getChangeLogTableHeader).toHaveBeenCalledWith(sort);
    expect(getChangeLogTableRows).toHaveBeenCalledWith([{ _id: "change-1" }], 1, "change-logs");
    expect(getChangeLogs).toHaveBeenCalledWith(
      {
        agreementType: AGREEMENT_TYPE.IAHW,
        changeType: CHANGELOG_TYPE.URN_CHANGED.value,
        changeStatus: CHANGELOG_STATUS.APPROVED.value,
      },
      50,
      0,
      sort,
      mockLogger,
    );
    expect(h.view).toHaveBeenCalledWith("change-logs", {
      header: ["header"],
      rows: ["row"],
      previous: null,
      next: null,
      pages: null,
      error: null,
      total: 1,
      agreementTypeOptions: ["agreement-option"],
      changeTypeOptions: ["change-type-option"],
      changeStatusOptions: ["change-status-option"],
    });
  });

  it("logs and rethrows an error when the GET view cannot be loaded", async () => {
    const error = new Error("load failed");
    getChangeLogs.mockRejectedValue(error);
    const request = {
      query: { page: 1 },
      logger: mockLogger,
    };

    await expect(getRoute("GET", "/change-logs").options.handler(request, h)).rejects.toBe(error);
    expect(mockLogger.error).toHaveBeenCalledWith({ err: error });
  });

  it.each([
    ["claim date", "descending", "ASC"],
    ["claim date", "ascending", "DESC"],
  ])("sets sort direction for field %s and direction %s", async (field, direction, expected) => {
    const request = { params: { field, direction } };

    await expect(
      getRoute("GET", "/change-logs/sort/{field}/{direction}").options.handler(request),
    ).resolves.toBe(1);
    expect(setChangeLogSearch).toHaveBeenCalledWith(
      request,
      "sort",
      expect.objectContaining({ field, direction: expected }),
    );
  });

  it("clears all change log filters and renders the view", async () => {
    getChangeLogs.mockResolvedValue({ changelogs: [], total: 0 });
    const request = {
      query: { page: 1 },
      logger: mockLogger,
    };

    await getRoute("GET", "/change-logs/clear").options.handler(request, h);

    expect(setChangeLogSearch).toHaveBeenCalledWith(request, "agreementType", AGREEMENT_TYPE.ALL);
    expect(setChangeLogSearch).toHaveBeenCalledWith(
      request,
      "changeType",
      CHANGELOG_TYPE.ALL.value,
    );
    expect(setChangeLogSearch).toHaveBeenCalledWith(
      request,
      "changeStatus",
      CHANGELOG_STATUS.ALL.value,
    );
    expect(h.view).toHaveBeenCalledWith("change-logs", expect.any(Object));
  });

  it("logs and rethrows an error when clearing filters fails", async () => {
    const error = new Error("clear failed");
    getChangeLogs.mockRejectedValue(error);
    const request = {
      query: { page: 1 },
      logger: mockLogger,
    };

    await expect(getRoute("GET", "/change-logs/clear").options.handler(request, h)).rejects.toBe(
      error,
    );
    expect(mockLogger.error).toHaveBeenCalledWith({ err: error });
  });

  it("logs and rethrows an error when storing cleared filters fails", async () => {
    const error = new Error("clear filter storage failed");
    setChangeLogSearch.mockImplementation(() => {
      throw error;
    });
    const request = {
      query: { page: 1 },
      logger: mockLogger,
    };

    await expect(getRoute("GET", "/change-logs/clear").options.handler(request, h)).rejects.toBe(
      error,
    );
    expect(mockLogger.error).toHaveBeenCalledWith({ err: error });
  });

  it("stores submitted filters and renders the view", async () => {
    getChangeLogs.mockResolvedValue({ changelogs: [], total: 0 });
    const request = {
      query: { page: 1 },
      payload: {
        agreementType: AGREEMENT_TYPE.PBR,
        changeType: CHANGELOG_TYPE.CLAIM_WITHDRAWN.value,
        changeStatus: CHANGELOG_STATUS.PENDING.value,
      },
      logger: mockLogger,
    };

    await getRoute("POST", "/change-logs").options.handler(request, h);

    expect(setChangeLogSearch).toHaveBeenCalledWith(request, "agreementType", AGREEMENT_TYPE.PBR);
    expect(setChangeLogSearch).toHaveBeenCalledWith(
      request,
      "changeType",
      CHANGELOG_TYPE.CLAIM_WITHDRAWN.value,
    );
    expect(setChangeLogSearch).toHaveBeenCalledWith(
      request,
      "changeStatus",
      CHANGELOG_STATUS.PENDING.value,
    );
    expect(h.view).toHaveBeenCalledWith("change-logs", expect.any(Object));
  });

  it("uses default filters when POST payload is empty", async () => {
    getChangeLogs.mockResolvedValue({ changelogs: [], total: 0 });
    const request = {
      query: { page: 1 },
      payload: undefined,
      logger: mockLogger,
    };

    await getRoute("POST", "/change-logs").options.handler(request, h);

    expect(setChangeLogSearch).toHaveBeenCalledWith(request, "agreementType", AGREEMENT_TYPE.ALL);
    expect(setChangeLogSearch).toHaveBeenCalledWith(
      request,
      "changeType",
      CHANGELOG_TYPE.ALL.value,
    );
    expect(setChangeLogSearch).toHaveBeenCalledWith(
      request,
      "changeStatus",
      CHANGELOG_STATUS.ALL.value,
    );
  });

  it("renders a bad request response when POST view loading fails", async () => {
    const error = new Error("post failed");
    getChangeLogs.mockRejectedValue(error);
    const request = {
      query: { page: 1 },
      payload: { agreementType: AGREEMENT_TYPE.PBR },
      logger: mockLogger,
    };

    const result = await getRoute("POST", "/change-logs").options.handler(request, h);

    expect(mockLogger.error).toHaveBeenCalledWith({ error });
    expect(h.view).toHaveBeenCalledWith("change-logs", {
      agreementType: AGREEMENT_TYPE.PBR,
      error,
    });
    expect(h.code).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
    expect(h.takeover).toHaveBeenCalled();
    expect(result).toBe("takeover-result");
  });

  it("renders a bad request response when storing POST filters fails", async () => {
    const error = new Error("filter storage failed");
    setChangeLogSearch.mockImplementation(() => {
      throw error;
    });
    const request = {
      query: { page: 1 },
      payload: { agreementType: AGREEMENT_TYPE.PBR },
      logger: mockLogger,
    };

    const result = await getRoute("POST", "/change-logs").options.handler(request, h);

    expect(mockLogger.error).toHaveBeenCalledWith({ error });
    expect(h.view).toHaveBeenCalledWith("change-logs", {
      agreementType: AGREEMENT_TYPE.PBR,
      error,
    });
    expect(h.code).toHaveBeenCalledWith(StatusCodes.BAD_REQUEST);
    expect(h.takeover).toHaveBeenCalled();
    expect(result).toBe("takeover-result");
  });
});
