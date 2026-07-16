import "server-only";

import type { AIProvider } from "@/lib/ai-provider-types";
import { DeepSeekAIProvider } from "./deepseek-provider";

let cached: AIProvider | undefined;

export function getAIProvider(): AIProvider {
  cached ??= new DeepSeekAIProvider();
  return cached;
}

export { AIProviderError } from "./errors";
