import "server-only";

export function safeErrorType(error: unknown) {
  return error instanceof Error ? error.name || "Error" : typeof error;
}

export function diagnosticInfo(event: string, details: Record<string, boolean | string> = {}) {
  console.info(`[diagnostic] ${event}`, details);
}

export function diagnosticError(event: string, error: unknown, details: Record<string, boolean | string> = {}) {
  console.error(`[diagnostic] ${event}`, { ...details, errorType: safeErrorType(error) });
}
