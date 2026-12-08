import type { OpportunityCard } from "@pearch/shared";
import { getRatesAggregate } from "../services/rates.js";
import { buildCards, RULES } from "./rules.js";
import { upsertCard } from "../lib/db.js";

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
  const candidates = buildCards(res.rates);
  const bucket = Math.floor(Date.now() / RULES.cooldownMs);
  const newCards: OpportunityCard[] = [];
  for (const c of candidates) {
    const dedupeKey = `${c.wallet ?? "global"}|${c.kind}|${c.ruleKey}|${bucket}`;
    const { isNew } = upsertCard(c, dedupeKey);
    if (isNew) newCards.push(c);
  }
  return {
    evaluatedAt: new Date().toISOString(),
    ratesCount: res.rates.length,
    candidates: candidates.length,
    newCards,
    errors: res.errors,
  };
}
