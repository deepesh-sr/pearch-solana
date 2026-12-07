import type { FetchError, RateSnapshot, RiskTag } from "@pearch/shared";
import { getJson } from "../lib/http.js";
import { cached } from "../lib/cache.js";

const BASE = "https://api.kamino.finance";
const PRIMARY_MARKET = "7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF"; // SOL/BTC market
const WANTED = ["USDC", "SOL", "USDT"];

interface ReserveMetric {
  reserve: string;
  liquidityToken: string;
  liquidityTokenMint: string;
  supplyApy: string;
  borrowApy: string;
  totalSupplyUsd: string;
}

interface HistoryBucket {
  timestamp: string;
  // History buckets use supplyInterestAPY (live metrics endpoint uses supplyApy).
  metrics: { supplyInterestAPY?: string; supplyApy?: string };
}

export async function fetchKaminoRates(): Promise<{ rates: RateSnapshot[]; errors: FetchError[] }> {
  const errors: FetchError[] = [];
  const rates = await cached("kamino:rates", 5 * 60_000, async () => {
    const reserves = await getJson<ReserveMetric[]>(
      `${BASE}/kamino-market/${PRIMARY_MARKET}/reserves/metrics`,
    );
    // Kamino lists several reserves per token (dust/hidden ones too).
    // Main reserve = highest deposit TVL.
    const main = new Map<string, ReserveMetric>();
    for (const r of reserves) {
      if (!WANTED.includes(r.liquidityToken)) continue;
      const cur = main.get(r.liquidityToken);
      if (!cur || Number(r.totalSupplyUsd) > Number(cur.totalSupplyUsd)) {
        main.set(r.liquidityToken, r);
      }
    }
    const out: RateSnapshot[] = [];
    for (const r of main.values()) {
      const risks: RiskTag[] = ["contract", "rate-drop"];
      if (r.liquidityToken !== "SOL") risks.push("depeg");
      let apy30d: number | null = null;
      let apy30dMethod: string | undefined;
      try {
        const start = new Date(Date.now() - 30 * 86_400_000).toISOString();
        const h = await getJson<{ history: HistoryBucket[] }>(
          `${BASE}/kamino-market/${PRIMARY_MARKET}/reserves/${r.reserve}/metrics/history?start=${start}&frequency=day`,
        );
        const vals = (h.history ?? [])
          .map((b) => Number(b.metrics?.supplyInterestAPY ?? b.metrics?.supplyApy))
          .filter((v) => Number.isFinite(v));
        if (vals.length >= 20) {
          apy30d = vals.reduce((a, b) => a + b, 0) / vals.length;
          apy30dMethod = `kamino daily history mean (${vals.length} buckets)`;
        }
      } catch (e) {
        errors.push({ source: `kamino:history:${r.liquidityToken}`, message: String(e) });
      }
      out.push({
        protocol: "kamino",
        asset: r.liquidityToken,
        kind: "lending",
        apy: Number(r.supplyApy),
        apy30d,
        apy30dMethod,
        exchangeRate: null,
        tvlUsd: Number(r.totalSupplyUsd),
        risks,
        source: `${BASE}/kamino-market/${PRIMARY_MARKET}/reserves/metrics`,
        fetchedAt: new Date().toISOString(),
        market: "SOL/BTC (primary)",
        mint: r.liquidityTokenMint,
      });
    }
    return out;
  });
  return { rates, errors };
}
