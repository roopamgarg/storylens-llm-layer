import { randomUUID } from "node:crypto";
import {
  llmEventSchema,
  type LlmEvent,
  type Usage
} from "@narrative-checker/contracts";
import { z } from "zod";
import { ExtractionError } from "./errors.js";
import { parseJson, normalizeWhitespace } from "./json.js";
import { buildExtractionPrompt } from "./prompt.js";
import type { ExtractEventsOptions, ExtractedResult, ExtractorConfig, LlmProvider } from "./types.js";

const llmResponseSchema = z.object({
  events: z.array(llmEventSchema)
});

export class EventExtractor {
  constructor(
    private readonly provider: LlmProvider,
    private readonly config: ExtractorConfig
  ) {}

  async extractEvents(story: string, options: ExtractEventsOptions): Promise<ExtractedResult> {
    const prompt = buildExtractionPrompt(story);
    let attempt = 0;
    let usage: Usage | undefined;
    let model = this.config.model;
    let lastError: unknown;

    while (attempt <= this.config.maxRetries) {
      try {
        const output = await this.provider.generateJson(prompt, {
          model: this.config.model,
          timeoutMs: this.config.timeoutMs
        });
        usage = output.usage;
        model = output.model;
        const parsed = parseJson<unknown>(output.text);
        const validated = llmResponseSchema.parse(parsed);
        const warnings: string[] = [];

        const events = validated.events.map((event) => {
          if (!this.sourceTextMatches(story, event.sourceText)) {
            const warning = `sourceText did not match input story for action=${event.action}`;
            if (this.config.strictSourceMatch) {
              throw new ExtractionError(warning, "EXTRACTION_FAILED", { event });
            }
            warnings.push(warning);
          }
          return {
            ...event,
            eventId: randomUUID()
          };
        });

        return {
          events,
          model,
          ...(usage ? { usage } : {}),
          warnings,
          requestId: options.requestId
        };
      } catch (error) {
        lastError = error;
        attempt += 1;
      }
    }

    throw new ExtractionError("Failed to extract valid events from LLM output", "EXTRACTION_FAILED", {
      cause: lastError
    });
  }

  private sourceTextMatches(story: string, sourceText: string): boolean {
    const normalizedStory = normalizeWhitespace(story);
    const normalizedSource = normalizeWhitespace(sourceText);
    return normalizedStory.includes(normalizedSource);
  }
}

export function isLlmEvent(value: unknown): value is LlmEvent {
  return llmEventSchema.safeParse(value).success;
}
