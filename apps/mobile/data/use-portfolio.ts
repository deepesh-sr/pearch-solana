import { useQuery } from '@tanstack/react-query'
import { apiBase } from './use-opportunities'
import type { WalletPortfolio } from './types'

interface PortfolioResponse {
  portfolio: WalletPortfolio
  attribution: string
}

/** Real wallet value + PnL from CoinGecko onchain endpoints. */
export function usePortfolio(address?: string) {
  return useQuery({
    queryKey: ['portfolio', address],
    enabled: Boolean(address),
    queryFn: async () => {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 12_000)
      try {
        const res = await fetch(`${apiBase()}/wallet/${address}/portfolio`, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`portfolio ${res.status}`)
        return (await res.json()) as PortfolioResponse
      } finally {
        clearTimeout(timer)
      }
    },
    staleTime: 60_000,
    retry: 1,
  })
}
