import { readFile } from "node:fs/promises";

const collectionPath = process.argv[2];
if (!collectionPath) {
  throw new Error("Usage: node check-postman-routes.mjs <collection-path>");
}

const expected = new Set([
  "POST /v1/events/extract",
  "GET /healthz",
  "GET /readyz"
]);

const raw = await readFile(collectionPath, "utf8");
const collection = JSON.parse(raw);

const found = new Set();
for (const item of collection.item ?? []) {
  const method = item?.request?.method;
  const path = item?.request?.url?.path;
  if (!method || !Array.isArray(path)) {
    continue;
  }
  found.add(`${method.toUpperCase()} /${path.join("/")}`);
}

const missing = [...expected].filter((entry) => !found.has(entry));
if (missing.length > 0) {
  throw new Error(`Postman collection missing routes: ${missing.join(", ")}`);
}

console.log("Postman route drift check passed.");
