import { Connection, PublicKey } from "@solana/web3.js";
import {
  Project0Client,
  getConfig,
  AssetTag,
  computeBankSupplyApy,
  computeTvl,
} from "@0dotxyz/p0-ts-sdk";
import type { FetchError, RateSnapshot, RiskTag } from "@pearch/shared";
import { config } from "../config/env.js";
import { cached } from "../lib/cache.js";

// MarginFi's SDK (@mrgnlabs/marginfi-client-v2) is deprecated; p0-ts-sdk is the
// official successor for the same marginfi-v2 program (verified Dec 7).
const WANTED: [string, string][] = [
  ["USDC", "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"],
  ["SOL", "So11111111111111111111111111111111111111112"],
  ["USDT", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB"],
];

export async function fetchMarginfiRates(): Promise<{ rates: RateSnapshot[]; errors: FetchError[] }> {
  const errors: FetchError[] = [];
  const rates = await cached("marginfi:rates", 5 * 60_000, async () => {
    const connection = new Connection(config.solanaRpcUrl, "confirmed");
    const client = await Project0Client.initialize(connection, getConfig("production"));
    const out: RateSnapshot[] = [];
    for (const [symbol, mint] of WANTED) {
      try {
        const pk = new PublicKey(mint);
        // SOL banks carry AssetTag.SOL; others DEFAULT. Multiple banks per mint
        // can exist (dust/isolated) — pick the largest by TVL, same rule as Kamino.
        const candidates = [
          ...client.getBanksByMint(pk, AssetTag.DEFAULT),
          ...(symbol === "SOL" ? client.getBanksByMint(pk, AssetTag.SOL) : []),
        ];
        let bank: (typeof candidates)[number] | undefined;
        let bankTvl = -1;
        for (const b of candidates) {
          const op = client.oraclePriceByBank.get(String(b.address));
          const tvl = op ? Number(computeTvl(b, op).toString()) : 0;
          if (tvl > bankTvl) {
            bankTvl = tvl;
            bank = b;
          }
        }
        if (!bank) continue;
        const apy = computeBankSupplyApy(bank); // annually compounded, 0.05 = 5%
        const risks: RiskTag[] = ["contract", "rate-drop"];
        if (symbol !== "SOL") risks.push("depeg");
        out.push({
          protocol: "marginfi",
          asset: symbol,
          kind: "lending",
          apy: Number.isFinite(apy) ? apy : null,
          apy30d: null, // no free history endpoint — our SQLite history accumulates it
          exchangeRate: null,
          tvlUsd: bankTvl >= 0 ? bankTvl : null,
          risks,
          source: "p0-ts-sdk computeBankSupplyApy (marginfi-v2 program) via RPC",
          fetchedAt: new Date().toISOString(),
          mint,
        });
      } catch (e) {
        errors.push({ source: `marginfi:${symbol}`, message: String(e) });
      }
    }
    return out;
  });
  return { rates, errors };
}
