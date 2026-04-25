import { GoogleGenAI } from "@google/genai";
import type { LlmProvider, LlmProviderConfig, LlmProviderResult } from "../types.js";

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      setTimeout(() => reject(new Error(`LLM timeout after ${timeoutMs}ms`)), timeoutMs);
    })
  ]);
}

export class GeminiProvider implements LlmProvider {
  private readonly client: GoogleGenAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenAI({ apiKey });
  }

  async generateJson(prompt: string, config: LlmProviderConfig): Promise<LlmProviderResult> {
    const result = await withTimeout(
      this.client.models.generateContent({
        model: config.model,
        contents: prompt
      }),
      config.timeoutMs
    );

    const text = result.text ?? "";
    const usage = result.usageMetadata
      ? {
          promptTokens: result.usageMetadata.promptTokenCount ?? 0,
          completionTokens: result.usageMetadata.candidatesTokenCount ?? 0,
          totalTokens: result.usageMetadata.totalTokenCount ?? 0
        }
      : undefined;

    return {
      text,
      model: config.model,
      ...(usage ? { usage } : {})
    };
  }
}
