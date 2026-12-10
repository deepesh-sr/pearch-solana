import { config } from "../config/env.js";
import { getJson } from "../lib/http.js";
import { cached } from "../lib/cache.js";
import type { Insight, MarketSnapshot, RiskMetrics, WalletPortfolio } from "@pearch/shared";

export const CG_ATTRIBUTION = "Market data by CoinGecko";

export type LongTailLane = "rwa" | "tbill" | "credit";

const LONG_TAIL_CATEGORIES: Record<LongTailLane, string> = {
  rwa: "real-world-assets-rwa",
  tbill: "tokenized-treasuries",
  credit: "tokenized-credit",
};

interface RawMarketCoin {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  current_price: number | null;
  price_change_percentage_24h_in_currency: number | null;
  price_change_percentage_7d_in_currency: number | null;
  market_cap: number | null;
  total_volume: number | null;
}

export interface LongTailCoin {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  priceUsd: number | null;
  change24hPct: number | null;
  change7dPct: number | null;
  marketCapUsd: number | null;
  volumeUsd: number | null;
}

/** CoinGecko category scan for long-tail / RWA assets. Prices only, no APY. */
export async function fetchLongTail(lane: LongTailLane, perPage = 6): Promise<LongTailCoin[]> {
  const category = LONG_TAIL_CATEGORIES[lane];
  return cached(`cg:longtail:${lane}:${perPage}`, 5 * 60_000, async () => {
    const rows = await getJson<RawMarketCoin[]>(
      `${base()}/coins/markets?vs_currency=usd&category=${category}&order=market_cap_desc&per_page=${perPage}&page=1&sparkline=false&price_change_percentage=24h,7d`,
      auth(),
    );
    return rows.map((row) => ({
      id: row.id,
      symbol: row.symbol.toUpperCase(),
      name: row.name,
      image: row.image,
      priceUsd: row.current_price,
      change24hPct: row.price_change_percentage_24h_in_currency,
      change7dPct: row.price_change_percentage_7d_in_currency,
      marketCapUsd: row.market_cap,
      volumeUsd: row.total_volume,
    }));
  });
}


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

function dailyMeans(prices: [number, number][]): Map<string, number> {
  const dayKey = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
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
): Promise<{ apy7d: number | null; apy30d: number | null; method: string } | null> {
  const [lst, sol] = await Promise.all([chart30dUsd(lstId), chart30dUsd("solana")]);
  const lstDaily = dailyMeans(lst.prices ?? []);
  const solDaily = dailyMeans(sol.prices ?? []);
  const days = [...lstDaily.keys()].filter((k) => solDaily.has(k)).sort();
  if (days.length < 20) return null;
  const first = days[0];
  const last = days[days.length - 1];
  const elapsedDays = (Date.parse(last) - Date.parse(first)) / 86_400_000;
  const start = (lstDaily.get(first) ?? 0) / (solDaily.get(first) ?? 1);
  const end = (lstDaily.get(last) ?? 0) / (solDaily.get(last) ?? 1);
  if (elapsedDays < 20 || start <= 0 || end <= 0) return null;

  const apy30dRaw = Math.pow(end / start, 365 / elapsedDays) - 1;

  let apy7dRaw: number | null = null;
  if (days.length >= 7) {
    const first7 = days[days.length - 7];
    const elapsed7 = (Date.parse(last) - Date.parse(first7)) / 86_400_000;
    const start7 = (lstDaily.get(first7) ?? 0) / (solDaily.get(first7) ?? 1);
    if (elapsed7 >= 5 && start7 > 0 && end > 0) {
      apy7dRaw = Math.pow(end / start7, 365 / elapsed7) - 1;
    }
  }

  // LST yields are roughly 1-15%. A near-zero or extreme ratio move is bad data,
  // not a real yield. Keep it out of the trigger engine.
  const plausible = (value: number | null, min: number): number | null =>
    value !== null && Number.isFinite(value) && value >= min && value <= 0.25 ? value : null;

  const apy30d = plausible(apy30dRaw, 0.01);
  const apy7d = plausible(apy7dRaw, 0.005);
  if (apy30d === null && apy7d === null) return null;

  return {
    apy7d,
    apy30d,
    method: `coingecko market_chart: ${days.length} daily means of LST/SOL price ratio, annualized (market-based); 7d window ${Math.max(0, days.length - 7)}..${days.length}`,
  };
}

interface SimplePriceWithChange {
  solana: {
    usd: number;
    inr: number;
    usd_24h_change?: number;
    inr_24h_change?: number;
  };
}

/** SOL price + 24h move in USD and INR. This powers the market strip. */
export async function fetchMarketSnapshot(): Promise<MarketSnapshot> {
  return cached("cg:market:sol", 60_000, async () => {
    const data = await getJson<SimplePriceWithChange>(
      `${base()}/simple/price?ids=solana&vs_currencies=usd,inr&include_24hr_change=true`,
      auth(),
    );
    return {
      solUsd: data.solana.usd,
      solInr: data.solana.inr,
      change24hPct: data.solana.usd_24h_change ?? 0,
      updatedAt: new Date().toISOString(),
    };
  });
}

interface CoinPriceWithChange {
  [id: string]: {
    usd: number;
    inr: number;
    usd_24h_change?: number;
  };
}

export async function fetchPriceWithChange(id: string): Promise<{
  usd: number;
  inr: number;
  change24hPct: number;
}> {
  return cached(`cg:price-change:${id}`, 60_000, async () => {
    const data = await getJson<CoinPriceWithChange>(
      `${base()}/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=usd,inr&include_24hr_change=true`,
      auth(),
    );
    const row = data[id];
    if (!row) throw new Error(`no price for ${id}`);
    return { usd: row.usd, inr: row.inr, change24hPct: row.usd_24h_change ?? 0 };
  });
}

interface RawInsight {
  title: string;
  description: string;
  related_coin_ids: string[];
  posted_at: string;
}

/** Analyst-only CoinGecko insights. Used as grounded market context, never as a signal. */
export async function fetchInsights(coinId = "solana", perPage = 3): Promise<Insight[]> {
  return cached(`cg:insights:${coinId}:${perPage}`, 10 * 60_000, async () => {
    const rows = await getJson<RawInsight[]>(
      `${base()}/insights?coin_id=${encodeURIComponent(coinId)}&per_page=${perPage}`,
      auth(),
    );
    return rows.map((row) => ({
      title: row.title,
      description: row.description,
      relatedCoinIds: row.related_coin_ids ?? [],
      postedAt: row.posted_at,
    }));
  });
}

const ASSET_CG_ID: Record<string, string> = {
  SOL: "solana",
  USDC: "usd-coin",
  USDT: "tether",
  mSOL: "msol",
  jitoSOL: "jito-staked-sol",
  INF: "socean-staked-sol",
};

/**
 * 30-day risk context from CoinGecko daily prices:
 * annualized volatility + max drawdown. Market-based, not protocol risk.
 */
export async function fetchRiskForAsset(asset: string): Promise<RiskMetrics | null> {
  const id = ASSET_CG_ID[asset];
  if (!id) return null;
  return cached(`cg:risk:${id}`, 3_600_000, async () => {
    const chart = await chart30dUsd(id);
    const daily = dailyMeans(chart.prices ?? []);
    const values = [...daily.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, value]) => value);
    if (values.length < 10) {
      return { volatility30d: null, maxDrawdown30d: null, source: "coingecko market_chart 30d" };
    }
    const returns = values
      .slice(1)
      .map((value, index) => Math.log(value / values[index]))
      .filter((value) => Number.isFinite(value));
    const mean = returns.reduce((sum, value) => sum + value, 0) / returns.length;
    const variance =
      returns.reduce((sum, value) => sum + (value - mean) ** 2, 0) / Math.max(1, returns.length - 1);
    const volatility30d = Math.sqrt(variance) * Math.sqrt(365);
    let peak = values[0];
    let maxDrawdown30d = 0;
    for (const value of values) {
      if (value > peak) peak = value;
      maxDrawdown30d = Math.min(maxDrawdown30d, value / peak - 1);
    }
    return {
      volatility30d,
      maxDrawdown30d,
      source: "coingecko market_chart 30d daily means",
    };
  });
}

interface WalletBalancesResponse {
  data: {
    attributes: {
      total_value_usd: string;
      total_holdings: number;
      networks?: { last_updated_at?: string }[];
      balances: {
        name: string;
        symbol: string;
        balance: string;
        price_usd: string;
        value_usd: string;
        h24_price_change_percentage?: string | null;
      }[];
    };
  };
}

interface WalletPnlResponse {
  data: {
    attributes: {
      total_realized_pnl_usd: string;
      total_unrealized_pnl_usd: string;
    };
  };
}

/** Wallet value + PnL from CoinGecko onchain endpoints (Analyst plan). */
export async function fetchWalletPortfolio(address: string): Promise<WalletPortfolio> {
  return cached(`cg:wallet:${address}`, 60_000, async () => {
    const encoded = encodeURIComponent(address);
    const [balances, pnl, market] = await Promise.all([
      getJson<WalletBalancesResponse>(
        `${base()}/onchain/wallets/${encoded}/balances?networks=solana`,
        auth(),
      ),
      getJson<WalletPnlResponse>(
        `${base()}/onchain/wallets/${encoded}/pnl?networks=solana`,
        auth(),
      ).catch(() => null),
      fetchMarketSnapshot().catch(() => null),
    ]);
    const attrs = balances.data.attributes;
    const totalValueUsd = Number(attrs.total_value_usd);
    const inrPerUsd = market && market.solUsd > 0 ? market.solInr / market.solUsd : 0;
    const topHoldings = (attrs.balances ?? [])
      .filter((holding) => Number(holding.value_usd) > 0.01)
      .sort((a, b) => Number(b.value_usd) - Number(a.value_usd))
      .slice(0, 10)
      .map((holding) => ({
        symbol: holding.symbol,
        name: holding.name,
        balance: Number(holding.balance),
        priceUsd: Number(holding.price_usd),
        valueUsd: Number(holding.value_usd),
        change24hPct:
          holding.h24_price_change_percentage === null ||
          holding.h24_price_change_percentage === undefined
            ? null
            : Number(holding.h24_price_change_percentage),
      }));
    return {
      address,
      totalValueUsd,
      totalValueInr: totalValueUsd * inrPerUsd,
      holdingsCount: Number(attrs.total_holdings ?? topHoldings.length),
      pnl: pnl
        ? {
            realizedUsd: Number(pnl.data.attributes.total_realized_pnl_usd),
            unrealizedUsd: Number(pnl.data.attributes.total_unrealized_pnl_usd),
          }
        : null,
      topHoldings,
      updatedAt:
        attrs.networks?.[0]?.last_updated_at ?? new Date().toISOString(),
      attribution: CG_ATTRIBUTION,
    };
  });
}
