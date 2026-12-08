import type { FastifyInstance } from "fastify";
import type { RatesResponse } from "@pearch/shared";
import { getRatesAggregate } from "../services/rates.js";
import { CG_ATTRIBUTION, fetchPrices } from "../fetchers/coingecko.js";
import { getHistory } from "../lib/db.js";

export async function rateRoutes(app: FastifyInstance): Promise<void> {
  app.get("/rates", async (): Promise<RatesResponse> => getRatesAggregate());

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
