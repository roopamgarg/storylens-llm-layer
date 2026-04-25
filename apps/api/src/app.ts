import { randomUUID } from "node:crypto";
import fastify, { type FastifyInstance } from "fastify";
import rateLimit from "@fastify/rate-limit";
import {
  extractEventsRequestSchema,
  extractEventsResponseSchema,
  type ErrorCode
} from "@narrative-checker/contracts";
import {
  ExtractionError,
  buildDefaultExtractor
} from "@narrative-checker/llm-extractor";
import type { ExtractedResult } from "@narrative-checker/llm-extractor";
import { ZodError } from "zod";
import { loadApiEnv } from "./config.js";
import { ApiError } from "./errors.js";

export interface BuildAppOptions {
  extractor?: {
    extractEvents(story: string, options: { requestId: string }): Promise<ExtractedResult>;
  };
}

function mapStatus(code: ErrorCode): number {
  switch (code) {
    case "INVALID_REQUEST":
      return 400;
    case "RATE_LIMITED":
      return 429;
    case "PROVIDER_ERROR":
      return 502;
    case "EXTRACTION_FAILED":
      return 422;
    default:
      return 500;
  }
}

export async function buildApp(options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const env = loadApiEnv();
  const app = fastify({
    logger: {
      level: env.LOG_LEVEL
    },
    bodyLimit: 512 * 1024
  });

  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW,
    errorResponseBuilder: (request) => ({
      error: {
        code: "RATE_LIMITED",
        message: "Rate limit exceeded"
      },
      requestId: request.id
    })
  });

  app.decorateRequest("requestUuid", "");

  app.addHook("onRequest", async (request) => {
    (request as typeof request & { requestUuid: string }).requestUuid = randomUUID();
  });

  app.addHook("onRequest", async (request) => {
    if (!env.API_KEY) {
      return;
    }
    const apiKey = request.headers["x-api-key"];
    if (apiKey !== env.API_KEY) {
      throw new ApiError("Unauthorized API key", "INVALID_REQUEST", 401);
    }
  });

  const extractor = options.extractor ?? buildDefaultExtractor();

  app.get("/healthz", async () => ({ status: "ok" }));

  app.get("/readyz", async () => ({ status: "ready" }));

  app.post("/v1/events/extract", async (request, reply) => {
    const requestId = (request as typeof request & { requestUuid: string }).requestUuid;
    const parsed = extractEventsRequestSchema.safeParse(request.body);
    if (!parsed.success) {
      throw new ApiError("Invalid request body", "INVALID_REQUEST", 400, parsed.error.flatten());
    }

    if (parsed.data.story.length > env.MAX_STORY_CHARS) {
      throw new ApiError(
        `Story exceeds MAX_STORY_CHARS=${env.MAX_STORY_CHARS}`,
        "INVALID_REQUEST",
        413
      );
    }

    const result = await extractor.extractEvents(parsed.data.story, {
      requestId
    });

    const response = extractEventsResponseSchema.parse({
      events: result.events,
      model: result.model,
      ...(result.usage ? { usage: result.usage } : {}),
      warnings: result.warnings.length > 0 ? result.warnings : undefined,
      requestId
    });

    return reply.code(200).send(response);
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof ApiError) {
      return reply.code(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          details: error.details
        },
        requestId: (request as typeof request & { requestUuid: string }).requestUuid
      });
    }

    if (error instanceof ExtractionError) {
      return reply.code(mapStatus(error.code)).send({
        error: {
          code: error.code,
          message: error.message,
          details: error.details
        },
        requestId: (request as typeof request & { requestUuid: string }).requestUuid
      });
    }

    if (error instanceof ZodError) {
      return reply.code(400).send({
        error: {
          code: "INVALID_REQUEST",
          message: "Invalid payload",
          details: error.flatten()
        },
        requestId: (request as typeof request & { requestUuid: string }).requestUuid
      });
    }

    request.log.error({ err: error }, "Unhandled error");
    return reply.code(500).send({
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error"
      },
      requestId: (request as typeof request & { requestUuid: string }).requestUuid
    });
  });

  return app;
}
