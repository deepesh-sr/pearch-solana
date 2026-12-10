import type { FastifyInstance } from "fastify";
import { Connection, PublicKey } from "@solana/web3.js";
import { config } from "../config/env.js";
import { fetchPrices } from "../fetchers/coingecko.js";

const SOL_MINT = "So11111111111111111111111111111111111111112";
const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

interface MintMeta {
  cgId: string;
  decimals: number;
  symbol: string;
}

const MINT_META: Record<string, MintMeta> = {
  [SOL_MINT]: { cgId: "solana", decimals: 9, symbol: "SOL" },
  [USDC_MINT]: { cgId: "usd-coin", decimals: 6, symbol: "USDC" },
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: { cgId: "tether", decimals: 6, symbol: "USDT" },
  mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So: { cgId: "msol", decimals: 9, symbol: "mSOL" },
  J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn: {
    cgId: "jito-staked-sol",
    decimals: 9,
    symbol: "jitoSOL",
  },
  "5oVNBeEEQvYi1cX3ir8Dx5n1P7pdxydbGF2X4TxVusJm": {
    cgId: "socean-staked-sol",
    decimals: 9,
    symbol: "INF",
  },
};

interface JupiterOrder {
  inAmount: string;
  outAmount: string;
  priceImpactPct?: string;
  priceImpact?: number;
  feeBps?: number;
  platformFee?: unknown;
  signatureFeeLamports?: number;
  prioritizationFeeLamports?: number | unknown;
  router?: string;
  transaction?: string;
  requestId?: string;
  lastValidBlockHeight?: number;
  error?: string;
  errorCode?: string;
}

async function mintPriceUsd(mint: string): Promise<number> {
  const meta = MINT_META[mint];
  if (!meta) throw new Error("unsupported mint");
  const prices = await fetchPrices([meta.cgId], ["usd"]);
  const price = prices[meta.cgId]?.usd;
  if (!price || price <= 0) throw new Error(`no price for ${meta.symbol}`);
  return price;
}

async function jupiterOrder(params: {
  inputMint: string;
  outputMint: string;
  amount: number;
  taker: string;
  slippageBps: number;
}): Promise<JupiterOrder> {
  if (!config.jupiterApiKey) throw new Error("Jupiter API key missing on backend");
  const q = new URLSearchParams({
    inputMint: params.inputMint,
    outputMint: params.outputMint,
    amount: String(params.amount),
    taker: params.taker,
    slippageBps: String(params.slippageBps),
  });
  const res = await fetch(`https://api.jup.ag/swap/v2/order?${q.toString()}`, {
    headers: { accept: "application/json", "x-api-key": config.jupiterApiKey },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let detail = text;
    try {
      const parsed = JSON.parse(text) as { error?: string };
      if (parsed.error) detail = parsed.error;
    } catch {
      // keep the raw text
    }
    throw new Error(`Jupiter: ${detail || `HTTP ${res.status}`}`);
  }
  return (await res.json()) as JupiterOrder;
}

interface TokenBalance {
  accountIndex: number;
  mint: string;
  owner?: string;
  uiTokenAmount: { amount: string; decimals: number; uiAmount: number | null };
}

interface SimulationValue {
  err: unknown;
  logs?: string[];
  unitsConsumed?: number;
  preTokenBalances?: TokenBalance[];
  postTokenBalances?: TokenBalance[];
  preBalances?: number[];
  postBalances?: number[];
}

async function simulate(transaction: string, userPublicKey: string) {
  const res = await fetch(config.solanaRpcUrl, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "simulateTransaction",
      params: [
        transaction,
        {
          encoding: "base64",
          sigVerify: false,
          replaceRecentBlockhash: true,
          commitment: "confirmed",
        },
      ],
    }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`RPC simulate HTTP ${res.status}`);
  const json = (await res.json()) as {
    error?: { message?: string };
    result?: { value?: SimulationValue };
  };
  if (json.error) throw new Error(json.error.message ?? "simulation failed");
  const value = json.result?.value;
  if (!value) throw new Error("simulation returned no value");

  const sums = new Map<
    string,
    { before: bigint; after: bigint; decimals: number; symbol: string }
  >();
  const add = (balances: TokenBalance[] | undefined, side: "before" | "after") => {
    for (const balance of balances ?? []) {
      if (balance.owner !== userPublicKey) continue;
      const meta = MINT_META[balance.mint];
      const cur = sums.get(balance.mint) ?? {
        before: 0n,
        after: 0n,
        decimals: balance.uiTokenAmount.decimals,
        symbol: meta?.symbol ?? balance.mint.slice(0, 4),
      };
      const amount = BigInt(balance.uiTokenAmount.amount);
      if (side === "before") cur.before += amount;
      else cur.after += amount;
      sums.set(balance.mint, cur);
    }
  };
  add(value.preTokenBalances, "before");
  add(value.postTokenBalances, "after");

  const balanceDiffs = [...sums.entries()]
    .map(([mint, s]) => {
      const delta = s.after - s.before;
      const scale = 10 ** s.decimals;
      return {
        mint,
        symbol: s.symbol,
        before: Number(s.before) / scale,
        after: Number(s.after) / scale,
        delta: Number(delta) / scale,
      };
    })
    .filter((d) => Math.abs(d.delta) > 0);

  const beforeSol = (value.preBalances?.[0] ?? 0) / 1e9;
  const afterSol = (value.postBalances?.[0] ?? 0) / 1e9;

  return {
    ok: value.err === null || value.err === undefined,
    error: value.err ? JSON.stringify(value.err) : null,
    unitsConsumed: value.unitsConsumed ?? null,
    balanceDiffs,
    nativeSol: { before: beforeSol, after: afterSol, delta: afterSol - beforeSol },
    logs: value.logs?.slice(-6) ?? [],
    simulatedAt: new Date().toISOString(),
  };
}

const connection = new Connection(config.solanaRpcUrl, "confirmed");

async function fundingError(params: {
  userPublicKey: string;
  inputMint: string;
  amountUi: number;
  symbol: string;
}): Promise<string | null> {
  const owner = new PublicKey(params.userPublicKey);
  const solLamports = await connection.getBalance(owner);
  if (solLamports < 1_000_000) {
    return `You need at least 0.001 SOL for the network fee. Your wallet has ${(solLamports / 1e9).toFixed(4)} SOL.`;
  }
  if (params.inputMint === SOL_MINT) {
    if (solLamports < params.amountUi * 1e9 + 1_000_000) {
      return `Not enough SOL. This swap needs ${params.amountUi.toFixed(4)} SOL plus a network fee.`;
    }
    return null;
  }
  const accounts = await connection.getParsedTokenAccountsByOwner(owner, {
    mint: new PublicKey(params.inputMint),
  });
  const balance = accounts.value.reduce(
    (sum, account) => sum + Number(account.account.data.parsed.info.tokenAmount.uiAmount ?? 0),
    0,
  );
  if (balance + 1e-9 < params.amountUi) {
    return `You have ${balance.toFixed(2)} ${params.symbol}. This swap needs ${params.amountUi.toFixed(2)} ${params.symbol}. Add more ${params.symbol} or choose a smaller notional.`;
  }
  return null;
}

export async function txRoutes(app: FastifyInstance): Promise<void> {
  app.post("/tx/build", async (req, reply) => {
    const body = req.body as {
      userPublicKey?: string;
      inputMint?: string;
      outputMint?: string;
      amountUsd?: number;
      slippageBps?: number;
      checkFunds?: boolean;
    };
    const { userPublicKey, inputMint, outputMint } = body;
    const amountUsd = Number(body.amountUsd);
    if (!userPublicKey || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(userPublicKey)) {
      return reply.code(400).send({ error: "valid userPublicKey required" });
    }
    if (!inputMint || !outputMint || !MINT_META[inputMint] || !MINT_META[outputMint]) {
      return reply.code(400).send({ error: "unsupported inputMint or outputMint" });
    }
    if (!Number.isFinite(amountUsd) || amountUsd < 1 || amountUsd > 1_000_000) {
      return reply.code(400).send({ error: "amountUsd must be between 1 and 1,000,000" });
    }
    const slippageBps = Math.min(Math.max(Number(body.slippageBps ?? 50), 1), 500);
    const inputMeta = MINT_META[inputMint];
    const outputMeta = MINT_META[outputMint];
    try {
      const price = await mintPriceUsd(inputMint);
      const amount = Math.floor((amountUsd / price) * 10 ** inputMeta.decimals);
      if (amount < 1) return reply.code(400).send({ error: "amount too small for this token" });
      if (body.checkFunds) {
        const error = await fundingError({
          userPublicKey,
          inputMint,
          amountUi: amount / 10 ** inputMeta.decimals,
          symbol: inputMeta.symbol,
        }).catch(() => null);
        if (error) return reply.code(400).send({ error });
      }
      const order = await jupiterOrder({
        inputMint,
        outputMint,
        amount,
        taker: userPublicKey,
        slippageBps,
      });
      if (!order.transaction || order.error) {
        return reply.code(502).send({ error: order.error ?? "Jupiter returned no transaction" });
      }
      return {
        inputMint,
        outputMint,
        inputSymbol: inputMeta.symbol,
        outputSymbol: outputMeta.symbol,
        inputDecimals: inputMeta.decimals,
        outputDecimals: outputMeta.decimals,
        amountUsd,
        inAmount: order.inAmount,
        outAmount: order.outAmount,
        inAmountUi: Number(order.inAmount) / 10 ** inputMeta.decimals,
        outAmountUi: Number(order.outAmount) / 10 ** outputMeta.decimals,
        priceImpactPct: order.priceImpactPct ?? String(order.priceImpact ?? 0),
        feeBps: order.feeBps ?? 0,
        signatureFeeLamports: Number(order.signatureFeeLamports ?? 0),
        prioritizationFeeLamports: Number(order.prioritizationFeeLamports ?? 0),
        router: order.router ?? "metis",
        requestId: order.requestId ?? null,
        lastValidBlockHeight: order.lastValidBlockHeight ?? null,
        transaction: order.transaction,
        builtAt: new Date().toISOString(),
      };
    } catch (e) {
      return reply.code(502).send({ error: String(e) });
    }
  });

  app.post("/tx/receipt", async (req, reply) => {
    const body = req.body as {
      userPublicKey?: string;
      outputMint?: string;
      sinceMs?: number;
    };
    const userPublicKey = body.userPublicKey;
    const outputMint = body.outputMint ?? "";
    if (!userPublicKey || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(userPublicKey)) {
      return reply.code(400).send({ error: "valid userPublicKey required" });
    }
    if (!MINT_META[outputMint]) {
      return reply.code(400).send({ error: "unsupported outputMint" });
    }
    const sinceMs = Number.isFinite(Number(body.sinceMs))
      ? Number(body.sinceMs)
      : Date.now() - 180_000;
    try {
      const owner = new PublicKey(userPublicKey);
      // If the wallet closes before returning the signature, the swap may still
      // have landed. Look at recent transactions so the app can tell the truth.
      const recent = await connection.getSignaturesForAddress(owner, { limit: 12 }, "confirmed");
      for (const info of recent) {
        if (info.err) continue;
        const blockMs = (info.blockTime ?? 0) * 1000;
        if (blockMs && blockMs < sinceMs - 30_000) continue;
        const tx = await connection.getParsedTransaction(info.signature, {
          maxSupportedTransactionVersion: 0,
          commitment: "confirmed",
        });
        const meta = tx?.meta;
        if (!meta) continue;
        const sum = (list: typeof meta.preTokenBalances, mint: string): number => {
          let total = 0;
          for (const balance of list ?? []) {
            if (balance.owner !== userPublicKey) continue;
            if (balance.mint !== mint) continue;
            total += Number(balance.uiTokenAmount.amount) / 10 ** balance.uiTokenAmount.decimals;
          }
          return total;
        };
        const outDelta =
          sum(meta.postTokenBalances, outputMint) - sum(meta.preTokenBalances, outputMint);
        if (Math.abs(outDelta) <= 0) continue;
        return {
          found: true,
          signature: info.signature,
          slot: info.slot,
          blockTime: info.blockTime ?? null,
          outputMint,
          outputSymbol: MINT_META[outputMint].symbol,
          outputDelta: outDelta,
        };
      }
      return { found: false };
    } catch (e) {
      return reply.code(502).send({ error: String(e) });
    }
  });

  app.post("/tx/simulate", async (req, reply) => {
    const body = req.body as { transaction?: string; userPublicKey?: string };
    if (!body.transaction || body.transaction.length < 100) {
      return reply.code(400).send({ error: "base64 transaction required" });
    }
    if (!body.userPublicKey || !/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(body.userPublicKey)) {
      return reply.code(400).send({ error: "valid userPublicKey required" });
    }
    try {
      return await simulate(body.transaction, body.userPublicKey);
    } catch (e) {
      return reply.code(502).send({ error: String(e) });
    }
  });
}
