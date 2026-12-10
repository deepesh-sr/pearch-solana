import type { RiskTier, SectionKey } from '@/theme/tokens'

export type OpportunityKind = 'better_rate' | 'money_alert' | 'yield_switch'

export interface RiskMetrics {
  volatility30d: number | null
  maxDrawdown30d: number | null
  source: string
}

export interface Insight {
  title: string
  description: string
  relatedCoinIds: string[]
  postedAt: string
}

export interface MarketSnapshot {
  solUsd: number
  solInr: number
  change24hPct: number
  updatedAt: string
  risk30d?: RiskMetrics | null
}

export interface SkrStaking {
  apy: number | null
  inflationRate: number | null
  stakedSkr: number | null
  totalSupplySkr: number | null
  circulatingSupplySkr: number | null
  priceUsd: number | null
  priceInr: number | null
  change24hPct: number | null
  updatedAt: string
  sources: string[]
}

export interface Opportunity {
  id: string
  kind: OpportunityKind
  section: SectionKey
  protocol: string
  asset: string
  fromProtocol?: string
  toProtocol?: string
  fromAsset?: string
  toAsset?: string
  title: string
  subtitle: string
  /** Net gain in basis points after fees; negative for a rate drop. */
  netBps: number | null
  /** Alternative/current APY as a fraction (0.0454 = 4.54%). */
  apy: number | null
  compareApy: number | null
  /** False for "your rate fell" alerts (not a yearly gain). */
  annualizable: boolean
  riskTier: RiskTier
  risks: string[]
  riskMetrics?: RiskMetrics
  summary: string
  currentLabel: string
  alternativeLabel: string
  actionLabel: string
  action?: CardAction
  sources: string[]
  expiresAt: string
  fetchedAt: string
}

export interface CardAction {
  type: 'move_lending' | 'rotate_lst' | 'buy_peg_discount' | 'info'
  description: string
  fromProtocol?: string
  toProtocol?: string
  asset?: string
  mintIn?: string
  mintOut?: string
}

export interface FeedRaw {
  cards: {
    id: string
    kind: OpportunityKind
    ruleKey: string
    title: string
    summary: string
    current: RateRaw | null
    alternative: RateRaw | null
    netGainAfterFeesBps: number | null
    risks: string[]
    riskMetrics?: RiskMetrics
    action?: CardAction
    sources: string[]
    createdAt: string
    expiresAt: string
  }[]
  market?: MarketSnapshot
  insights?: Insight[]
  skr?: SkrStaking
  fetchedAt?: string
}

export interface RateRaw {
  protocol: string
  asset: string
  kind: 'lending' | 'lst' | 'skr'
  apy: number | null
  apy30d: number | null
  exchangeRate: number | null
  marketRate?: number | null
  tvlUsd: number | null
  risks: string[]
  source: string
  fetchedAt: string
}

export interface WalletHolding {
  symbol: string
  name: string
  balance: number
  priceUsd: number
  valueUsd: number
  change24hPct: number | null
}

export interface WalletPortfolio {
  address: string
  totalValueUsd: number
  totalValueInr: number
  holdingsCount: number
  pnl: {
    realizedUsd: number
    unrealizedUsd: number
  } | null
  topHoldings: WalletHolding[]
  updatedAt: string
  attribution: string
}
