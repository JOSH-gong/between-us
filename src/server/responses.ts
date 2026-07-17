import { AuthError, ForbiddenError, SessionCreationError, ValidationError } from "./auth";
import { AIProviderError } from "./ai/errors";

export function apiError(error: unknown, internalCode = "INTERNAL_ERROR") {
  if (error instanceof AuthError) return Response.json({ error: "未登录或会话已失效。", code: "UNAUTHORIZED" }, { status: 401 });
  if (error instanceof ForbiddenError) return Response.json({ error: error.message || "权限不足。", code: "FORBIDDEN" }, { status: 403 });
  if (error instanceof SessionCreationError) return Response.json({ error: "Session 创建失败。", code: "SESSION_CREATION_FAILED" }, { status: 500 });
  if (error instanceof ValidationError) return Response.json({ error: error.message, code: "VALIDATION_ERROR" }, { status: 400 });
  if (error instanceof AIProviderError) return Response.json({ error: error.message, code: "AI_PROVIDER_ERROR" }, { status: 502 });
  return Response.json({ error: "请求处理失败。", code: internalCode }, { status: 500 });
}
