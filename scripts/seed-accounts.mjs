import { createHash } from "node:crypto";
import { hash } from "bcryptjs";
import { createDatabaseClient } from "./db-client.mjs";

const placeholderPasswords = new Set([
  "replace-with-a-strong-password-for-me",
  "replace-with-a-strong-password-for-partner",
]);
const hashPrefix = "v2:sha256:";

async function hashPassword(password) {
  const digest = createHash("sha256").update(password, "utf8").digest("base64url");
  return `${hashPrefix}${await hash(digest, 12)}`;
}

function requiredPassword(name) {
  const value = process.env[name];
  if (!value || placeholderPasswords.has(value)) {
    throw new Error(`${name} 必须在 .env.local 中设置为非空且不是示例占位符的密码。`);
  }
  return value;
}

const accounts = [
  { id: "me", displayName: process.env.INITIAL_NAME_ME?.trim() || "林默", password: requiredPassword("INITIAL_PASSWORD_ME") },
  { id: "partner", displayName: process.env.INITIAL_NAME_PARTNER?.trim() || "程屿", password: requiredPassword("INITIAL_PASSWORD_PARTNER") },
];
const now = new Date().toISOString();
const statements = [];

for (const account of accounts) {
  statements.push({
    sql: "INSERT INTO users (id, display_name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING",
    args: [account.id, account.displayName, await hashPassword(account.password), now, now],
  });
}

const client = createDatabaseClient();
try {
  const results = await client.batch(statements, "write");
  const inserted = results.reduce((total, result) => total + result.rowsAffected, 0);
  console.log(`固定账户初始化完成：新增 ${inserted} 个，已存在 ${accounts.length - inserted} 个。现有密码未被覆盖。`);
} finally {
  client.close();
}
