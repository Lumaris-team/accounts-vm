import { createHash, timingSafeEqual } from "node:crypto";

const digest = value => createHash("sha256").update(value).digest();

const validate = (body, fields) => {
  const allowedFields = new Set(fields);
  if (Object.keys(body).some((field) => !allowedFields.has(field))) throw new Error("INVALID_INPUT");
  for (const field of fields) {
    if (typeof body[field] !== "string" || body[field].trim() === "") throw new Error("INVALID_INPUT");
  }
  if (body.username && !/^[a-zA-Z0-9_-]{3,64}$/.test(body.username)) throw new Error("INVALID_INPUT");
  if (body.email && (body.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))) throw new Error("INVALID_INPUT");
};

export const createRequestHandler = (authService, appConfig) => async (request, response) => {
  const token = appConfig.serviceToken;
  response.setHeader("Cache-Control", "private, no-store");
  response.setHeader("Vary", "Origin");
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "no-referrer");
  if (request.headers.origin != null || !token || token.length < 32 ||
      !timingSafeEqual(digest(request.headers.authorization || ""), digest("Bearer " + token))) {
    response.writeHead(403);
    response.end();
    return;
  }
  if (request.method !== "POST" || !["/sign-up", "/sign-in"].includes(request.url.split("?")[0])) {
    response.writeHead(404, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "NOT_FOUND" }));
    return;
  }

  try {
    const body = await readRequestBody(request);
    const path = request.url.split("?")[0];
    if (path === "/sign-up") {
      validate(body, ["username", "email"]);
      const result = await authService.signUp(body);
      response.writeHead(201, headers);
      response.end(JSON.stringify(result));
      return;
    }
    validate(body, ["email"]);
    const result = await authService.signIn(body);
    response.writeHead(200, headers);
    response.end(JSON.stringify(result));
  } catch (error) {
    const code = String(error?.message || "");
    const status = code === "INVALID_CREDENTIALS" ? 401 : code === "ACCOUNT_ALREADY_EXISTS" ? 409 : code.startsWith("INVALID_") ? 400 : 500;
    if (status === 500) console.error("Account service request failed");
    response.writeHead(status, headers);
    response.end(JSON.stringify({ error: status === 500 ? "INTERNAL_ERROR" : code }));
  }
};

const headers = { "content-type": "application/json; charset=utf-8" };

const readRequestBody = async (request) => {
  if (!(request.headers["content-type"] ?? "").includes("application/json")) {
    throw new Error("INVALID_CONTENT_TYPE");
  }
  request.setEncoding("utf8");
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
