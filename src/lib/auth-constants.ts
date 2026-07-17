export const SESSION_COOKIE = "between_us_session";
export const SESSION_SECONDS = 60 * 60 * 24 * 30;

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_SECONDS,
  priority: "high" as const,
};
