import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.string().default("development"),
  API_PORT: z.coerce.number().positive().default(3000),
  API_KEY: z.string().optional(),
  MAX_STORY_CHARS: z.coerce.number().positive().default(50000),
  LOG_LEVEL: z.string().default("info"),
  RATE_LIMIT_MAX: z.coerce.number().positive().default(60),
  RATE_LIMIT_WINDOW: z.string().default("1 minute")
});

export type ApiEnv = z.infer<typeof envSchema>;

export function loadApiEnv(): ApiEnv {
  return envSchema.parse(process.env);
}
