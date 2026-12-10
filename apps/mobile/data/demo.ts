import type { MarketSnapshot, Opportunity } from './types'

const now = Date.now()
const iso = (offsetMs: number) => new Date(now + offsetMs).toISOString()
const expiresAt = iso(24 * 60 * 60 * 1000)

export const DEMO_MARKET: MarketSnapshot = {
  solUsd: 60.32,
  solInr: 5584.82,
  change24hPct: -2.64,
  updatedAt: iso(-2 * 60 * 1000),
  // Captured from the live backend on Dec 8, 2026.
  risk30d: {
    volatility30d: 0.7637,
    maxDrawdown30d: -0.3624,
    source: 'coingecko market_chart 30d daily means',
  },
}

export const DEMO_INSIGHTS = [
  {
    title: 'Solana Highlights Post-Quantum Signing Path for Businesses',
    description:
      'Solana offers a quantum-resistant signing path for businesses via Altitude. Falcon-512 has mainnet test functionality, with a March target for backup keys.',
    relatedCoinIds: ['solana'],
    postedAt: iso(-60 * 60 * 1000),
  },
  {
    title: 'Solana Accounts for 11% of WSOP Bahamas Buy-ins',
    description:
      'Solana comprised 11% of total buy-ins at WSOP Bahamas, an increase from 5.3% at WSOP Vegas. This indicates growing adoption in real-world events.',
    relatedCoinIds: ['solana'],
    postedAt: iso(-6 * 60 * 60 * 1000),
  },
]

/** Real numbers from the Dec 8 backend run, used when the API is unreachable. */
export const DEMO_SKR = {
  apy: 14,
  inflationRate: 7.8,
  stakedSkr: 5_210_000_000,
  totalSupplySkr: 10_770_000_000,
  circulatingSupplySkr: 7_470_000_000,
  priceUsd: 0.00889,
  priceInr: 0.8236,
  change24hPct: 6.75,
  updatedAt: iso(-2 * 60 * 1000),
  sources: ['Demo fallback'],
}

const DEMO_BASE: Opportunity[] = [
  {
    id: 'demo-inf-switch',
    kind: 'yield_switch',
    section: 'staking',
    protocol: 'Sanctum',
    asset: 'INF',
    title: 'mSOL → INF',
    subtitle: 'Yield switch · estimate',
    netBps: 137,
    apy: 0.0731,
    compareApy: 0.0364,
    annualizable: true,
    riskTier: 'high',
    risks: ['Contract risk', 'Depeg risk', '94% single-LST concentration'],
    summary:
      'INF is estimated at ~7.31% vs mSOL ~3.64% on a 30-day market basis. INF’s pool is ~94% concentrated in one LST, so the extra yield comes with extra protocol risk. Verify with a live quote and simulation before switching.',
    currentLabel: 'mSOL · 3.64% est.',
    alternativeLabel: 'INF · 7.31% est.',
    actionLabel: 'Switch to INF',
    action: {
      type: 'rotate_lst',
      description: 'Swap mSOL to INF via Jupiter',
      mintIn: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',
      mintOut: '5oVNBeEEQvYi1cX3ir8Dx5n1P7pdxydbGF2X4TxVusJm',
    },
    sources: ['CoinGecko 30d', 'Jupiter quote', 'On-chain INF pool'],
    expiresAt,
    fetchedAt: iso(-2 * 60 * 1000),
  },
  {
    id: 'demo-sol-move',
    kind: 'better_rate',
    section: 'lending',
    protocol: 'MarginFi',
    asset: 'SOL',
    title: 'SOL · Kamino → MarginFi',
    subtitle: 'Better lending rate',
    netBps: 120,
    apy: 0.0454,
    compareApy: 0.0334,
    annualizable: true,
    riskTier: 'medium',
    risks: ['Smaller pool ($0.6M vs $152M)', 'Rate can move'],
    summary:
      'MarginFi pays 1.20% more on SOL right now. Its pool is much smaller than Kamino’s, so higher yield comes with thinner liquidity. Rates float, so the gap can close.',
    currentLabel: 'Kamino · 3.34%',
    alternativeLabel: 'MarginFi · 4.54%',
    actionLabel: 'Move SOL to MarginFi',
    sources: ['Kamino API', 'MarginFi on-chain', 'Trigger rules v1'],
    expiresAt,
    fetchedAt: iso(-2 * 60 * 1000),
  },
  {
    id: 'demo-usdt-move',
    kind: 'better_rate',
    section: 'lending',
    protocol: 'MarginFi',
    asset: 'USDT',
    title: 'USDT · Kamino → MarginFi',
    subtitle: 'Better lending rate',
    netBps: 158,
    apy: 0.0444,
    compareApy: 0.0286,
    annualizable: true,
    riskTier: 'medium',
    risks: ['Smaller pool', 'Depeg risk', 'Rate can move'],
    summary:
      'MarginFi pays 1.58% more on USDT. The pool is smaller and stablecoin rates move with borrowing demand. Check the live quote and simulation before moving.',
    currentLabel: 'Kamino · 2.86%',
    alternativeLabel: 'MarginFi · 4.44%',
    actionLabel: 'Move USDT to MarginFi',
    sources: ['Kamino API', 'MarginFi on-chain', 'Trigger rules v1'],
    expiresAt,
    fetchedAt: iso(-2 * 60 * 1000),
  },
  {
    id: 'demo-usdc-move',
    kind: 'better_rate',
    section: 'lending',
    protocol: 'MarginFi',
    asset: 'USDC',
    title: 'USDC · Kamino → MarginFi',
    subtitle: 'Better lending rate',
    netBps: 94,
    apy: 0.0397,
    compareApy: 0.0304,
    annualizable: true,
    riskTier: 'medium',
    risks: ['Smaller pool', 'Depeg risk', 'Rate can move'],
    summary:
      'MarginFi pays 0.94% more on USDC. Small pool, floating rate. The safe move is to verify the live rate and simulate before signing.',
    currentLabel: 'Kamino · 3.04%',
    alternativeLabel: 'MarginFi · 3.97%',
    actionLabel: 'Move USDC to MarginFi',
    sources: ['Kamino API', 'MarginFi on-chain', 'Trigger rules v1'],
    expiresAt,
    fetchedAt: iso(-2 * 60 * 1000),
  },
  {
    id: 'demo-usdc-drop',
    kind: 'money_alert',
    section: 'lending',
    protocol: 'Kamino',
    asset: 'USDC',
    title: 'Kamino USDC rate fell',
    subtitle: '−70 bps vs 30-day average',
    netBps: -70,
    apy: 0.0304,
    compareApy: 0.0373,
    annualizable: false,
    riskTier: 'low',
    risks: ['Rate can move'],
    summary:
      'If you deposit USDC in Kamino, you now earn about 70 bps less than the last 30-day average. Rates float with borrowing demand. Check alternatives before moving.',
    currentLabel: 'Now · 3.04%',
    alternativeLabel: '30d avg · 3.73%',
    actionLabel: 'Review position',
    sources: ['Kamino daily history', 'Trigger rules v1'],
    expiresAt,
    fetchedAt: iso(-2 * 60 * 1000),
  },
  {
    id: 'demo-usdt-drop',
    kind: 'money_alert',
    section: 'lending',
    protocol: 'Kamino',
    asset: 'USDT',
    title: 'Kamino USDT rate fell',
    subtitle: '−96 bps vs 30-day average',
    netBps: -96,
    apy: 0.0286,
    compareApy: 0.0382,
    annualizable: false,
    riskTier: 'low',
    risks: ['Rate can move', 'Depeg risk'],
    summary:
      'Kamino USDT now pays about 96 bps less than its 30-day average. Rates move with utilization. Check whether another market pays more before withdrawing.',
    currentLabel: 'Now · 2.86%',
    alternativeLabel: '30d avg · 3.82%',
    actionLabel: 'Review position',
    sources: ['Kamino daily history', 'Trigger rules v1'],
    expiresAt,
    fetchedAt: iso(-2 * 60 * 1000),
  },
  {
    id: 'demo-msol-peg',
    kind: 'money_alert',
    section: 'staking',
    protocol: 'Marinade',
    asset: 'mSOL',
    title: 'mSOL below redeem value',
    subtitle: '0.17% peg discount',
    netBps: 17,
    apy: null,
    compareApy: null,
    annualizable: true,
    riskTier: 'low',
    risks: ['Depeg risk', 'Redemption takes time'],
    summary:
      'mSOL is trading 0.17% below its on-chain redeem value. That is a small discount, not free money: redemption takes time and the gap can widen. Verify with a live quote.',
    currentLabel: 'Market · 1.41953 SOL',
    alternativeLabel: 'Redeem · 1.42244 SOL',
    actionLabel: 'See peg details',
    action: {
      type: 'buy_peg_discount',
      description: 'Swap SOL to mSOL via Jupiter',
      mintIn: 'So11111111111111111111111111111111111111112',
      mintOut: 'mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So',
    },
    sources: ['Marinade state', 'Jupiter quote'],
    expiresAt,
    fetchedAt: iso(-2 * 60 * 1000),
  },
]

const DEMO_FROM_TO: Record<
  string,
  Pick<Opportunity, 'fromProtocol' | 'toProtocol' | 'fromAsset' | 'toAsset'>
> = {
  'demo-inf-switch': {
    fromProtocol: 'Marinade',
    toProtocol: 'Sanctum',
    fromAsset: 'mSOL',
    toAsset: 'INF',
  },
  'demo-sol-move': {
    fromProtocol: 'Kamino',
    toProtocol: 'MarginFi',
    fromAsset: 'SOL',
    toAsset: 'SOL',
  },
  'demo-usdt-move': {
    fromProtocol: 'Kamino',
    toProtocol: 'MarginFi',
    fromAsset: 'USDT',
    toAsset: 'USDT',
  },
  'demo-usdc-move': {
    fromProtocol: 'Kamino',
    toProtocol: 'MarginFi',
    fromAsset: 'USDC',
    toAsset: 'USDC',
  },
  'demo-usdc-drop': { fromProtocol: 'Kamino', fromAsset: 'USDC' },
  'demo-usdt-drop': { fromProtocol: 'Kamino', fromAsset: 'USDT' },
  'demo-msol-peg': { fromProtocol: 'Marinade', fromAsset: 'mSOL' },
}

export const DEMO_OPPORTUNITIES: Opportunity[] = DEMO_BASE.map((card) => ({
  ...card,
  ...DEMO_FROM_TO[card.id],
}))
