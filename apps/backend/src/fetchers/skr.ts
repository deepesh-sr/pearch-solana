import type { SkrStaking } from "@pearch/shared";
import { cached } from "../lib/cache.js";
import { fetchPriceWithChange } from "./coingecko.js";

const PORTAL = "https://stake.solanamobile.com/";

function percent(html: string, pattern: RegExp): number | null {
  const match = html.match(pattern);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

function supply(html: string, pattern: RegExp): number | null {
  const match = html.match(pattern);
  if (!match) return null;
  const value = Number(match[1]);
  const unit = match[2]?.toUpperCase();
  if (!Number.isFinite(value)) return null;
  if (unit === "B") return value * 1_000_000_000;
  if (unit === "M") return value * 1_000_000;
  return value;
}

/**
 * SKR staking is not available from CoinGecko. APY and supply come from the
 * official Solana Mobile staking portal; price and 24h move come from CoinGecko.
 * Nothing is hardcoded, so the card follows the live portal.
 */
export async function fetchSkrStaking(): Promise<SkrStaking> {
  return cached("skr:staking", 5 * 60_000, async () => {
    const [html, price] = await Promise.all([
      fetch(PORTAL, { signal: AbortSignal.timeout(15_000) })
        .then((res) => (res.ok ? res.text() : ""))
        .catch(() => ""),
      fetchPriceWithChange("seeker").catch(() => null),
    ]);

    const apy = html
      ? percent(html, /Current Yield[\s\S]{0,500}?>\s*([0-9.]+)%\s*</i)
      : null;
    const inflationRate = html
      ? percent(html, /Inflation Rate[\s\S]{0,300}?>\s*([0-9.]+)%\s*</i)
      : null;
    const stakedSkr = html
      ? supply(html, /SKR staked[\s\S]{0,300}?>\s*([0-9.]+)\s*([BM]?)\s*SKR/i)
      : null;
    const totalSupplySkr = html
      ? supply(html, /Total supply[\s\S]{0,200}?>\s*([0-9.]+)\s*([BM]?)\s*SKR/i)
      : null;
    const circulatingSupplySkr = html
      ? supply(html, /Circulating supply[\s\S]{0,200}?>\s*([0-9.]+)\s*([BM]?)\s*SKR/i)
      : null;

    const sources = ["Solana Mobile staking portal"];
    if (price) sources.push("CoinGecko SKR price");

    return {
      apy,
      inflationRate,
      stakedSkr,
      totalSupplySkr,
      circulatingSupplySkr,
      priceUsd: price?.usd ?? null,
      priceInr: price?.inr ?? null,
      change24hPct: price?.change24hPct ?? null,
      updatedAt: new Date().toISOString(),
      sources,
    };
  });
}
