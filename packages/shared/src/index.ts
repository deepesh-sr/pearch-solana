// Shared data contracts between backend and (future) mobile app.
// See Arc.md §7. Rule: every number carries source + fetchedAt.

export type RiskTag =
  | "depeg"
  | "contract"
  | "lockup"
  | "inflation"
  | "rate-drop"
  | "il";

export type RateKind = "lending" | "lst" | "skr";

export interface RateSnapshot {
  protocol: string;
  asset: string;
  kind: RateKind;
  /** Live supply APY as a fraction (0.045 = 4.5%). null = not available from protocol. */
  apy: number | null;
  /** Realized/estimated 30-day annualized yield, fraction. Method in apy30dMethod. */
  apy30d: number | null;
  apy30dMethod?: string;
  /** LST: protocol exchange rate (SOL per token), when readable on-chain. */
  exchangeRate: number | null;
  /** LST: executable market rate from a live Jupiter quote (SOL per token). */
  marketRate?: number | null;
  tvlUsd: number | null;
  risks: RiskTag[];
  source: string;
  fetchedAt: string;
  market?: string;
  mint?: string;
}

export interface FetchError {
  source: string;
  message: string;
}

export interface RatesResponse {
  count: number;
  fetchedAt: string;
  rates: RateSnapshot[];
  errors: FetchError[];
  attribution: string;
  notes: string[];
}
