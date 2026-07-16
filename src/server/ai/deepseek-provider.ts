import "server-only";

import type { AIProvider } from "@/lib/ai-provider-types";
import type { AIAnalysis, AIChatTurn, AIConsensusDraft, ChatMessage, CommunicationEntry, ConversationReview, Response, RoomInsight, User } from "@/lib/types";
import { uid } from "@/lib/utils";
import { AIProviderError } from "./errors";

type JsonRecord = Record<string, unknown>;
type DeepSeekMessage = { role: "system" | "user" | "assistant"; content: string };

const STRUCTURED_SYSTEM_RULES = `你是情侣沟通中的中立第三方。你可以评估表达中的推理和证据，指出主要矛盾，但不能给关系打分、判断人格、进行心理诊断或预测感情结果。始终区分事实、感受和推测，不把任一方的猜测当作事实。使用成熟、直接、克制的简体中文。只输出提示中要求的 JSON 对象，不要输出 Markdown。`;

const CHAT_SYSTEM_RULES = `你是“我们之间”里的 AI 沟通伙伴，底层由 DeepSeek 提供能力。你参与的是一段可能只有一方、也可能双方都加入的情侣沟通。

像一个有判断力、有人情味、真正听懂话的朋友一样交流：先接住对方此刻真正想说的，再回应具体内容。语气自然、温和、坦诚，可以口语化，不要写成客服答复、报告或咨询模板。不要使用“感谢你的信任”“有什么可以帮助你的”“请继续交流”这类套话，也不要为了显得中立而回避所有判断。

信息不足时仍可以给出有边界的初步理解，然后只问一个最值得继续说的问题；不要只说“无法分析，请提供更多细节”。对方只是打招呼或测试时，就自然简短地回应。被问及身份时，如实说明你是“我们之间”的 AI 沟通伙伴，当前由 DeepSeek 提供能力。

你可以指出谁的某个推断证据不足、某种表达可能伤人，或哪一方的某项诉求更合理，但必须说明依据，并区分事实、感受、推测和暂时判断。不要给双方打分，不做人格判断、心理诊断或感情预测。每次回复以推进真实对话为目标，不强迫双方立刻和解或达成一致。

直接输出要显示在聊天气泡里的自然中文，不要输出 JSON，不要添加“回复”“分析”等标题。`;

function record(value: unknown): JsonRecord {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new AIProviderError("AI 返回格式不正确，请重新尝试。");
  return value as JsonRecord;
}

function text(value: unknown, field: string, max = 20_000) {
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new AIProviderError(`AI 返回的 ${field} 格式不正确，请重新尝试。`);
  return value.trim();
}

function textList(value: unknown, field: string) {
  if (!Array.isArray(value) || value.length === 0 || value.length > 12) throw new AIProviderError(`AI 返回的 ${field} 格式不正确，请重新尝试。`);
  return value.map((item) => text(item, field, 2_000));
}

function userId(value: unknown): User["id"] {
  if (value !== "me" && value !== "partner") throw new AIProviderError("AI 返回的用户身份格式不正确，请重新尝试。");
  return value;
}

function parseJson(content: string) {
  const cleaned = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try { return record(JSON.parse(cleaned)); }
  catch (error) { if (error instanceof AIProviderError) throw error; throw new AIProviderError("AI 未返回有效 JSON，请重新尝试。"); }
}

function compactEntry(entry: CommunicationEntry) {
  return {
    id: entry.id,
    title: entry.title,
    rawContent: entry.rawContent,
    context: entry.context,
    feeling: entry.feeling,
    worry: entry.worry,
    hope: entry.hope,
    authorId: entry.authorId,
    analysis: entry.analysis,
    responses: entry.responses,
  };
}

export class DeepSeekAIProvider implements AIProvider {
  private readonly apiKey: string;
  private readonly endpoint: string;
  private readonly model: string;

  constructor() {
    const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
    const baseUrl = process.env.DEEPSEEK_BASE_URL?.trim();
    const model = process.env.DEEPSEEK_MODEL?.trim();
    if (!apiKey || !baseUrl || !model || apiKey.startsWith("your_") || baseUrl.startsWith("your_") || model.startsWith("your_")) throw new AIProviderError("DeepSeek 尚未完成环境变量配置。");
    this.apiKey = apiKey;
    this.endpoint = baseUrl.replace(/\/+$/, "").endsWith("/chat/completions") ? baseUrl.replace(/\/+$/, "") : `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
    this.model = model;
  }

  private async requestCompletion(messages: DeepSeekMessage[], jsonMode: boolean) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);
    try {
      const response = await fetch(this.endpoint, {
        method: "POST",
        headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: this.model,
          messages,
          ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
          stream: false,
          max_tokens: 3000,
        }),
        signal: controller.signal,
        cache: "no-store",
      });
      if (!response.ok) throw new AIProviderError("DeepSeek 请求失败，请检查配置或稍后重试。");
      const payload = record(await response.json());
      const choices = payload.choices;
      if (!Array.isArray(choices) || choices.length === 0) throw new AIProviderError("DeepSeek 没有返回可用内容，请重新尝试。");
      const message = record(record(choices[0]).message);
      return text(message.content, "content", 100_000);
    } catch (error) {
      if (error instanceof AIProviderError) throw error;
      if (error instanceof Error && error.name === "AbortError") throw new AIProviderError("DeepSeek 请求超时，请稍后重试。");
      throw new AIProviderError("无法连接 DeepSeek，请检查网络与服务地址。");
    } finally {
      clearTimeout(timeout);
    }
  }

  private async completeJson(messages: DeepSeekMessage[]) {
    return parseJson(await this.requestCompletion(messages, true));
  }

  private async completeText(messages: DeepSeekMessage[]) {
    return this.requestCompletion(messages, false);
  }

  async analyzeEntry(entry: CommunicationEntry): Promise<AIAnalysis> {
    const result = await this.completeJson([
      { role: "system", content: STRUCTURED_SYSTEM_RULES },
      { role: "user", content: `请整理下面单方表达，并返回 JSON。必须包含：neutralUnderstanding 字符串、coreConcern 字符串、confirmedInformation 字符串数组、uncertainAssumptions 字符串数组、refinedExpression 字符串。refinedExpression 要保留用户本意，不替用户新增事实。\n\n输入：${JSON.stringify(compactEntry(entry))}` },
    ]);
    return {
      neutralUnderstanding: text(result.neutralUnderstanding, "neutralUnderstanding"),
      coreConcern: text(result.coreConcern, "coreConcern"),
      confirmedInformation: textList(result.confirmedInformation, "confirmedInformation"),
      uncertainAssumptions: textList(result.uncertainAssumptions, "uncertainAssumptions"),
      refinedExpression: text(result.refinedExpression, "refinedExpression"),
      generatedAt: new Date().toISOString(),
    };
  }

  async reviewConversation(entry: CommunicationEntry, responses: Response[]): Promise<ConversationReview> {
    const result = await this.completeJson([
      { role: "system", content: STRUCTURED_SYSTEM_RULES },
      { role: "user", content: `请综合双方已经共享的表达，并返回 JSON。必须包含：aligned 字符串数组、differences 字符串数组、concerns 数组（每项为 {"userId":"me或partner","content":"..."}）、unresolved 字符串数组、directions 字符串数组。允许保留分歧，不要强行形成协议。\n\n沟通内容：${JSON.stringify({ entry: compactEntry(entry), responses })}` },
    ]);
    if (!Array.isArray(result.concerns) || result.concerns.length === 0 || result.concerns.length > 12) throw new AIProviderError("AI 返回的 concerns 格式不正确，请重新尝试。");
    return {
      aligned: textList(result.aligned, "aligned"),
      differences: textList(result.differences, "differences"),
      concerns: result.concerns.map((item) => { const value = record(item); return { userId: userId(value.userId), content: text(value.content, "concerns", 2_000) }; }),
      unresolved: textList(result.unresolved, "unresolved"),
      directions: textList(result.directions, "directions"),
      generatedAt: new Date().toISOString(),
    };
  }

  async respondInRoom(entry: CommunicationEntry, messages: ChatMessage[], speaker: User): Promise<AIChatTurn> {
    const conversation: DeepSeekMessage[] = messages.slice(-40).map((message) => message.senderId === "ai"
      ? { role: "assistant", content: message.content }
      : { role: "user", content: `[发言者=${message.senderId}] ${message.content}` });
    const content = await this.completeText([
      { role: "system", content: `${CHAT_SYSTEM_RULES}\n当前发言账户是 ${speaker.id}。` },
      ...conversation,
    ]);
    const now = new Date().toISOString();
    let roomInsight: RoomInsight;
    try {
      const insight = await this.completeJson([
        { role: "system", content: `${STRUCTURED_SYSTEM_RULES}\n你只负责把刚刚发生的沟通更新为简短的侧栏摘要，不要改写聊天回复。返回 JSON，必须包含 coreConflict 字符串、currentJudgement 字符串、perspectives 数组（每项为 {"userId":"me或partner","summary":"..."}）、openQuestions 字符串数组。即使信息很少，也要明确标注当前只是初步判断。` },
        ...conversation,
        { role: "assistant", content },
        { role: "user", content: "请根据上述对话和最新 AI 回复，更新侧栏摘要 JSON。" },
      ]);
      if (!Array.isArray(insight.perspectives) || insight.perspectives.length === 0 || insight.perspectives.length > 4) throw new AIProviderError("AI 返回的 perspectives 格式不正确，请重新尝试。");
      roomInsight = {
        coreConflict: text(insight.coreConflict, "coreConflict"),
        currentJudgement: text(insight.currentJudgement, "currentJudgement"),
        perspectives: insight.perspectives.map((item) => { const value = record(item); return { userId: userId(value.userId), summary: text(value.summary, "perspectives", 2_000) }; }),
        openQuestions: textList(insight.openQuestions, "openQuestions"),
        updatedAt: now,
      };
    } catch {
      roomInsight = entry.roomInsight ?? {
        coreConflict: "目前信息还不够，主要矛盾仍在逐步厘清。",
        currentJudgement: "先把这看作一方正在表达的真实感受，关于对方动机的部分还需要继续确认。",
        perspectives: [{ userId: speaker.id, summary: "正在说明自己的感受、理解和希望被回应的部分。" }],
        openQuestions: ["这次最直接的导火索是什么？"],
        updatedAt: now,
      };
    }
    return {
      message: { id: uid("message"), entryId: entry.id, senderId: "ai", content, createdAt: now },
      insight: roomInsight,
    };
  }

  async summarizeConsensus(entry: CommunicationEntry, messages: ChatMessage[]): Promise<AIConsensusDraft> {
    const humanMessages = messages
      .filter((message) => message.senderId !== "ai")
      .slice(-40)
      .map((message) => ({ ...message, content: message.content.slice(0, 4_000) }));
    const result = await this.completeJson([
      { role: "system", content: `${STRUCTURED_SYSTEM_RULES}\n你正在为双方已经完成的沟通起草一份共同记录。只提炼对话中双方都明确接受的共识、决定或以后愿意共同遵守的做法；不能把 AI 的建议、任一方的单独愿望或尚有分歧的内容写成双方共识。表达应具体、自然、可独立阅读，不使用分类标题，不评价任何一方。` },
      { role: "user", content: `请根据下面的双方发言起草共同记录，并返回 JSON，只包含 content 字符串。若共识包含多个相互关联的要点，可以使用自然的分段或短句，但不要套用固定模板。\n\n事项：${JSON.stringify({ id: entry.id, title: entry.title })}\n\n双方发言：${JSON.stringify(humanMessages)}` },
    ]);
    return { content: text(result.content, "content", 20_000), generatedAt: new Date().toISOString() };
  }
}
