import test from "node:test";
import assert from "node:assert/strict";
import {
  extractEventsRequestSchema,
  llmEventSchema,
  actionTypeValues
} from "./index.js";

test("validates request shape", () => {
  const result = extractEventsRequestSchema.safeParse({ story: "A short story." });
  assert.equal(result.success, true);
});

test("rejects unknown action types", () => {
  const result = llmEventSchema.safeParse({
    action: "FLY",
    actors: ["Nia"],
    sourceText: "Nia flew away.",
    confidence: 0.9
  });
  assert.equal(result.success, false);
});

test("keeps expected action taxonomy", () => {
  assert.equal(actionTypeValues.includes("INTERACT"), true);
  assert.equal(actionTypeValues.includes("ITEM_CHANGE"), true);
});
