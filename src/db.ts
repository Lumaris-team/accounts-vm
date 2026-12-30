import pg from "pg";

export const createPool = (appConfig) => {
  const pool = new pg.Pool({
    connectionString: appConfig.databaseUrl,
    ssl: appConfig.databaseSsl ? { rejectUnauthorized: true } : false,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 5_000,
    query_timeout: 8_000,
  });
  // Without a listener, a dropped idle connection would stop the process.
  pool.on("error", () => console.error("Idle database connection lost"));
  return pool;
};
