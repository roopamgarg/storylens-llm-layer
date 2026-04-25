import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadDotenv } from "dotenv";
import { buildApp } from "./app.js";
import { loadApiEnv } from "./config.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
loadDotenv({ path: resolve(currentDir, "../../../.env") });

const env = loadApiEnv();
const app = await buildApp();

await app.listen({
  host: "0.0.0.0",
  port: env.API_PORT
});
