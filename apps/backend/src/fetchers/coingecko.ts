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
 * Realized 30d LST yield vs SOL from CoinGecko market prices.
 * Method: hourly prices are resampled to UTC-daily means first, then we take the
 * annualized growth of the daily LST/SOL ratio (first full day → last day).
 * Rationale (verified Dec 8): single-spot ratios swung mSOL 1.26% → 10.18% in hours;
 * day-mean resampling removes intraday noise. Still market-based, includes depeg moves.
 */
export async function lstApy30dVsSol(
  lstId: string,
): Promise<{ apy30d: number; method: string } | null> {
  const [lst, sol] = await Promise.all([chart30dUsd(lstId), chart30dUsd("solana")]);
  const dayKey = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
  const meanByDay = (prices: [number, number][]): Map<string, number> => {
    const acc = new Map<string, { sum: number; n: number }>();
    for (const [ts, p] of prices) {
      if (!Number.isFinite(p) || p <= 0) continue;
      const k = dayKey(ts);
      const cur = acc.get(k) ?? { sum: 0, n: 0 };
      cur.sum += p;
      cur.n += 1;
      acc.set(k, cur);
    }
    return new Map([...acc].map(([k, v]) => [k, v.sum / v.n]));
  };
  const lstDaily = meanByDay(lst.prices ?? []);
  const solDaily = meanByDay(sol.prices ?? []);
  const days = [...lstDaily.keys()].filter((k) => solDaily.has(k)).sort();
  if (days.length < 20) return null;
  const first = days[0];
  const last = days[days.length - 1];
  const elapsedDays = (Date.parse(last) - Date.parse(first)) / 86_400_000;
  const start = (lstDaily.get(first) ?? 0) / (solDaily.get(first) ?? 1);
  const end = (lstDaily.get(last) ?? 0) / (solDaily.get(last) ?? 1);
  if (elapsedDays < 20 || start <= 0 || end <= 0) return null;
  const apy30d = Math.pow(end / start, 365 / elapsedDays) - 1;
  return {
    apy30d,
    method: `coingecko market_chart: ${days.length} daily means of LST/SOL price ratio, annualized (market-based)`,
  };
}
