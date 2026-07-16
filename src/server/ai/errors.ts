import "server-only";

export class AIProviderError extends Error {
  constructor(message = "AI 服务暂时不可用，请稍后重试。") {
    super(message);
    this.name = "AIProviderError";
  }
}
