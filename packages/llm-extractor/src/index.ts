import { EventExtractor } from "./extractor.js";
import { loadExtractorConfig } from "./config.js";
import { ExtractionError } from "./errors.js";
import { GeminiProvider } from "./providers/gemini-provider.js";
import type { LlmProvider } from "./types.js";

export * from "./types.js";
export { EventExtractor, ExtractionError };

export function buildDefaultProvider(): LlmProvider {
  const config = loadExtractorConfig();

  if (config.provider === "gemini") {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is required when LLM_PROVIDER=gemini");
    }
    return new GeminiProvider(apiKey);
  }

  throw new Error("Custom provider is not configured");
}

export function buildDefaultExtractor(): EventExtractor {
  const config = loadExtractorConfig();
  const provider = buildDefaultProvider();
  return new EventExtractor(provider, config);
}
