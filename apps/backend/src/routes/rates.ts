import type { FastifyInstance } from "fastify";
import type { FetchError, RateSnapshot, RatesResponse } from "@pearch/shared";
import { fetchKaminoRates } from "../fetchers/kamino.js";
import { fetchMarginfiRates } from "../fetchers/marginfi.js";
import { fetchLstRates } from "../fetchers/lst.js";
import { CG_ATTRIBUTION, fetchPrices } from "../fetchers/coingecko.js";
import { cached } from "../lib/cache.js";
import { getHistory, insertRates } from "../lib/db.js";

type FetchResult = { rates: RateSnapshot[]; errors: FetchError[] };

// Fault isolation: one broken source must not take down the whole feed.
const safe = (p: Promise<FetchResult>, name: string): Promise<FetchResult> =>
  p.catch((e: unknown) => ({ rates: [], errors: [{ source: name, message: String(e) }] }));

async function aggregateRates(): Promise<RatesResponse> {
  const [kamino, marginfi, lst] = await Promise.all([
    safe(fetchKaminoRates(), "kamino"),
    safe(fetchMarginfiRates(), "marginfi"),
    safe(fetchLstRates(), "lst"),
  ]);
  const rates = [...kamino.rates, ...marginfi.rates, ...lst.rates];
  insertRates(rates); // persist every fresh aggregate → realized history + charts
  return {
    count: rates.length,
    fetchedAt: new Date().toISOString(),
    rates,
    errors: [...kamino.errors, ...marginfi.errors, ...lst.errors],
    attribution: CG_ATTRIBUTION,
    notes: [
      "LST apy30d = CoinGecko 30d market-price ratio vs SOL, annualized (includes depeg moves).",
      "marketRate = live Jupiter quote — the executable rotation rate.",
      "Kamino apy30d = mean of official daily history buckets; MarginFi history accumulates in SQLite.",
      "INF pool concentration: ~94% in one LST (sctmSOL) per Oct 2026 on-chain audit — risk context.",
      "MarginFi rates via p0-ts-sdk (official successor of the deprecated marginfi SDK).",
    ],
  };
}

export async function rateRoutes(app: FastifyInstance): Promise<void> {
  app.get("/rates", async (): Promise<RatesResponse> => cached("rates:aggregate", 60_000, aggregateRates));

  app.get("/history", async (req) => {
    const q = req.query as { protocol?: string; asset?: string; limit?: string };
    const rows = getHistory({
      protocol: q.protocol,
      asset: q.asset,
      limit: q.limit ? Number(q.limit) : undefined,
    });
    return { count: rows.length, rows };
  });

  app.get("/prices", async (req) => {
    const q = req.query as { ids?: string; vs?: string };
    const ids = (q.ids ?? "solana,msol,jito-staked-sol").split(",").filter(Boolean);
    const vs = (q.vs ?? "usd,inr").split(",").filter(Boolean);
    const prices = await fetchPrices(ids, vs);
    return {
      prices,
      fetchedAt: new Date().toISOString(),
      source: "coingecko",
      attribution: CG_ATTRIBUTION,
    };
  });
}
