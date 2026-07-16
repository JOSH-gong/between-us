import { createHmac, timingSafeEqual } from "node:crypto";

function sessionSecret() {
  const configured = process.env.SESSION_SECRET?.trim();
  if (process.env.NODE_ENV === "production" && (!configured || configured.startsWith("replace-"))) {
    throw new Error("生产环境必须配置安全的 SESSION_SECRET。");
  }
  return configured || "between-us-development-session-secret-change-in-production";
}

const signature = (token: string) => createHmac("sha256", sessionSecret()).update(token).digest("base64url");

export function signSessionToken(token: string) {
  return `${token}.${signature(token)}`;
}

export function readSignedSessionToken(value: string | undefined) {
  if (!value) return null;
  const separator = value.lastIndexOf(".");
  if (separator < 1) return null;
  const token = value.slice(0, separator);
  const provided = value.slice(separator + 1);
  const expected = signature(token);
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  if (providedBuffer.length !== expectedBuffer.length || !timingSafeEqual(providedBuffer, expectedBuffer)) return null;
  return token;
}
