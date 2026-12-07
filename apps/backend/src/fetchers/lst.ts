import { Connection, PublicKey } from "@solana/web3.js";
import { getStakePoolAccount } from "@solana/spl-stake-pool";
import type { FetchError, RateSnapshot } from "@pearch/shared";
import { config } from "../config/env.js";
import { getJson } from "../lib/http.js";
import { cached } from "../lib/cache.js";
import { lstApy30dVsSol } from "./coingecko.js";

const SOL_MINT = "So11111111111111111111111111111111111111112";
const JITO_POOL = "Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb";

interface LstDef {
  symbol: string;
  protocol: string;
  mint: string;
  cgId: string;
}

// Mints verified Dec 7 (Sanctum live LST list + Jito official docs).
const LSTS: LstDef[] = [
  {
    symbol: "mSOL",
    protocol: "marinade",
    mint: "mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So",
    cgId: "msol",
  },
  {
    symbol: "jitoSOL",
    protocol: "jito",
    mint: "J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn",
    cgId: "jito-staked-sol",
  },
];

/** jitoSOL protocol rate = totalLamports / poolTokenSupply (official SPL stake-pool method). */
async function jitoProtocolRate(): Promise<number> {
  return cached("jito:protocol-rate", 5 * 60_000, async () => {
    const conn = new Connection(config.solanaRpcUrl, "confirmed");
    const pool = await getStakePoolAccount(conn, new PublicKey(JITO_POOL));
    const d = pool.account.data;
    return Number(d.totalLamports.toString()) / Number(d.poolTokenSupply.toString());
  });
}

/** Executable market rate: live Jupiter quote, 1 LST -> SOL. Keyed host when key present, lite fallback. */
async function jupiterMarketRate(mint: string): Promise<number> {
  return cached(`jup:market-rate:${mint}`, 60_000, async () => {
    const host = config.jupiterApiKey ? "https://api.jup.ag" : "https://lite-api.jup.ag";
    const headers = config.jupiterApiKey ? { "x-api-key": config.jupiterApiKey } : undefined;
    const q = await getJson<{ outAmount: string }>(
      `${host}/swap/v1/quote?inputMint=${mint}&outputMint=${SOL_MINT}&amount=1000000000`,
      headers,
    );
    return Number(q.outAmount) / 1e9;
  });
}

export async function fetchLstRates(): Promise<{ rates: RateSnapshot[]; errors: FetchError[] }> {
  const rates: RateSnapshot[] = [];
  const errors: FetchError[] = [];
  await Promise.all(
    LSTS.map(async (lst) => {
      try {
        const [apy, marketRate] = await Promise.all([
          lstApy30dVsSol(lst.cgId).catch((e: unknown) => {
            errors.push({ source: `coingecko:apy30d:${lst.symbol}`, message: String(e) });
            return null;
          }),
          jupiterMarketRate(lst.mint).catch((e: unknown) => {
            errors.push({ source: `jupiter:quote:${lst.symbol}`, message: String(e) });
            return null;
          }),
        ]);
        let exchangeRate: number | null = null;
        const sources: string[] = [`jupiter lite-api quote (${lst.symbol}->SOL)`];
        if (lst.protocol === "jito") {
          exchangeRate = await jitoProtocolRate().catch((e: unknown) => {
            errors.push({ source: "rpc:jito-stake-pool", message: String(e) });
            return null;
          });
          if (exchangeRate !== null) sources.unshift(`rpc stake pool ${JITO_POOL}`);
        }
        if (apy) sources.push("coingecko market_chart 30d");
        rates.push({
          protocol: lst.protocol,
          asset: lst.symbol,
          kind: "lst",
          apy: null, // advertised APY not fetched yet — realized estimate lives in apy30d
          apy30d: apy?.apy30d ?? null,
          apy30dMethod: apy?.method,
          exchangeRate,
          marketRate,
          tvlUsd: null,
          risks: ["contract", "depeg"],
          source: sources.join(" + "),
          fetchedAt: new Date().toISOString(),
          mint: lst.mint,
        });
      } catch (e) {
        errors.push({ source: `lst:${lst.symbol}`, message: String(e) });
      }
    }),
  );
  return { rates, errors };
}
