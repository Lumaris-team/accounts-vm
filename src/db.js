import pg from "pg";

export const createPool = (appConfig) =>
  new pg.Pool({
    connectionString: appConfig.databaseUrl,
    ssl: appConfig.databaseSsl ? { rejectUnauthorized: true } : false,
    max: 10,
    idleTimeoutMillis: 30_000,
  });
