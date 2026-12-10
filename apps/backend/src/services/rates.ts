import type { FetchError, RateSnapshot, RatesResponse } from "@pearch/shared";
import { fetchKaminoRates } from "../fetchers/kamino.js";
import { fetchMarginfiRates } from "../fetchers/marginfi.js";
import { fetchLstRates } from "../fetchers/lst.js";
import { fetchJupiterLendRates } from "../fetchers/jupiter-lend.js";
import { CG_ATTRIBUTION } from "../fetchers/coingecko.js";
import { cached } from "../lib/cache.js";
import { insertRates } from "../lib/db.js";

type FetchResult = { rates: RateSnapshot[]; errors: FetchError[] };

// Fault isolation: one broken source must not take down the whole feed.
const safe = (p: Promise<FetchResult>, name: string): Promise<FetchResult> =>
  p.catch((e: unknown) => ({ rates: [], errors: [{ source: name, message: String(e) }] }));

async function aggregateRates(): Promise<RatesResponse> {
  const [kamino, marginfi, jupiterlend, lst] = await Promise.all([
    safe(fetchKaminoRates(), "kamino"),
    safe(fetchMarginfiRates(), "marginfi"),
    safe(fetchJupiterLendRates(), "jupiterlend"),
    safe(fetchLstRates(), "lst"),
  ]);
  const rates = [...kamino.rates, ...marginfi.rates, ...jupiterlend.rates, ...lst.rates];
  insertRates(rates); // persist every fresh aggregate → realized history + charts
  return {
    count: rates.length,
    fetchedAt: new Date().toISOString(),
    rates,
    errors: [...kamino.errors, ...marginfi.errors, ...jupiterlend.errors, ...lst.errors],
    attribution: CG_ATTRIBUTION,
    notes: [
      "LST apy7d/apy30d = CoinGecko daily market-price ratio vs SOL, annualized. Rotation requires both windows; near-zero or >25% samples are rejected as bad data.",
      "marketRate = live Jupiter quote — the executable rotation rate.",
      "Kamino apy30d = mean of official daily history buckets; MarginFi history accumulates in SQLite.",
      "INF pool concentration: ~94% in one LST (sctmSOL) per Oct 2026 on-chain audit — risk context.",
      "MarginFi rates via p0-ts-sdk (official successor of the deprecated marginfi SDK).",
      "Jupiter Lend apy = totalRate / 10000; totalRate includes reward APY.",
    ],
  };
}

/** Shared by GET /rates and the trigger engine. 60s aggregate cache; fetchers cache 5 min. */
export const getRatesAggregate = (): Promise<RatesResponse> =>
  cached("rates:aggregate", 60_000, aggregateRates);
