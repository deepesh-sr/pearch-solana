import { config } from "../config/env.js";
import { getJson } from "../lib/http.js";
import { cached } from "../lib/cache.js";

export const CG_ATTRIBUTION = "Market data by CoinGecko";

// Key present → Pro host + header. No key yet → public demo host (rate-limited, fine for dev).
const base = (): string =>
  config.coingeckoApiKey
    ? "https://pro-api.coingecko.com/api/v3"
    : "https://api.coingecko.com/api/v3";

const auth = (): Record<string, string> =>
  config.coingeckoApiKey ? { "x-cg-pro-api-key": config.coingeckoApiKey } : {};

export type PriceMap = Record<string, Record<string, number>>;

export async function fetchPrices(
  ids: string[],
  vs: string[] = ["usd", "inr"],
): Promise<PriceMap> {
  return cached(`cg:prices:${ids.join(",")}:${vs.join(",")}`, 60_000, () =>
    getJson<PriceMap>(
      `${base()}/simple/price?ids=${ids.join(",")}&vs_currencies=${vs.join(",")}`,
      auth(),
    ),
  );
}

interface MarketChart {
  prices: [number, number][];
}

async function chart30dUsd(id: string): Promise<MarketChart> {
  return cached(`cg:chart:${id}`, 3_600_000, () =>
    getJson<MarketChart>(`${base()}/coins/${id}/market_chart?vs_currency=usd&days=30`, auth()),
  );
}

/**
 * Realized 30d LST yield vs SOL from CoinGecko market prices:
 * annualized growth of (LST_usd / SOL_usd). Includes depeg moves — an honest
 * market-based estimate, NOT the protocol's advertised APY.
 */
export async function lstApy30dVsSol(
  lstId: string,
): Promise<{ apy30d: number; method: string } | null> {
  const [lst, sol] = await Promise.all([chart30dUsd(lstId), chart30dUsd("solana")]);
  const lp = lst.prices;
  const sp = sol.prices;
  if (!lp?.length || !sp?.length) return null;
  const days = (lp[lp.length - 1][0] - lp[0][0]) / 86_400_000;
  const start = lp[0][1] / sp[0][1];
  const end = lp[lp.length - 1][1] / sp[sp.length - 1][1];
  if (days < 20 || start <= 0 || end <= 0) return null;
  const apy30d = Math.pow(end / start, 365 / days) - 1;
  return {
    apy30d,
    method: `coingecko market_chart: ${Math.round(days)}d LST/SOL price ratio, annualized (market-based)`,
  };
}
