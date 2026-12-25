import "node:process";

const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
};

const masterKey = required("MASTER_KEY");
if (!/^[A-Za-z0-9+/]{43}=$/.test(masterKey)) {
  throw new Error("MASTER_KEY must be a base64-encoded 32-byte value");
}

const serviceToken = required("ACCOUNTS_SERVICE_TOKEN");
if (serviceToken.length < 32 || serviceToken === masterKey || /\s/.test(serviceToken)) {
  throw new Error("Use an independent ACCOUNTS_SERVICE_TOKEN of at least 32 characters");
}

export const config = {
  host: process.env.HOST ?? "127.0.0.1",
  port: Number.parseInt(process.env.PORT ?? "3000", 10),
  databaseUrl: required("DATABASE_URL"),
  masterKey,
  serviceToken,
  databaseSsl: process.env.DATABASE_SSL !== "false",
};
