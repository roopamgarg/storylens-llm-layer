import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { EventExtractor } from "./extractor.js";
import type { ExtractorConfig, LlmProvider } from "./types.js";
import { ExtractionError } from "./errors.js";

const baseConfig: ExtractorConfig = {
  provider: "custom",
  model: "stub-model",
  timeoutMs: 1000,
  maxRetries: 1,
  strictSourceMatch: true
};

function makeProvider(texts: string[]): LlmProvider {
  let index = 0;
  return {
    async generateJson() {
      const text = texts[Math.min(index, texts.length - 1)] ?? "{}";
      index += 1;
      return { text, model: "stub-model" };
    }
  };
}

test("extracts and generates event ids", async () => {
  const provider = makeProvider([
    JSON.stringify({
      events: [
        {
          action: "MOVE",
          actors: ["Aria"],
          sourceText: "Aria moved to the forest.",
          confidence: 0.9,
          location: "forest"
        }
      ]
    })
  ]);
  const extractor = new EventExtractor(provider, baseConfig);
  const result = await extractor.extractEvents("Aria moved to the forest.", {
    requestId: randomUUID()
  });
  assert.equal(result.events.length, 1);
  assert.match(
    result.events[0]?.eventId ?? "",
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  );
});

test("retries when the first output is invalid json", async () => {
  const provider = makeProvider([
    "not json",
    JSON.stringify({
      events: [
        {
          action: "SPEAK",
          actors: ["Ronan"],
          sourceText: "Ronan said hello.",
          confidence: 0.8
        }
      ]
    })
  ]);
  const extractor = new EventExtractor(provider, baseConfig);
  const result = await extractor.extractEvents("Ronan said hello.", {
    requestId: randomUUID()
  });
  assert.equal(result.events[0]?.action, "SPEAK");
});

test("fails when source text is not in story under strict mode", async () => {
  const provider = makeProvider([
    JSON.stringify({
      events: [
        {
          action: "DISCOVER",
          actors: ["Mia"],
          sourceText: "Mia discovered a secret door.",
          confidence: 0.7
        }
      ]
    })
  ]);
  const extractor = new EventExtractor(provider, baseConfig);
  await assert.rejects(
    extractor.extractEvents("Mia discovered a hidden map.", {
      requestId: randomUUID()
    }),
    ExtractionError
  );
});
