import { createServer } from "../server.js";
import { config } from "../config/index.js";
import { headerPlugin } from "./header.js";

let server;

beforeAll(async () => {
  server = await createServer();
});

const getHeaders = async (url = "/accessibility") => {
  const { headers } = await server.inject({
    method: "GET",
    url,
  });

  return headers;
};

describe("security headers", () => {
  test.each([
    ["x-frame-options", "deny"],
    ["x-content-type-options", "nosniff"],
    ["access-control-allow-origin", config.get("serviceUri")],
    ["cross-origin-opener-policy", "same-origin"],
    ["cross-origin-embedder-policy", "require-corp"],
    ["x-robots-tag", "noindex, nofollow"],
    ["strict-transport-security", "max-age=31536000;"],
    ["cache-control", "no-store"],
    ["referrer-policy", "no-referrer"],
  ])("sets %s to the expected value", async (header, value) => {
    const headers = await getHeaders();

    expect(headers[header]).toBe(value);
  });

  test("skips the headers when the response has no header element", async () => {
    const { headers } = await server.inject({
      method: "POST",
      url: "/nonsense",
    });

    expect(headers["x-frame-options"]).toBeUndefined();
  });

  test("does not add headers to a 404 response with a header method", () => {
    const pluginServer = { ext: jest.fn() };
    headerPlugin.plugin.register(pluginServer, headerPlugin.options);
    const handleResponse = pluginServer.ext.mock.calls[0][1];
    const header = jest.fn();
    const h = { continue: Symbol("continue") };

    expect(handleResponse({ response: { statusCode: 404, header } }, h)).toBe(h.continue);
    expect(header).not.toHaveBeenCalled();
  });

  test("accepts a URL string for server injection", async () => {
    const response = await server.inject("http://localhost/accessibility");

    expect(response.statusCode).toBe(200);
  });

  test("preserves an explicitly supplied Host header during injection", async () => {
    server.route({
      method: "GET",
      path: "/test-injection-host",
      options: { auth: false },
      handler: (request) => request.headers.host,
    });

    const response = await server.inject({
      method: "GET",
      url: "/test-injection-host",
      headers: { host: "example.test" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.payload).toBe("example.test");
  });
});
