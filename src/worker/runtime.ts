import type { Env } from "./env";
import { openDatabase } from "./lib/libsql-d1";

/** A deployment setup mistake. The message names settings only (never values), so it is safe to show. */
export class ConfigError extends Error {}

const required = (name: string): string => {
  const value = process.env[name]?.trim();
  if (!value) throw new ConfigError(`Server setup incomplete: the environment variable ${name} is not set.`);
  return value;
};

const databaseUrl = (): string => {
  const url = required("TURSO_DATABASE_URL");
  if (process.env.VERCEL && !/^(libsql|https):\/\//.test(url)) {
    throw new ConfigError("Server setup incomplete: TURSO_DATABASE_URL must be a libsql:// Turso URL on Vercel, not a local file.");
  }
  return url;
};

/** PUBLIC_BASE_URL if set, otherwise the Vercel production/deployment URL, otherwise localhost. */
const publicBaseUrl = (): string => {
  const explicit = process.env.PUBLIC_BASE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, "");
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (vercelHost) return `https://${vercelHost}`;
  return "http://localhost:5173";
};

/** Builds the bindings the Hono app expects from process.env. Called once per request; the DB client is cached. */
export const getEnv = async (): Promise<Env> => ({
  DB: await openDatabase(databaseUrl(), process.env.TURSO_AUTH_TOKEN?.trim() || undefined),
  PUBLIC_BASE_URL: publicBaseUrl(),
  IP_HASH_SALT: required("IP_HASH_SALT"),
});
