import { api } from "./api-client";
import type { AIProvider } from "./ai-provider-types";

/**
 * Browser-side adapter. The selected provider and all credentials stay on the
 * server; existing pages can keep depending on the AIProvider abstraction.
 */
class ServerAIProvider implements AIProvider {
  analyzeEntry(entry: Parameters<AIProvider["analyzeEntry"]>[0]) {
    return api.analyzeEntry(entry.id);
  }

  reviewConversation(entry: Parameters<AIProvider["reviewConversation"]>[0]) {
    return api.reviewConversation(entry.id);
  }

  respondInRoom(entry: Parameters<AIProvider["respondInRoom"]>[0]) {
    return api.respondInRoom(entry.id);
  }

  summarizeConsensus(entry: Parameters<AIProvider["summarizeConsensus"]>[0]) {
    return api.summarizeConsensus(entry.id);
  }
}

export const aiProvider: AIProvider = new ServerAIProvider();
