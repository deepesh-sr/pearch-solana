import { useQuery } from '@tanstack/react-query'
import { apiBase } from './use-opportunities'
import { DEMO_INSIGHTS, DEMO_MARKET } from './demo'
import type { Insight, MarketSnapshot } from './types'

export interface LstPrice {
  id: string
  symbol: string
  name: string
  usd: number
  sol: number | null
}

const LSTS = [
  { id: 'msol', symbol: 'mSOL', name: 'Marinade' },
  { id: 'jito-staked-sol', symbol: 'jitoSOL', name: 'Jito' },
  { id: 'socean-staked-sol', symbol: 'INF', name: 'Sanctum' },
  { id: 'jupiter-staked-sol', symbol: 'JupSOL', name: 'Jupiter' },
]

const PRICE_IDS = ['solana', ...LSTS.map((item) => item.id)]

async function getJson<T>(path: string): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const res = await fetch(`${apiBase()}${path}`, { signal: controller.signal })
    if (!res.ok) throw new Error(`${path} ${res.status}`)
    return (await res.json()) as T
  } finally {
    clearTimeout(timer)
  }
}

interface MarketResponse {
  market: MarketSnapshot
  attribution: string
}

interface InsightsResponse {
  insights: Insight[]
}

interface PricesResponse {
  prices: Record<string, { usd?: number }>
  fetchedAt: string
}

export type MarketStatus = 'live' | 'partial' | 'demo'

export function useMarket() {
  const marketQuery = useQuery({
    queryKey: ['market'],
    queryFn: () => getJson<MarketResponse>('/market'),
    retry: 1,
  })
  const insightsQuery = useQuery({
    queryKey: ['market-insights'],
    queryFn: () => getJson<InsightsResponse>('/insights?coin_id=solana&per_page=4'),
    retry: 1,
  })
  const pricesQuery = useQuery({
    queryKey: ['market-prices'],
    queryFn: () =>
      getJson<PricesResponse>(`/prices?ids=${PRICE_IDS.join(',')}&vs=usd`),
    retry: 1,
  })

  const market = marketQuery.data?.market ?? DEMO_MARKET
  const status: MarketStatus = !marketQuery.data
    ? 'demo'
    : pricesQuery.isError || insightsQuery.isError || !pricesQuery.data || !insightsQuery.data
      ? 'partial'
      : 'live'
  const timestamps = [
    marketQuery.data?.market.updatedAt,
    pricesQuery.data?.fetchedAt,
    insightsQuery.dataUpdatedAt
      ? new Date(insightsQuery.dataUpdatedAt).toISOString()
      : null,
  ].filter((value): value is string => Boolean(value))
  const lastUpdated = timestamps.sort().at(-1) ?? market.updatedAt
  const insights = insightsQuery.data?.insights?.length
    ? insightsQuery.data.insights
    : DEMO_INSIGHTS
  const prices = pricesQuery.data?.prices
  const solUsd = prices?.solana?.usd ?? market.solUsd
  const lsts: LstPrice[] = prices
    ? LSTS.flatMap((item) => {
        const usd = prices[item.id]?.usd
        if (typeof usd !== 'number' || !Number.isFinite(usd)) return []
        return [
          {
            id: item.id,
            symbol: item.symbol,
            name: item.name,
            usd,
            sol: solUsd > 0 ? usd / solUsd : null,
          },
        ]
      })
    : []

  return {
    market,
    insights,
    lsts,
    solUsd,
    status,
    lastUpdated,
    isDemo: status === 'demo',
    isFetching:
      marketQuery.isFetching || insightsQuery.isFetching || pricesQuery.isFetching,
    refetch: () => {
      void marketQuery.refetch()
      void insightsQuery.refetch()
      void pricesQuery.refetch()
    },
  }
}
