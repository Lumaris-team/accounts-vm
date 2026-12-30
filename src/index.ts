import { createServer } from "node:http";
import { config } from "./config.ts";
import { createPool } from "./db.ts";
import { createAuthService } from "./auth.ts";
import { createRequestHandler } from "./server.ts";

const pool = createPool(config);
const authService = createAuthService(pool, config);
const server = createServer(
  { maxHeaderSize: 16_384 },
  createRequestHandler(authService, config),
);
// Slow or incomplete requests must not hold connections open.
server.headersTimeout = 10_000;
server.requestTimeout = 15_000;
server.maxHeadersCount = 64;

server.listen(config.port, config.host, () => {
  console.log(`Authentication API listening on ${config.host}:${config.port}`);
});

const shutdown = async (signal) => {
  console.log(`${signal} received; shutting down`);
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
};

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
