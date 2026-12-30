import { errorPagesPlugin } from "./error-pages.js";

describe("error pages logging", () => {
  const serverLogger = { error: jest.fn() };
  const server = { ext: jest.fn(), logger: serverLogger };
  const h = { continue: Symbol("continue"), view: jest.fn() };
  let handleResponse;

  beforeAll(() => {
    errorPagesPlugin.plugin.register(server);
    handleResponse = server.ext.mock.calls[0][1];
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("logs an error to the request logger when available", () => {
    const error = new Error("Missing");
    error.isBoom = true;
    error.output = { payload: { statusCode: 404, message: "Not Found" } };
    const logger = { error: jest.fn(), mixins: { trace: { id: "trace-id" } } };

    expect(handleResponse({ response: error, logger }, h)).toBe(h.continue);
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({
          code: 404,
          message: "Not Found",
          stack_trace: error.stack,
          id: "trace-id",
        }),
      }),
      "Error: Missing",
    );
    expect(serverLogger.error).not.toHaveBeenCalled();
  });

  test("uses the server logger when the request logger is unavailable", () => {
    const error = new Error("Unavailable");
    const response = {
      isBoom: true,
      data: { error },
      output: { payload: { statusCode: 500, message: "Internal Server Error" } },
    };
    const code = jest.fn().mockReturnValue("error page");
    h.view.mockReturnValue({ code });

    expect(handleResponse({ response }, h)).toBe("error page");
    expect(serverLogger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        error: expect.objectContaining({
          code: 500,
          message: "Internal Server Error",
          stack_trace: error.stack,
          id: undefined,
        }),
      }),
      "Error: Unavailable",
    );
    expect(h.view).toHaveBeenCalledWith("error-pages/500", { check_username: undefined });
    expect(code).toHaveBeenCalledWith(500);
  });
});
