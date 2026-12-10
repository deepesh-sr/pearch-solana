import Constants from 'expo-constants'
import { Platform } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { FeedRaw, Opportunity, RateRaw } from './types'
import { DEMO_INSIGHTS, DEMO_MARKET, DEMO_OPPORTUNITIES, DEMO_SKR } from './demo'
import type { RiskTier, SectionKey } from '@/theme/tokens'
import { formatPct } from '@/utils/format'

export function apiBase(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL
  if (Platform.OS === 'web') return 'http://localhost:8080'
  const devHost = Constants.expoConfig?.hostUri?.split(':')[0]
  // Android emulator reaches the host machine at 10.0.2.2.
  // Expo often reports `localhost` for the dev server; never use that for the backend.
  const host = devHost && devHost !== 'localhost' && devHost !== '127.0.0.1' ? devHost : '10.0.2.2'
  return `http://${host}:8080`
}

const LENDING = new Set(['kamino', 'marginfi', 'jupiterlend'])
const STAKING = new Set(['marinade', 'jito', 'sanctum', 'jupiter'])

const PROTOCOL_NAMES: Record<string, string> = {
  kamino: 'Kamino',
  marginfi: 'MarginFi',
  marinade: 'Marinade',
  jito: 'Jito',
  sanctum: 'Sanctum',
  jupiter: 'Jupiter',
  jupiterlend: 'Jupiter Lend',
}

function protocolName(protocol: string | undefined): string {
  if (!protocol) return ''
  return PROTOCOL_NAMES[protocol] ?? protocol
}

function sectionFor(protocol: string | undefined): SectionKey {
  if (!protocol) return 'lending'
  if (LENDING.has(protocol)) return 'lending'
  if (STAKING.has(protocol)) return 'staking'
  return 'lp'
}

function riskTierFor(card: FeedRaw['cards'][number]): RiskTier {
  const protocols = [card.current?.protocol, card.alternative?.protocol].filter(Boolean)
  if (protocols.includes('sanctum')) return 'high'
  const tvls = [card.current?.tvlUsd, card.alternative?.tvlUsd].filter(
    (tvl): tvl is number => typeof tvl === 'number',
  )
  const smallest = tvls.length ? Math.min(...tvls) : null
  if (smallest !== null && smallest < 1_000_000) return 'medium'
  return 'low'
}

function summaryFor(card: FeedRaw['cards'][number]): string {
  return (card.summary ?? '').replace(
    /\b(kamino|marginfi|marinade|jito|sanctum)\b/gi,
    (match) => protocolName(match.toLowerCase()),
  )
}

function friendlySource(source: string): string {
  const s = source.toLowerCase()
  if (s.includes('coingecko')) return 'CoinGecko'
  if (s.includes('kamino.finance')) return 'Kamino API'
  if (s.includes('p0-ts-sdk') || s.includes('marginfi')) return 'MarginFi on-chain'
  if (s.includes('jupiter lend')) return 'Jupiter Lend API'
  if (s.includes('jupiter')) return 'Jupiter quote'
  if (s.includes('marinade state')) return 'Marinade state'
  if (s.includes('stake pool') || s.includes('infinity pool') || s.includes('rpc')) return 'Solana on-chain'
  if (s.includes('pearch trigger')) return 'Pearch rules'
  if (s.includes('daily history')) return 'Kamino history'
  return source.split('?')[0].slice(0, 40)
}

function friendlySources(sources: string[]): string[] {
  return [...new Set(sources.map(friendlySource))]
}

function riskLabel(tag: string): string {
  switch (tag) {
    case 'depeg':
      return 'Depeg risk'
    case 'contract':
      return 'Contract risk'
    case 'lockup':
      return 'Lockup'
    case 'inflation':
      return 'Inflation-paid'
    case 'rate-drop':
      return 'Rate can drop'
    case 'il':
      return 'Impermanent loss'
    default:
      return tag
  }
}

function titleFor(card: FeedRaw['cards'][number]): string {
  if (card.kind === 'better_rate') {
    const asset = card.alternative?.asset ?? card.current?.asset ?? ''
    return `${asset} · ${protocolName(card.current?.protocol)} → ${protocolName(card.alternative?.protocol)}`
  }
  if (card.kind === 'yield_switch') {
    return `${card.current?.asset ?? 'LST'} → ${card.alternative?.asset ?? 'LST'}`
  }
  if (card.ruleKey.startsWith('peg')) {
    return `${card.current?.asset ?? 'LST'} below redeem value`
  }
  return `${protocolName(card.current?.protocol)} ${card.current?.asset ?? ''} rate fell`
}

function subtitleFor(card: FeedRaw['cards'][number]): string {
  const bps = card.netGainAfterFeesBps
  if (card.kind === 'better_rate') return 'Better lending rate'
  if (card.kind === 'yield_switch') return 'Yield switch · estimate'
  if (card.ruleKey.startsWith('peg')) return bps ? `${(bps / 100).toFixed(2)}% peg discount` : 'Peg discount'
  return bps ? `${bps} bps vs 30-day average` : 'Rate changed'
}

function isRateSpike(card: FeedRaw['cards'][number]): boolean {
  if (card.kind !== 'better_rate') return false
  const live = card.alternative?.apy
  const avg = card.alternative?.apy30d
  return (
    typeof live === 'number' &&
    typeof avg === 'number' &&
    avg > 0 &&
    live > avg * 1.8 &&
    live - avg > 0.015
  )
}

function labelFor(rate: RateRaw | null, fallback: string): string {
  if (!rate) return fallback
  if (rate.kind === 'lst' && rate.marketRate && rate.exchangeRate) {
    return `Market · ${rate.marketRate.toFixed(5)} SOL`
  }
  return `${protocolName(rate.protocol)} · ${formatPct(rate.apy)}`
}

export function mapFeedCard(card: FeedRaw['cards'][number]): Opportunity {
  const current = card.current
  const alternative = card.alternative
  const isPeg = card.ruleKey.startsWith('peg')
  const isRateDrop = card.kind === 'money_alert' && !isPeg
  const derivedDrop =
    isRateDrop && current?.apy30d !== null && current?.apy30d !== undefined && current?.apy !== null
      ? Math.round((current.apy - current.apy30d) * 10_000)
      : null
  const spike = isRateSpike(card)
  return {
    id: card.id,
    kind: card.kind,
    section: sectionFor(alternative?.protocol ?? current?.protocol),
    protocol: protocolName(alternative?.protocol ?? current?.protocol) || 'Solana',
    asset: alternative?.asset ?? current?.asset ?? 'SOL',
    fromProtocol: protocolName(current?.protocol) || undefined,
    toProtocol: protocolName(alternative?.protocol) || undefined,
    fromAsset: current?.asset ?? undefined,
    toAsset: alternative?.asset ?? undefined,
    title: titleFor(card),
    subtitle: subtitleFor(card),
    netBps: card.netGainAfterFeesBps ?? derivedDrop,
    apy: alternative?.apy ?? current?.apy ?? null,
    compareApy: isRateDrop ? current?.apy30d ?? null : current?.apy ?? null,
    annualizable: !isRateDrop,
    riskTier: spike ? 'high' : riskTierFor(card),
    risks: [
      ...(card.risks ?? []).map(riskLabel),
      ...(spike ? ['Temporary rate spike'] : []),
    ],
    riskMetrics: card.riskMetrics,
    summary: summaryFor(card),
    currentLabel: labelFor(current, 'Now'),
    alternativeLabel: labelFor(alternative, 'Alternative'),
    actionLabel: isRateDrop ? 'Review position' : `Move ${alternative?.asset ?? current?.asset ?? ''}`,
    action: card.action,
    sources: friendlySources(card.sources ?? []),
    expiresAt: card.expiresAt,
    fetchedAt: current?.fetchedAt ?? new Date().toISOString(),
  }
}

export function useOpportunities() {
  const query = useQuery({
    queryKey: ['feed'],
    queryFn: async () => {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 8000)
      try {
        const res = await fetch(`${apiBase()}/feed`, { signal: controller.signal })
        if (!res.ok) throw new Error(`feed ${res.status}`)
        return (await res.json()) as FeedRaw
      } finally {
        clearTimeout(timer)
      }
    },
    retry: 1,
  })

  const live = query.data?.cards?.map(mapFeedCard) ?? []
  const cards = live.length ? live : DEMO_OPPORTUNITIES
  return {
    cards,
    market: query.data?.market ?? DEMO_MARKET,
    insights: query.data?.insights?.length ? query.data.insights : DEMO_INSIGHTS,
    skr: query.data?.skr ?? DEMO_SKR,
    isDemo: live.length === 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    refetch: query.refetch,
    checkedAt: query.dataUpdatedAt ? new Date(query.dataUpdatedAt).toISOString() : cards[0]?.fetchedAt,
  }
}
