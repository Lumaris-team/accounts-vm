const validate = (body, fields) => {
  for (const field of fields) {
    if (typeof body[field] !== "string" || body[field].trim() === "") throw new Error("INVALID_INPUT");
  }
  if (body.username && (body.username.length < 3 || body.username.length > 64)) throw new Error("INVALID_INPUT");
  if (body.email && (body.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))) throw new Error("INVALID_INPUT");
  if (body.password && (body.password.length < 12 || body.password.length > 128)) throw new Error("INVALID_INPUT");
};

export const createRequestHandler = (authService, appConfig) => async (request, response) => {
  const origin = request.headers.get("origin") ?? "";
  const allowedOrigin = appConfig.allowedOrigin && origin === appConfig.allowedOrigin ? origin : appConfig.allowedOrigin;
  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "access-control-allow-origin": allowedOrigin,
      "access-control-allow-headers": "content-type",
      "access-control-allow-methods": "POST, OPTIONS",
    });
    response.end();
    return;
  }
  if (request.method !== "POST" || !["/sign-up", "/sign-in"].includes(new URL(request.url, "http://localhost").pathname)) {
    response.writeHead(404, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "NOT_FOUND" }));
    return;
  }

  try {
    const body = await readRequestBody(request);
    const path = new URL(request.url, "http://localhost").pathname;
    if (path === "/sign-up") {
      validate(body, ["username", "email", "password"]);
      const result = await authService.signUp(body);
      response.writeHead(201, headers(allowedOrigin));
      response.end(JSON.stringify(result));
      return;
    }
    validate(body, ["identifier", "password"]);
    const result = await authService.signIn(body);
    response.writeHead(200, headers(allowedOrigin));
    response.end(JSON.stringify(result));
  } catch (error) {
    const code = error.message;
    const status = code === "INVALID_CREDENTIALS" ? 401 : code === "ACCOUNT_ALREADY_EXISTS" ? 409 : code.startsWith("INVALID_") ? 400 : 500;
    if (status === 500) console.error("Request failed", error);
    response.writeHead(status, headers(allowedOrigin));
    response.end(JSON.stringify({ error: status === 500 ? "INTERNAL_ERROR" : code }));
  }
};

const headers = (origin) => ({
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "access-control-allow-origin": origin,
  "access-control-allow-headers": "content-type",
  "access-control-allow-methods": "POST, OPTIONS",
});

const readRequestBody = async (request) => {
  if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
    throw new Error("INVALID_CONTENT_TYPE");
  }
  let data = "";
  for await (const chunk of request) {
    data += chunk;
    if (Buffer.byteLength(data) > 16_384) throw new Error("INVALID_BODY");
  }
  let body;
  try {
    body = JSON.parse(data);
  } catch {
    throw new Error("INVALID_BODY");
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("INVALID_BODY");
  return body;
};
