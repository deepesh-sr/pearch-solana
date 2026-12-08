import type { OpportunityCard } from "@pearch/shared";
import { getRatesAggregate } from "../services/rates.js";
import { buildCards, RULES } from "./rules.js";
import { upsertCard, expireStaleCards } from "../lib/db.js";
import { fetchRiskForAsset } from "../fetchers/coingecko.js";

async function attachRisk(cards: OpportunityCard[]): Promise<OpportunityCard[]> {
  const assets = [
    ...new Set(
      cards
        .map((card) => card.alternative?.asset ?? card.current?.asset)
        .filter((asset): asset is string => Boolean(asset)),
    ),
  ];
  const entries = await Promise.all(
    assets.map(async (asset) => {
      const risk = await fetchRiskForAsset(asset).catch(() => null);
      return [asset, risk] as const;
    }),
  );
  const riskByAsset = new Map(entries);
  return cards.map((card) => {
    const asset = card.alternative?.asset ?? card.current?.asset;
    return { ...card, riskMetrics: asset ? riskByAsset.get(asset) ?? undefined : undefined };
  });
}

export interface EvaluationResult {
  evaluatedAt: string;
  ratesCount: number;
  candidates: number;
  newCards: OpportunityCard[];
  errors: { source: string; message: string }[];
}

/**
 * Evaluate all rules against the latest rates. Dedupe: one card per
 * (wallet, kind, ruleKey, cooldown-window) — push fires once per window,
 * but the card payload refreshes in place on every evaluation.
 */
export async function evaluateTriggers(): Promise<EvaluationResult> {
  const res = await getRatesAggregate();
  const candidates = await attachRisk(buildCards(res.rates));
  const bucket = Math.floor(Date.now() / RULES.cooldownMs);
  const newCards: OpportunityCard[] = [];
  const activeKeys: string[] = [];
  for (const c of candidates) {
    const dedupeKey = `${c.wallet ?? "global"}|${c.kind}|${c.ruleKey}|${bucket}`;
    activeKeys.push(dedupeKey);
    const { isNew } = upsertCard(c, dedupeKey);
    if (isNew) newCards.push(c);
  }
  // Only prune when every source responded; a partial fetch must not wipe cards.
  if (res.rates.length > 0 && res.errors.length === 0) {
    expireStaleCards(activeKeys);
  }
  return {
    evaluatedAt: new Date().toISOString(),
    ratesCount: res.rates.length,
    candidates: candidates.length,
    newCards,
    errors: res.errors,
  };
}
