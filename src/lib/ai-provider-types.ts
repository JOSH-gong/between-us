import type { AIAnalysis, AIChatTurn, AIConsensusDraft, ChatMessage, CommunicationEntry, ConversationReview, Response, User } from "./types";

export interface AIProvider {
  analyzeEntry(entry: CommunicationEntry): Promise<AIAnalysis>;
  reviewConversation(entry: CommunicationEntry, responses: Response[]): Promise<ConversationReview>;
  respondInRoom(entry: CommunicationEntry, messages: ChatMessage[], speaker: User): Promise<AIChatTurn>;
  summarizeConsensus(entry: CommunicationEntry, messages: ChatMessage[]): Promise<AIConsensusDraft>;
}
