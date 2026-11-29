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

export const config = {
  host: process.env.HOST ?? "127.0.0.1",
  port: Number.parseInt(process.env.PORT ?? "3000", 10),
  databaseUrl: required("DATABASE_URL"),
  masterKey,
  allowedOrigin: process.env.ALLOWED_ORIGIN ?? "",
  databaseSsl: process.env.DATABASE_SSL !== "false",
};
