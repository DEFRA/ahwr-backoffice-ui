describe("config", () => {
  const originalEnvironment = { ...process.env };
  const environmentKeys = [
    "NODE_ENV",
    "REDIS_HOST",
    "REDIS_KEY_PREFIX",
    "REDIS_USERNAME",
    "REDIS_PASSWORD",
    "BACKOFFICE_UI_API_KEY",
    "COOKIE_PASSWORD",
    "PORT",
    "AHWR_SERVICE_URI",
    "AHWR_APPLICATION_BACKEND_URL",
    "AHWR_PAYMENT_PROXY_URL",
    "AHWR_MESSAGE_GENERATOR_URL",
    "AHWR_DOCUMENT_GENERATOR_URL",
    "AHWR_COMMS_PROXY_URL",
    "DISPLAY_PAGE_SIZE",
    "DISPLAY_PAGE_SIZE_CHANGE_LOGS",
    "SUPER_ADMINS",
    "SERVICE_VERSION",
    "SERVICE_NAME",
    "LOG_LEVEL",
    "USE_PRETTY_PRINT",
    "LOG_REDACT",
    "WITHDRAW_CLAIM_ENABLED",
    "WITHDRAWAL_REQUEST_ENABLED",
    "TEST_RESULT_CHANGE_ENABLED",
    "PERF_TEST_ENABLED",
    "AADAR_ENABLED",
    "AADAR_CLIENT_ID",
    "AADAR_AUTHORITY_URL",
    "AADAR_REDIRECT_URL",
  ];

  const clearEnvironment = () => {
    environmentKeys.forEach((key) => delete process.env[key]);
  };

  const loadConfig = () => {
    jest.resetModules();
    return require("./index.js").config;
  };

  beforeEach(clearEnvironment);

  afterEach(() => {
    clearEnvironment();
    Object.assign(process.env, originalEnvironment);
  });

  test("uses false defaults outside explicitly enabled environment variables", () => {
    process.env.NODE_ENV = "test";

    const config = loadConfig();

    expect(config.get("withdrawClaimEnabled")).toBe(false);
    expect(config.get("withdrawalRequestEnabled")).toBe(false);
    expect(config.get("changeTestResultEnabled")).toBe(false);
    expect(config.get("perfTestEnabled")).toBe(false);
    expect(config.get("auth.enabled")).toBe(false);
    expect(config.get("isTest")).toBe(true);
    expect(config.get("useRedis")).toBe(false);
    expect(config.get("logLevel")).toBe("silent");
    expect(config.get("logFormat")).toBe("ecs");
  });

  test("reads enabled feature and authentication environment variables", () => {
    process.env.NODE_ENV = "test";
    process.env.WITHDRAW_CLAIM_ENABLED = "true";
    process.env.WITHDRAWAL_REQUEST_ENABLED = "true";
    process.env.TEST_RESULT_CHANGE_ENABLED = "true";
    process.env.PERF_TEST_ENABLED = "true";
    process.env.AADAR_ENABLED = "true";
    process.env.USE_PRETTY_PRINT = "true";
    process.env.LOG_REDACT = "password,token";
    process.env.SUPER_ADMINS = " admin-one, Admin-Two ";

    const config = loadConfig();

    expect(config.get("withdrawClaimEnabled")).toBe(true);
    expect(config.get("withdrawalRequestEnabled")).toBe(true);
    expect(config.get("changeTestResultEnabled")).toBe(true);
    expect(config.get("perfTestEnabled")).toBe(true);
    expect(config.get("auth.enabled")).toBe(true);
    expect(config.get("logFormat")).toBe("pino-pretty");
    expect(config.get("logRedact")).toEqual(["password", "token"]);
    expect(config.get("superAdmins")).toEqual(["admin-one", "admin-two"]);
  });

  test("loads production settings and validates the strict configuration", () => {
    process.env.NODE_ENV = "production";
    process.env.COOKIE_PASSWORD = "a-production-cookie-password-at-least-32-characters";
    process.env.PORT = "3000";
    process.env.BACKOFFICE_UI_API_KEY = "test-api-key";
    process.env.AHWR_SERVICE_URI = "https://service.example";
    process.env.AHWR_APPLICATION_BACKEND_URL = "https://application.example";
    process.env.AHWR_PAYMENT_PROXY_URL = "https://payment.example";
    process.env.AHWR_MESSAGE_GENERATOR_URL = "https://message.example";
    process.env.AHWR_DOCUMENT_GENERATOR_URL = "https://document.example";
    process.env.AHWR_COMMS_PROXY_URL = "https://comms.example";
    process.env.SERVICE_VERSION = "1.0.0";
    process.env.SERVICE_NAME = "ahwr-backoffice-ui";
    process.env.AADAR_CLIENT_ID = "test-client-id";
    process.env.AADAR_AUTHORITY_URL = "https://authority.example";
    process.env.AADAR_REDIRECT_URL = "https://redirect.example";

    const config = loadConfig();

    expect(config.get("isProd")).toBe(true);
    expect(config.get("isTest")).toBe(false);
    expect(config.get("isMetricsEnabled")).toBe(true);
    expect(config.get("useRedis")).toBe(true);
    expect(config.get("cookie.isSecure")).toBe(true);
    expect(config.get("cache.options.useSingleInstanceCache")).toBe(false);
    expect(config.get("cache.options.useTLS")).toBe(true);
    expect(config.get("logLevel")).toBe("info");
  });
});
