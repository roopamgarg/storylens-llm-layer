import type { ExtractorConfig, ProviderName } from "./types.js";

const DEFAULT_PROVIDER: ProviderName = "gemini";

function parseNumberEnv(name: string, defaultValue: number): number {
  const raw = process.env[name];
  if (!raw) {
    return defaultValue;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error(`Invalid numeric value for ${name}`);
  }
  return parsed;
}

export function loadExtractorConfig(): ExtractorConfig {
  const provider = (process.env.LLM_PROVIDER ?? DEFAULT_PROVIDER) as ProviderName;
  if (provider !== "gemini" && provider !== "custom") {
    throw new Error("LLM_PROVIDER must be gemini or custom");
  }

  return {
    provider,
    model: process.env.LLM_MODEL ?? "gemini-2.5-flash",
    timeoutMs: parseNumberEnv("LLM_TIMEOUT_MS", 30000),
    maxRetries: parseNumberEnv("LLM_MAX_RETRIES", 2),
    strictSourceMatch: (process.env.STRICT_SOURCE_MATCH ?? "true") === "true"
  };
}
