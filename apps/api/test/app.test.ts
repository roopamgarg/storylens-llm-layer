import { randomUUID } from "node:crypto";
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "../src/app.js";

function buildStubExtractor() {
  return {
    async extractEvents(_story: string, options: { requestId: string }) {
      return {
        events: [
          {
            eventId: randomUUID(),
            action: "MOVE" as const,
            actors: ["Aria"],
            sourceText: "Aria moved to town.",
            confidence: 0.9,
            location: "town"
          }
        ],
        model: "stub-model",
        warnings: [],
        requestId: options.requestId
      };
    }
  };
}

const testEnv = {
  API_KEY: "secret",
  MAX_STORY_CHARS: "1000",
  RATE_LIMIT_MAX: "100",
  RATE_LIMIT_WINDOW: "1 minute",
  LOG_LEVEL: "silent"
};

afterEach(() => {
  for (const key of Object.keys(testEnv)) {
    delete process.env[key];
  }
});

test("returns extracted events", async () => {
  Object.assign(process.env, testEnv);
  const app = await buildApp({ extractor: buildStubExtractor() });
  const response = await app.inject({
    method: "POST",
    url: "/v1/events/extract",
    headers: {
      "x-api-key": "secret"
    },
    payload: {
      story: "Aria moved to town."
    }
  });

  assert.equal(response.statusCode, 200);
  const payload = response.json();
  assert.equal(Array.isArray(payload.events), true);
  assert.equal(payload.events.length, 1);
  assert.equal(typeof payload.requestId, "string");
  await app.close();
});

test("rejects missing API key", async () => {
  Object.assign(process.env, testEnv);
  const app = await buildApp({ extractor: buildStubExtractor() });
  const response = await app.inject({
    method: "POST",
    url: "/v1/events/extract",
    payload: { story: "Aria moved to town." }
  });
  assert.equal(response.statusCode, 401);
  await app.close();
});

test("rejects oversized story", async () => {
  Object.assign(process.env, {
    ...testEnv,
    MAX_STORY_CHARS: "10"
  });
  const app = await buildApp({ extractor: buildStubExtractor() });
  const response = await app.inject({
    method: "POST",
    url: "/v1/events/extract",
    headers: {
      "x-api-key": "secret"
    },
    payload: { story: "This story is definitely too long." }
  });
  assert.equal(response.statusCode, 413);
  await app.close();
});
