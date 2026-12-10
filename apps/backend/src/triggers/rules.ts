import { randomUUID } from "node:crypto";
import { CARD_KINDS } from "@pearch/shared";
import type { OpportunityCard, RateSnapshot, RiskTag } from "@pearch/shared";
import { smoothedApy30d } from "../lib/db.js";

/**
 * Deterministic trigger rules v1 — all math here, no LLM involvement.
 * Thresholds are conservative defaults; per-user overrides come with the mobile app.
 */
export const RULES = {
  minLendingGapBps: 50, // cross-protocol supply APY gap (network fees negligible for withdraw+deposit)
  minRateDropBps: 50, // current APY vs official 30d average
  minPegDiscountBps: 15, // LST market rate below on-chain redeem value
  minRotationSpreadBps: 150, // 7-day realized LST spread after costs
  minRotationStabilityBps: 100, // 30-day spread must also disagree by this much
  estSwapCostBps: 25, // one-way swap cost estimate; Phase 5 replaces with live quote costs
  cooldownMs: 6 * 3_600_000, // same rule re-fires at most once per 6h window
  cardTtlMs: 24 * 3_600_000,
  smoothingSamples: 12, // stored apy30d samples averaged for rotation
};

const SOL_MINT = "So11111111111111111111111111111111111111112";

const pct = (x: number): string => `${(x * 100).toFixed(2)}%`;
const bps = (x: number): number => Math.round(x * 10_000);

function uniqRisk(tags: RiskTag[]): RiskTag[] {
  return [...new Set(tags)];
}

function sourcesOf(...snaps: (RateSnapshot | null)[]): string[] {
  const s = snaps.filter((x): x is RateSnapshot => x !== null).map((x) => x.source);
  return [...new Set([...s, "pearch trigger rules v1 (deterministic)"])];
}

function baseCard(
  kind: OpportunityCard["kind"],
  ruleKey: string,
  title: string,
  summary: string,
  current: RateSnapshot | null,
  alternative: RateSnapshot | null,
  netGainAfterFeesBps: number | null,
  action: OpportunityCard["action"],
): OpportunityCard {
  const now = Date.now();
  return {
    id: randomUUID(),
    wallet: null, // market-wide until a wallet connects (Phase 4+)
    kind,
    ruleKey,
    title,
    summary,
    current,
    alternative,
    netGainAfterFeesBps,
    risks: uniqRisk([...(current?.risks ?? []), ...(alternative?.risks ?? [])]),
    sources: sourcesOf(current, alternative),
    action,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + RULES.cardTtlMs).toISOString(),
  };
}

/** Rule 1 — lending rate gap across protocols (per asset). */
function lendingGapCards(rates: RateSnapshot[]): OpportunityCard[] {
  const cards: OpportunityCard[] = [];
  const lending = rates.filter((r) => r.kind === "lending" && r.apy !== null);
  const assets = [...new Set(lending.map((r) => r.asset))];
  for (const asset of assets) {
    const group = lending.filter((r) => r.asset === asset);
    if (group.length < 2) continue;
    // Incumbent = where most money already sits (max TVL). Alternative = best APY.
    const incumbent = group.reduce((a, b) => ((b.tvlUsd ?? 0) > (a.tvlUsd ?? 0) ? b : a));
    const best = group.reduce((a, b) => ((b.apy ?? 0) > (a.apy ?? 0) ? b : a));
    if (best.protocol === incumbent.protocol) continue;
    const gapBps = bps((best.apy ?? 0) - (incumbent.apy ?? 0));
    if (gapBps < RULES.minLendingGapBps) continue;
    const smallPool =
      (best.tvlUsd ?? 0) < 0.1 * (incumbent.tvlUsd ?? 0)
        ? ` ⚠️ ${best.protocol}'s pool is much smaller ($${((best.tvlUsd ?? 0) / 1e6).toFixed(2)}M vs $${((incumbent.tvlUsd ?? 0) / 1e6).toFixed(1)}M) — higher yield, thinner liquidity.`
        : "";
    cards.push(
      baseCard(
        CARD_KINDS.betterRate,
        `${asset}:${best.protocol}>${incumbent.protocol}`,
        `${asset}: ${best.protocol} pays ${pct(best.apy ?? 0)} vs ${incumbent.protocol} ${pct(incumbent.apy ?? 0)} (+${gapBps} bps)`,
        `Moving ${asset} deposits from ${incumbent.protocol} to ${best.protocol} earns ~${gapBps} bps more per year. Cost: two network fees (negligible); rates float and can converge.${smallPool}`,
        incumbent,
        best,
        gapBps,
        {
          type: "move_lending",
          description: `Withdraw ${asset} from ${incumbent.protocol}, deposit into ${best.protocol}`,
          fromProtocol: incumbent.protocol,
          toProtocol: best.protocol,
          asset,
        },
      ),
    );
  }
  return cards;
}

/** Rule 2 — rate drop vs official 30d average (position-change alert for depositors). */
function rateDropCards(rates: RateSnapshot[]): OpportunityCard[] {
  const cards: OpportunityCard[] = [];
  for (const r of rates) {
    if (r.kind !== "lending" || r.apy === null || r.apy30d === null) continue;
    const dropBps = bps(r.apy30d - r.apy);
    if (dropBps < RULES.minRateDropBps) continue;
    cards.push(
      baseCard(
        CARD_KINDS.moneyAlert,
        `rate-drop:${r.protocol}:${r.asset}`,
        `${r.protocol} ${r.asset} rate fell: ${pct(r.apy)} now vs ${pct(r.apy30d)} 30d avg (-${dropBps} bps)`,
        `If you deposit ${r.asset} in ${r.protocol}, you now earn ~${dropBps} bps less than the last 30-day average. Rates float with borrowing demand, so check alternatives before moving.`,
        r,
        null,
        -dropBps,
        { type: "info", description: `Review ${r.asset} deposit in ${r.protocol}`, asset: r.asset },
      ),
    );
  }
  return cards;
}

/** Rule 3 — LST trading below on-chain redeem value (peg discount). */
function pegDiscountCards(rates: RateSnapshot[]): OpportunityCard[] {
  const cards: OpportunityCard[] = [];
  for (const r of rates) {
    if (r.kind !== "lst" || !r.exchangeRate || !r.marketRate) continue;
    const discountBps = bps(1 - r.marketRate / r.exchangeRate);
    if (discountBps < RULES.minPegDiscountBps) continue;
    cards.push(
      baseCard(
        CARD_KINDS.moneyAlert,
        `peg:${r.protocol}:${r.asset}`,
        `${r.asset} trades ${(discountBps / 100).toFixed(2)}% below its redeem value`,
        `Market: 1 ${r.asset} → ${r.marketRate.toFixed(6)} SOL (live Jupiter quote). On-chain redeem value: ${r.exchangeRate.toFixed(6)} SOL. Buying at a discount can pay off, but redemption takes time/fees and the gap can widen — this is not free arbitrage.`,
        r,
        null,
        discountBps,
        {
          type: "buy_peg_discount",
          description: `Buy ${r.asset} below redeem value via Jupiter`,
          asset: r.asset,
          mintIn: SOL_MINT,
          mintOut: r.mint,
        },
      ),
    );
  }
  return cards;
}

/** Rule 4 — LST rotation: smoothed realized-yield spread, net of estimated swap cost. */
function rotationCards(rates: RateSnapshot[]): OpportunityCard[] {
  const lsts = rates
    .filter((r) => r.kind === "lst")
    .map((r) => ({
      snap: r,
      yield7d: r.apy7d ?? null,
      yield30d: smoothedApy30d(r.protocol, r.asset, RULES.smoothingSamples) ?? r.apy30d,
    }))
    .filter(
      (x): x is { snap: RateSnapshot; yield7d: number; yield30d: number } =>
        x.yield7d !== null && x.yield30d !== null,
    );
  if (lsts.length < 2) return [];
  const best = lsts.reduce((a, b) => (b.yield7d > a.yield7d ? b : a));
  const worst = lsts.reduce((a, b) => (b.yield7d < a.yield7d ? b : a));
  if (best.snap.asset === worst.snap.asset) return [];
  const spread7dBps = bps(best.yield7d - worst.yield7d);
  if (spread7dBps < RULES.minRotationSpreadBps) return [];
  const spread30dBps = bps(best.yield30d - worst.yield30d);
  if (spread30dBps < RULES.minRotationStabilityBps) return [];
  const netBps = spread7dBps - RULES.estSwapCostBps;
  const concentration =
    best.snap.asset === "INF"
      ? " ⚠️ INF's pool is ~94% concentrated in a single LST (on-chain audit, Oct 2026) — extra protocol risk."
      : "";
  return [
    baseCard(
      CARD_KINDS.yieldSwitch,
      `lst-spread:${best.snap.asset}>${worst.snap.asset}`,
      `LST 7d spread: ${best.snap.asset} ~${pct(best.yield7d)} vs ${worst.snap.asset} ~${pct(worst.yield7d)}`,
      `7-day realized (CoinGecko daily LST/SOL ratios): ${best.snap.asset} ~${pct(best.yield7d)} vs ${worst.snap.asset} ~${pct(worst.yield7d)}. 30-day realized: ~${pct(best.yield30d)} vs ~${pct(worst.yield30d)}. 7d spread ~${spread7dBps} bps, 30d spread ~${spread30dBps} bps. After ~${RULES.estSwapCostBps} bps estimated swap cost, ~${netBps} bps net. Both windows must clear the threshold; estimates are noisy — verify with a live quote + simulation before acting. Redemption values differ from market prices.${concentration}`,
      worst.snap,
      best.snap,
      netBps,
      {
        type: "rotate_lst",
        description: `Swap ${worst.snap.asset} → ${best.snap.asset} via Jupiter`,
        fromProtocol: worst.snap.protocol,
        toProtocol: best.snap.protocol,
        mintIn: worst.snap.mint,
        mintOut: best.snap.mint,
      },
    ),
  ];
}

export function buildCards(rates: RateSnapshot[]): OpportunityCard[] {
  return [
    ...lendingGapCards(rates),
    ...rateDropCards(rates),
    ...pegDiscountCards(rates),
    ...rotationCards(rates),
  ];
}
