import type { FastifyInstance } from "fastify";
import type { FeedResponse } from "@pearch/shared";
import { CG_ATTRIBUTION } from "../fetchers/coingecko.js";
import { getActiveCards, getCardById } from "../lib/db.js";
import { evaluateTriggers } from "../triggers/engine.js";
import { buildCards, RULES } from "../triggers/rules.js";
import { getRatesAggregate } from "../services/rates.js";

export async function feedRoutes(app: FastifyInstance): Promise<void> {
  app.get("/feed", async (req): Promise<FeedResponse> => {
    const q = req.query as { wallet?: string };
    const cards = getActiveCards(q.wallet);
    return { count: cards.length, cards, attribution: CG_ATTRIBUTION };
  });

  app.get("/cards/:id", async (req, reply) => {
    const { id } = req.params as { id: string };
    const card = getCardById(id);
    if (!card) return reply.code(404).send({ error: "card not found" });
    return card;
  });

  // Dry run: what WOULD fire right now (no DB writes). Shows near-misses for tuning.
  app.get("/triggers/preview", async () => {
    const res = await getRatesAggregate();
    const candidates = buildCards(res.rates);
    return {
      ratesCount: res.rates.length,
      thresholds: RULES,
      candidates: candidates.map((c) => ({
        kind: c.kind,
        rule: c.ruleKey,
        title: c.title,
        netGainAfterFeesBps: c.netGainAfterFeesBps,
      })),
      errors: res.errors,
    };
  });

  // Manual evaluation (demo + testing). Cron also runs every 5 min.
  app.post("/triggers/evaluate", async () => evaluateTriggers());
}
