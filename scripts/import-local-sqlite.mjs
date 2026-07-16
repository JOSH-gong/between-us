import { existsSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createDatabaseClient } from "./db-client.mjs";

const sourcePath = path.resolve(process.argv[2] || path.join("data", "between-us.sqlite"));
if (!existsSync(sourcePath)) throw new Error(`找不到本地 SQLite 文件：${sourcePath}`);

const tableSpecs = [
  { table: "users", columns: ["id", "display_name", "password_hash", "created_at", "updated_at"], conflict: ["id"] },
  { table: "sessions", columns: ["token_hash", "user_id", "expires_at", "created_at"], conflict: ["token_hash"] },
  { table: "entries", columns: ["id", "author_id", "status", "room_shared", "data_json", "created_at", "updated_at"], conflict: ["id"] },
  { table: "shared_records", columns: ["id", "created_by", "data_json", "created_at"], conflict: ["id"] },
  { table: "response_drafts", columns: ["user_id", "entry_id", "content", "updated_at"], conflict: ["user_id", "entry_id"] },
  { table: "user_settings", columns: ["user_id", "settings_json", "updated_at"], conflict: ["user_id"] },
  { table: "metadata", columns: ["key", "value"], conflict: ["key"] },
];

const source = new DatabaseSync(sourcePath, { readOnly: true });
const statements = [];
const counts = [];

try {
  for (const spec of tableSpecs) {
    const rows = source.prepare(`SELECT ${spec.columns.join(", ")} FROM ${spec.table}`).all();
    const mutableColumns = spec.columns.filter((column) => !spec.conflict.includes(column));
    const updateSql = mutableColumns.map((column) => `${column}=excluded.${column}`).join(", ");
    const sql = `INSERT INTO ${spec.table} (${spec.columns.join(", ")}) VALUES (${spec.columns.map(() => "?").join(", ")}) ON CONFLICT(${spec.conflict.join(", ")}) DO UPDATE SET ${updateSql}`;
    for (const row of rows) statements.push({ sql, args: spec.columns.map((column) => row[column]) });
    counts.push(`${spec.table}=${rows.length}`);
  }
} finally {
  source.close();
}

const client = createDatabaseClient();
try {
  if (statements.length) await client.batch(statements, "write");
  console.log(`本地 SQLite 数据已导入 Turso：${counts.join(", ")}。`);
} finally {
  client.close();
}
