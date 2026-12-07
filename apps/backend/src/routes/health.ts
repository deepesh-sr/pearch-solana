import type { FastifyInstance } from "fastify";
import { config } from "../config/env.js";
import { db } from "../lib/db.js";

const startedAt = Date.now();

export async function healthRoutes(app: FastifyInstance): Promise<void> {
  app.get("/health", async () => ({
    status: "ok",
    service: "pearch-backend",
    version: "0.1.0",
    uptimeSec: Math.round((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
    // Presence booleans only — never expose key values.
    configured: {
      coingeckoKey: config.coingeckoApiKey.length > 0,
      solanaRpcUrl: config.solanaRpcUrl.length > 0,
      jupiterKey: config.jupiterApiKey.length > 0,
      firebase: config.firebaseServiceAccountJson.length > 0,
      llmKey: config.llmApiKey.length > 0,
    },
    storage: { sqlite: db.open },
  }));
}
