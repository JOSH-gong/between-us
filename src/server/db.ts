import "server-only";

import { createClient, type Client, type InArgs, type ResultSet, type Transaction } from "@libsql/client";

type DatabaseExecutor = Pick<Client, "execute"> | Pick<Transaction, "execute">;

const globalDatabase = globalThis as typeof globalThis & { betweenUsDb?: Client };

function databaseConfig() {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();

  if (!url) throw new Error("缺少服务端环境变量 TURSO_DATABASE_URL。");
  if (!url.startsWith("file:") && !authToken) throw new Error("缺少服务端环境变量 TURSO_AUTH_TOKEN。");

  return { url, authToken: authToken || undefined };
}

export function getDb(): Client {
  if (!globalDatabase.betweenUsDb || globalDatabase.betweenUsDb.closed) {
    globalDatabase.betweenUsDb = createClient(databaseConfig());
  }
  return globalDatabase.betweenUsDb;
}

export async function execute(sql: string, args: InArgs = [], executor: DatabaseExecutor = getDb()): Promise<ResultSet> {
  return executor.execute({ sql, args });
}

export async function queryOne<T>(sql: string, args: InArgs = [], executor: DatabaseExecutor = getDb()): Promise<T | undefined> {
  const result = await execute(sql, args, executor);
  return result.rows[0] as T | undefined;
}

export async function queryAll<T>(sql: string, args: InArgs = [], executor: DatabaseExecutor = getDb()): Promise<T[]> {
  const result = await execute(sql, args, executor);
  return result.rows as unknown as T[];
}

export type { DatabaseExecutor };
