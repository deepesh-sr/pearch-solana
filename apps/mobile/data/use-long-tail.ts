import { useQuery } from '@tanstack/react-query'
import { apiBase } from './use-opportunities'

export type LongTailLane = 'rwa' | 'tbill' | 'credit'

export interface LongTailCoin {
  id: string
  symbol: string
  name: string
  image: string | null
  priceUsd: number | null
  change24hPct: number | null
  change7dPct: number | null
  marketCapUsd: number | null
  volumeUsd: number | null
}

interface LongTailResponse {
  lane: LongTailLane
  count: number
  coins: LongTailCoin[]
  updatedAt: string
  attribution: string
}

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

export function useLongTail(lane: LongTailLane) {
  const query = useQuery({
    queryKey: ['longtail', lane],
    queryFn: () => getJson<LongTailResponse>(`/longtail?lane=${lane}&per_page=6`),
    retry: 1,
  })
  return {
    coins: query.data?.coins ?? [],
    updatedAt: query.data?.updatedAt ?? null,
    isFetching: query.isFetching,
    isError: query.isError,
  }
}
