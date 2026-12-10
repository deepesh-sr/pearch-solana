import { Connection, PublicKey } from "@solana/web3.js";
import { getStakePoolAccount } from "@solana/spl-stake-pool";
import type { FetchError, RateSnapshot } from "@pearch/shared";
import { config } from "../config/env.js";
import { getJson } from "../lib/http.js";
import { cached } from "../lib/cache.js";
import { lstApy30dVsSol } from "./coingecko.js";
import { marinadeProtocolRate } from "./marinade.js";

const SOL_MINT = "So11111111111111111111111111111111111111112";
const JITO_POOL = "Jito4APyf642JPZPx3hGc6WWJ8zPKtRbRs4P815Awbb";
const INF_MINT = "5oVNBeEEQvYi1cX3ir8Dx5n1P7pdxydbGF2X4TxVusJm";
const S_CONTROLLER = new PublicKey("5ocnV1qiCgaQR8Jb8xWnVbApfaygJ8tNoZfgPwsgx9kx");
// Pool State PDA, seed "state" (official Infinity docs).
// Verified live Dec 7 = AYhux5gJzCoeoc1PoJ1VxwPDe22RwcvpHviLDD1oCGvW, 240 bytes, version 2.
const [INF_POOL_STATE] = PublicKey.findProgramAddressSync([Buffer.from("state")], S_CONTROLLER);

interface LstDef {
  symbol: string;
  protocol: string;
  mint: string;
  cgId: string;
}

// Mints verified Dec 7 (Sanctum live LST list + Jito/Marinade official docs).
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
  {
    symbol: "INF",
    protocol: "sanctum",
    mint: INF_MINT,
    cgId: "socean-staked-sol", // CoinGecko id verified via /search Dec 7
  },
  {
    symbol: "JupSOL",
    protocol: "jupiter",
    mint: "jupSoLaHXQiZZTSfEWMTRRgpnyFm8f6sZdosWBjx93v",
    cgId: "jupiter-staked-sol",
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

/**
 * INF intrinsic rate = pool total_sol_value / INF supply.
 * Self-verifying decode of PoolStateV2 (official igneous-labs/inf-1.5 layout):
 * 240 bytes, total_sol_value u64 @0, version u8 @12 (=2), lp_token_mint @144..176.
 */
async function infProtocolRate(): Promise<number> {
  return cached("inf:protocol-rate", 5 * 60_000, async () => {
    const conn = new Connection(config.solanaRpcUrl, "confirmed");
    const info = await conn.getAccountInfo(INF_POOL_STATE);
    if (!info) throw new Error("INF pool state account missing");
    if (!info.owner.equals(S_CONTROLLER)) throw new Error("INF pool state owner mismatch");
    const buf = info.data;
    if (buf.length !== 240 || buf[12] !== 2) {
      throw new Error("unexpected INF pool state layout/version — re-verify before trusting");
    }
    if (!new PublicKey(buf.subarray(144, 176)).equals(new PublicKey(INF_MINT))) {
      throw new Error("INF pool lp_token_mint mismatch");
    }
    const totalSolValue = buf.readBigUInt64LE(0);
    const supply = await conn.getTokenSupply(new PublicKey(INF_MINT));
    const amount = BigInt(supply.value.amount);
    if (amount === 0n) throw new Error("INF supply is zero");
    return Number(totalSolValue) / Number(amount); // both 9 decimals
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

const PROTOCOL_RATE: Record<string, () => Promise<number>> = {
  jito: jitoProtocolRate,
  marinade: marinadeProtocolRate,
  sanctum: infProtocolRate,
};

const RPC_SOURCE: Record<string, string> = {
  jito: `rpc stake pool ${JITO_POOL}`,
  marinade: "rpc marinade state (official SDK, msol_price/2^32)",
  sanctum: `rpc infinity pool state ${INF_POOL_STATE.toBase58()} (PoolStateV2 decode)`,
};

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
        const protocolRate = PROTOCOL_RATE[lst.protocol];
        const exchangeRate = protocolRate
          ? await protocolRate().catch((e: unknown) => {
              errors.push({ source: `rpc:${lst.protocol}`, message: String(e) });
              return null;
            })
          : null;
        const sources: string[] = [`jupiter quote (${lst.symbol}->SOL)`];
        if (exchangeRate !== null && RPC_SOURCE[lst.protocol]) {
          sources.unshift(RPC_SOURCE[lst.protocol]);
        }
        if (apy) sources.push("coingecko market_chart 30d");
        rates.push({
          protocol: lst.protocol,
          asset: lst.symbol,
          kind: "lst",
          apy: null, // advertised APY not fetched — realized estimate lives in apy30d
          apy30d: apy?.apy30d ?? null,
          apy7d: apy?.apy7d ?? null,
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
