import nextEnv from "@next/env";
import { createClient } from "@libsql/client";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

export function createDatabaseClient() {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (!url) throw new Error("缺少 TURSO_DATABASE_URL，请在 .env.local 中配置。");
  if (!url.startsWith("file:") && !authToken) throw new Error("缺少 TURSO_AUTH_TOKEN，请在 .env.local 中配置。");

  return createClient({ url, authToken: authToken || undefined });
}
