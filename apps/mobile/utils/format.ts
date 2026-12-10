/**
 * USD formatting for the USDC base. 4720 -> $4,720 · 124000 -> $124,000
 */
export function formatUsd(
  value: number,
  options: { compact?: boolean; decimals?: number } = {},
): string {
  const decimals = options.decimals ?? 0
  const factor = 10 ** decimals
  const abs = Math.round(Math.abs(value) * factor) / factor
  const sign = value < 0 ? '-' : ''
  if (options.compact) {
    if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(1)}B`
    if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`
    if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}k`
  }
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`
}

/** Small yield amounts: never show a misleading $0. */
export function formatGainUsd(value: number): string {
  const abs = Math.abs(value)
  if (abs > 0 && abs < 0.01) return `${value < 0 ? '-' : ''}<$0.01`
  if (abs < 1) return `${value < 0 ? '-' : ''}$${abs.toFixed(2)}`
  return formatUsd(value)
}

/** Kept for older data; UI uses USD/USDC. */

export function formatBps(bps: number | null): string {
  if (bps === null || Number.isNaN(bps)) return '-'
  const sign = bps > 0 ? '+' : ''
  return `${sign}${Math.round(bps)} bps`
}

export function formatPct(apy: number | null | undefined): string {
  if (apy === null || apy === undefined) return '-'
  return `${(apy * 100).toFixed(2)}%`
}

export function formatAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`
}

export function timeAgo(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000))
  if (minutes < 1) return 'just now'
  if (minutes === 1) return '1 min ago'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  return `${hours}h ago`
}
