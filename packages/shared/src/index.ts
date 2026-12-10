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
  /** Realized/estimated 7-day annualized yield for rotation stability. */
  apy7d?: number | null;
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

export interface Insight {
  title: string;
  description: string;
  relatedCoinIds: string[];
  postedAt: string;
}

export interface MarketSnapshot {
  solUsd: number;
  solInr: number;
  change24hPct: number;
  updatedAt: string;
  risk30d?: RiskMetrics | null;
}

export interface SkrStaking {
  apy: number | null;
  inflationRate: number | null;
  stakedSkr: number | null;
  totalSupplySkr: number | null;
  circulatingSupplySkr: number | null;
  priceUsd: number | null;
  priceInr: number | null;
  change24hPct: number | null;
  updatedAt: string;
  sources: string[];
}

export interface RiskMetrics {
  volatility30d: number | null;
  maxDrawdown30d: number | null;
  source: string;
}

export interface RatesResponse {
  count: number;
  fetchedAt: string;
  rates: RateSnapshot[];
  errors: FetchError[];
  attribution: string;
  notes: string[];
}

export const CARD_KINDS = {
  betterRate: "better_rate",
  moneyAlert: "money_alert",
  yieldSwitch: "yield_switch",
} as const;

export type CardKind = (typeof CARD_KINDS)[keyof typeof CARD_KINDS];

export interface CardAction {
  type: "move_lending" | "rotate_lst" | "buy_peg_discount" | "info";
  description: string;
  fromProtocol?: string;
  toProtocol?: string;
  asset?: string;
  mintIn?: string;
  mintOut?: string;
}

export interface OpportunityCard {
  id: string;
  /** null = market-wide card (no wallet connected yet). */
  wallet: string | null;
  kind: CardKind;
  ruleKey: string;
  title: string;
  summary: string;
  current: RateSnapshot | null;
  alternative: RateSnapshot | null;
  netGainAfterFeesBps: number | null;
  risks: RiskTag[];
  riskMetrics?: RiskMetrics;
  sources: string[];
  action: CardAction;
  createdAt: string;
  expiresAt: string;
}

export interface FeedResponse {
  count: number;
  cards: OpportunityCard[];
  attribution: string;
  market?: MarketSnapshot;
  insights?: Insight[];
  skr?: SkrStaking;
}

export interface WalletHolding {
  symbol: string;
  name: string;
  balance: number;
  priceUsd: number;
  valueUsd: number;
  change24hPct: number | null;
}

export interface WalletPortfolio {
  address: string;
  totalValueUsd: number;
  totalValueInr: number;
  holdingsCount: number;
  pnl: {
    realizedUsd: number;
    unrealizedUsd: number;
  } | null;
  topHoldings: WalletHolding[];
  updatedAt: string;
  attribution: string;
}
