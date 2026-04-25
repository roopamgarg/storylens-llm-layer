import { buildApp } from "./app.js";
import { loadApiEnv } from "./config.js";

const env = loadApiEnv();
const app = await buildApp();

await app.listen({
  host: "0.0.0.0",
  port: env.API_PORT
});
