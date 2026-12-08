import type { FastifyInstance } from "fastify";
import type { FeedResponse } from "@pearch/shared";
import { CG_ATTRIBUTION, fetchInsights, fetchLongTail, fetchMarketSnapshot, fetchRiskForAsset, fetchWalletPortfolio, type LongTailLane } from "../fetchers/coingecko.js";
import { fetchSkrStaking } from "../fetchers/skr.js";
import { getActiveCards, getCardById } from "../lib/db.js";
import { evaluateTriggers } from "../triggers/engine.js";
import { buildCards, RULES } from "../triggers/rules.js";
import { getRatesAggregate } from "../services/rates.js";

export async function feedRoutes(app: FastifyInstance): Promise<void> {
  app.get("/feed", async (req): Promise<FeedResponse> => {
    const q = req.query as { wallet?: string };
    const [market, insights, skr] = await Promise.all([
      fetchMarketSnapshot().catch(() => undefined),
      fetchInsights("solana", 3).catch(() => []),
      fetchSkrStaking().catch(() => undefined),
    ]);
    const cards = getActiveCards(q.wallet);
    return { count: cards.length, cards, attribution: CG_ATTRIBUTION, market, insights, skr };
  });

  app.get("/market", async () => {
    const [market, risk30d] = await Promise.all([
      fetchMarketSnapshot(),
      fetchRiskForAsset("SOL").catch(() => null),
    ]);
    return { market: { ...market, risk30d }, attribution: CG_ATTRIBUTION };
  });

  app.get("/longtail", async (req) => {
    const q = req.query as { lane?: string; per_page?: string };
    const lane: LongTailLane = q.lane === "tbill" || q.lane === "credit" ? q.lane : "rwa";
    const perPage = Math.min(Math.max(Number(q.per_page ?? 6), 3), 12);
    const coins = await fetchLongTail(lane, perPage);
    return { lane, count: coins.length, coins, updatedAt: new Date().toISOString(), attribution: CG_ATTRIBUTION };
  });

  app.get("/insights", async (req) => {
    const q = req.query as { coin_id?: string; per_page?: string };
    const insights = await fetchInsights(q.coin_id ?? "solana", Math.min(Number(q.per_page ?? 3), 20));
    return { count: insights.length, insights, attribution: CG_ATTRIBUTION };
  });

  app.get("/skr", async () => {
    const skr = await fetchSkrStaking();
    return { skr, attribution: CG_ATTRIBUTION };
  });

  app.get("/wallet/:address/portfolio", async (req, reply) => {
    const { address } = req.params as { address: string };
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) {
      return reply.code(400).send({ error: "invalid Solana address" });
    }
    const portfolio = await fetchWalletPortfolio(address);
    return { portfolio, attribution: CG_ATTRIBUTION };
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
