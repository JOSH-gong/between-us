import "server-only";

import { createHash } from "node:crypto";
import { compare, hash } from "bcryptjs";

const HASH_PREFIX = "v2:sha256:";
const BCRYPT_COST = 12;

function digestPassword(password: string) {
  return createHash("sha256").update(password, "utf8").digest("base64url");
}

export async function hashPassword(password: string) {
  return `${HASH_PREFIX}${await hash(digestPassword(password), BCRYPT_COST)}`;
}

export async function verifyPassword(password: string, storedHash: string) {
  if (storedHash.startsWith(HASH_PREFIX)) {
    return compare(digestPassword(password), storedHash.slice(HASH_PREFIX.length));
  }

  // 兼容迁移前直接使用 bcrypt 保存的密码。
  return compare(password, storedHash);
}
