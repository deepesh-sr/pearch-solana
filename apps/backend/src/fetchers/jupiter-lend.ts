import type { FetchError, RateSnapshot, RiskTag } from "@pearch/shared";
import { config } from "../config/env.js";
import { getJson } from "../lib/http.js";
import { cached } from "../lib/cache.js";

const HOST = () => (config.jupiterApiKey ? "https://api.jup.ag" : "https://lite-api.jup.ag");
const HEADERS = () =>
  config.jupiterApiKey ? { "x-api-key": config.jupiterApiKey } : undefined;

interface JupiterLendToken {
  asset: {
    address: string;
    symbol: string;
    name: string;
    decimals: number;
    price: string;
  };
  totalAssets: string;
  supplyRate: number;
  totalRate: number;
  rewardsRate: number;
}

const WANTED: Record<string, string> = {
  USDC: "USDC",
  USDT: "USDT",
  WSOL: "SOL",
};

/**
 * Jupiter Lend supply rates. totalRate is in bps and includes reward APY.
 * Example: USDC totalRate 341 = 3.41%.
 */
export async function fetchJupiterLendRates(): Promise<{
  rates: RateSnapshot[];
  errors: FetchError[];
}> {
  const errors: FetchError[] = [];
  const rates = await cached("jupiterlend:rates", 5 * 60_000, async () => {
    const rows = await getJson<JupiterLendToken[]>(
      `${HOST()}/lend/v1/earn/tokens`,
      HEADERS(),
    );
    const out: RateSnapshot[] = [];
    for (const row of rows) {
      const asset = WANTED[row.asset.symbol];
      if (!asset) continue;
      const apy = Number(row.totalRate) / 10_000;
      if (!Number.isFinite(apy)) continue;
      const tvl =
        (Number(row.totalAssets) / 10 ** row.asset.decimals) * Number(row.asset.price);
      const risks: RiskTag[] = ["contract", "rate-drop"];
      if (asset !== "SOL") risks.push("depeg");
      out.push({
        protocol: "jupiterlend",
        asset,
        kind: "lending",
        apy,
        apy30d: null, // no history endpoint; SQLite accumulates it
        exchangeRate: null,
        tvlUsd: Number.isFinite(tvl) ? tvl : null,
        risks,
        source: "jupiter lend api v1 totalRate (includes rewards)",
        fetchedAt: new Date().toISOString(),
        market: "Jupiter Lend",
        mint: row.asset.address,
      });
    }
    return out;
  });
  return { rates, errors };
}
