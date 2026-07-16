export type EntryStatus =
  | "draft"
  | "analyzed"
  | "shared"
  | "awaiting_response"
  | "responded"
  | "in_discussion"
  | "closed"
  | "archived";

export interface User {
  id: "me" | "partner";
  name: string;
}

export interface AuthSession {
  userId: User["id"];
  signedInAt: string;
}

export interface AIAnalysis {
  neutralUnderstanding: string;
  coreConcern: string;
  confirmedInformation: string[];
  uncertainAssumptions: string[];
  refinedExpression: string;
  generatedAt: string;
}

export interface SharedContentSettings {
  refinedExpression: boolean;
  neutralUnderstanding: boolean;
  confirmedInformation: boolean;
  uncertainAssumptions: boolean;
  originalContent: boolean;
  supplement: boolean;
}

export interface Response {
  id: string;
  entryId: string;
  authorId: User["id"];
  content: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  entryId: string;
  senderId: User["id"] | "ai";
  content: string;
  createdAt: string;
}

export interface RoomInsight {
  coreConflict: string;
  currentJudgement: string;
  perspectives: { userId: User["id"]; summary: string }[];
  openQuestions: string[];
  updatedAt: string;
}

export interface AIChatTurn {
  message: ChatMessage;
  insight: RoomInsight;
}

export interface AIConsensusDraft {
  content: string;
  generatedAt: string;
}

export interface ConversationConsensus extends AIConsensusDraft {
  confirmedBy: User["id"][];
  sharedRecordId?: string;
}

export interface ConversationReview {
  aligned: string[];
  differences: string[];
  concerns: { userId: User["id"]; content: string }[];
  unresolved: string[];
  directions: string[];
  generatedAt: string;
}

export interface CommunicationEntry {
  id: string;
  title: string;
  rawContent: string;
  context?: string;
  feeling?: string;
  worry?: string;
  hope?: string;
  authorId: User["id"];
  createdAt: string;
  updatedAt: string;
  status: EntryStatus;
  analysis?: AIAnalysis;
  sharedSettings: SharedContentSettings;
  supplement?: string;
  viewedBy: User["id"][];
  responses: Response[];
  review?: ConversationReview;
  messages?: ChatMessage[];
  roomShared?: boolean;
  roomInsight?: RoomInsight;
  consensus?: ConversationConsensus;
}

export interface SharedRecord {
  id: string;
  content: string;
  sourceEntryId?: string;
  createdAt: string;
  createdBy: User["id"];
}

export interface AppSettings {
  users: User[];
  activeUserId: User["id"];
  defaultShareSettings: SharedContentSettings;
  keepClosedRecords: boolean;
}

export interface AppData {
  entries: CommunicationEntry[];
  sharedRecords: SharedRecord[];
  settings: AppSettings;
  responseDrafts: Record<string, string>;
}
