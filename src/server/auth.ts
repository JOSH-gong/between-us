import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { execute, queryAll, queryOne } from "./db";
import type { User } from "@/lib/types";
import { SESSION_COOKIE } from "@/lib/auth-constants";
import { hashPassword, verifyPassword } from "./password";
import { readSignedSessionToken, signSessionToken } from "./session-token";

const SESSION_SECONDS = 60 * 60 * 24 * 30;

type UserRow = { id: User["id"]; display_name: string; password_hash: string };
type SessionRow = { user_id: User["id"]; expires_at: string; display_name: string };

const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function listPublicUsers(): Promise<User[]> {
  const rows = await queryAll<Omit<UserRow, "password_hash">>("SELECT id, display_name FROM users ORDER BY CASE id WHEN 'me' THEN 0 ELSE 1 END");
  return rows.map((row) => ({ id: row.id, name: row.display_name }));
}

export async function loginUser(userId: User["id"], password: string) {
  const row = await queryOne<UserRow>("SELECT id, display_name, password_hash FROM users WHERE id = ?", [userId]);
  if (!row || !(await verifyPassword(password, row.password_hash))) return null;
  await execute("DELETE FROM sessions WHERE expires_at <= ?", [new Date().toISOString()]);
  const token = randomBytes(32).toString("base64url");
  const createdAt = new Date();
  const expiresAt = new Date(createdAt.getTime() + SESSION_SECONDS * 1000);
  await execute("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)", [tokenHash(token), row.id, expiresAt.toISOString(), createdAt.toISOString()]);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, signSessionToken(token), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_SECONDS, priority: "high" });
  return { id: row.id, name: row.display_name } satisfies User;
}

export async function getSessionUser(): Promise<User | null> {
  const token = readSignedSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!token) return null;
  const row = await queryOne<SessionRow>(`SELECT sessions.user_id, sessions.expires_at, users.display_name FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ?`, [tokenHash(token)]);
  if (!row || row.expires_at <= new Date().toISOString()) return null;
  return { id: row.user_id, name: row.display_name };
}

export async function requireSessionUser() {
  const user = await getSessionUser();
  if (!user) throw new AuthError();
  return user;
}

export async function logoutUser() {
  const cookieStore = await cookies();
  const token = readSignedSessionToken(cookieStore.get(SESSION_COOKIE)?.value);
  if (token) await execute("DELETE FROM sessions WHERE token_hash = ?", [tokenHash(token)]);
  cookieStore.delete(SESSION_COOKIE);
}

export async function updateCurrentUser(userId: User["id"], input: { displayName?: string; currentPassword?: string; newPassword?: string }) {
  const row = await queryOne<UserRow>("SELECT id, display_name, password_hash FROM users WHERE id = ?", [userId]);
  if (!row) throw new AuthError();
  const displayName = input.displayName?.trim();
  if (displayName && (displayName.length < 1 || displayName.length > 30)) throw new ValidationError("显示名称应为 1—30 个字符。 ");
  let passwordHash = row.password_hash;
  if (input.newPassword !== undefined) {
    if (input.newPassword.length === 0) throw new ValidationError("新密码不能为空。 ");
    if (!input.currentPassword || !(await verifyPassword(input.currentPassword, row.password_hash))) throw new ValidationError("当前密码不正确。 ");
    passwordHash = await hashPassword(input.newPassword);
  }
  await execute("UPDATE users SET display_name = ?, password_hash = ?, updated_at = ? WHERE id = ?", [displayName || row.display_name, passwordHash, new Date().toISOString(), userId]);
  return { id: userId, name: displayName || row.display_name } satisfies User;
}

export class AuthError extends Error {}
export class ValidationError extends Error {}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) throw new AuthError();
}
