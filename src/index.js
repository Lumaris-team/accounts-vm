import { createServer } from "node:http";
import { config } from "./config.js";
import { createPool } from "./db.js";
import { createAuthService } from "./auth.js";
import { createRequestHandler } from "./server.js";

const pool = createPool(config);
const authService = createAuthService(pool, config);
const server = createServer(createRequestHandler(authService, config));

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
