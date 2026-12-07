import type { FastifyInstance } from "fastify";
import type { RatesResponse } from "@pearch/shared";
import { fetchKaminoRates } from "../fetchers/kamino.js";
import { fetchLstRates } from "../fetchers/lst.js";
import { CG_ATTRIBUTION, fetchPrices } from "../fetchers/coingecko.js";

export async function rateRoutes(app: FastifyInstance): Promise<void> {
  app.get("/rates", async (): Promise<RatesResponse> => {
    const [kamino, lst] = await Promise.all([fetchKaminoRates(), fetchLstRates()]);
    const rates = [...kamino.rates, ...lst.rates];
    return {
      count: rates.length,
      fetchedAt: new Date().toISOString(),
      rates,
      errors: [...kamino.errors, ...lst.errors],
      attribution: CG_ATTRIBUTION,
      notes: [
        "LST apy30d = CoinGecko 30d market-price ratio vs SOL, annualized (includes depeg moves).",
        "marketRate = live Jupiter quote — the executable rotation rate.",
        "Kamino apy30d = mean of official daily history buckets.",
        "INF (Sanctum) + mSOL protocol rate: next iteration (on-chain decode).",
      ],
    };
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
