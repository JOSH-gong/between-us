import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createDatabaseClient } from "./db-client.mjs";

const migrationUrl = new URL("../migrations/001_initial.sql", import.meta.url);
const sql = await readFile(fileURLToPath(migrationUrl), "utf8");
const client = createDatabaseClient();

try {
  await client.executeMultiple(sql);
  console.log("数据库迁移完成：现有表和索引已创建（schema version 1）。");
} finally {
  client.close();
}
