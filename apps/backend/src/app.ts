import Fastify, { type FastifyInstance } from "fastify";
import { healthRoutes } from "./routes/health.js";
import { rateRoutes } from "./routes/rates.js";
import { feedRoutes } from "./routes/feed.js";

export function buildApp(): FastifyInstance {
  const app = Fastify({ logger: true });
  app.register(healthRoutes);
  app.register(rateRoutes);
  app.register(feedRoutes);
  return app;
}
