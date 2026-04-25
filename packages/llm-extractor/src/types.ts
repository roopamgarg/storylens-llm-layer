import type { LlmEvent, Usage } from "@narrative-checker/contracts";

export type ProviderName = "gemini" | "custom";

export interface LlmProviderConfig {
  model: string;
  timeoutMs: number;
}

export interface LlmProviderResult {
  text: string;
  model: string;
  usage?: Usage;
}

export interface LlmProvider {
  generateJson(prompt: string, config: LlmProviderConfig): Promise<LlmProviderResult>;
}

export interface ExtractorConfig {
  provider: ProviderName;
  model: string;
  timeoutMs: number;
  maxRetries: number;
  strictSourceMatch: boolean;
}

export interface ExtractEventsOptions {
  requestId: string;
}

export interface ExtractedResult {
  events: Array<LlmEvent & { eventId: string }>;
  model: string;
  usage?: Usage;
  warnings: string[];
  requestId: string;
}
