import { Connection } from "@solana/web3.js";
import { Marinade, MarinadeConfig } from "@marinade.finance/marinade-ts-sdk";
import { config } from "../config/env.js";
import { cached } from "../lib/cache.js";

/**
 * mSOL protocol rate via the official Marinade SDK (read-only, publicKey: null).
 * SDK returns state.msolPrice / 2^32 already — the true mSOL/SOL price.
 * State account (official docs): 8szGkuLTAux9XMgZ2vtY39jVSowEcpBfFfD8hXSEqdGC
 */
export async function marinadeProtocolRate(): Promise<number> {
  return cached("marinade:protocol-rate", 5 * 60_000, async () => {
    const connection = new Connection(config.solanaRpcUrl, "confirmed");
    const marinade = new Marinade(new MarinadeConfig({ connection, publicKey: null }));
    const state = await marinade.getMarinadeState();
    const rate = state.mSolPrice;
    // Sanity guard: mSOL/SOL must be plausible (appreciating from 1.0 since 2021).
    if (!Number.isFinite(rate) || rate < 0.5 || rate > 3) {
      throw new Error(`implausible mSOL protocol rate: ${rate}`);
    }
    return rate;
  });
}
