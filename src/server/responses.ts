import { AuthError, ValidationError } from "./auth";
import { AIProviderError } from "./ai/errors";

export function apiError(error: unknown) {
  if (error instanceof AuthError) return Response.json({ error: "未登录或会话已失效。" }, { status: 401 });
  if (error instanceof ValidationError) return Response.json({ error: error.message }, { status: 400 });
  if (error instanceof AIProviderError) return Response.json({ error: error.message }, { status: 502 });
  return Response.json({ error: "请求处理失败。" }, { status: 500 });
}
