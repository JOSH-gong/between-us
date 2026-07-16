import { createDatabaseClient } from "./db-client.mjs";

const expectedTables = ["entries", "metadata", "response_drafts", "sessions", "shared_records", "user_settings", "users"];
const client = createDatabaseClient();

try {
  const result = await client.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name");
  const tables = result.rows.map((row) => String(row.name));
  const missing = expectedTables.filter((table) => !tables.includes(table));
  if (missing.length) throw new Error(`连接成功，但缺少数据表：${missing.join(", ")}。请先执行 npm run db:migrate。`);

  const accounts = await client.execute("SELECT id FROM users WHERE id IN ('me', 'partner') ORDER BY id");
  console.log(`Turso 连接成功；${expectedTables.length} 张业务表均可访问；固定账户 ${accounts.rows.length}/2 个。`);
} finally {
  client.close();
}
