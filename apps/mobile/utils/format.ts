/**
 * Indian-format currency without relying on full Intl support in Hermes.
 * 4720 -> ₹4,720 · 124000 -> ₹1,24,000
 */
export function formatInr(value: number, options: { compact?: boolean } = {}): string {
  const rounded = Math.round(value)
  if (options.compact) {
    if (Math.abs(rounded) >= 1_00_00_000) return `₹${(rounded / 1_00_00_000).toFixed(1)}Cr`
    if (Math.abs(rounded) >= 1_00_000) return `₹${(rounded / 1_00_000).toFixed(1)}L`
    if (Math.abs(rounded) >= 1_000) return `₹${(rounded / 1_000).toFixed(1)}k`
  }
  const sign = rounded < 0 ? '-' : ''
  const digits = Math.abs(rounded).toString()
  if (digits.length <= 3) return `${sign}₹${digits}`
  const last3 = digits.slice(-3)
  const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')
  return `${sign}₹${rest},${last3}`
}

export function formatBps(bps: number | null): string {
  if (bps === null || Number.isNaN(bps)) return '—'
  const sign = bps > 0 ? '+' : ''
  return `${sign}${Math.round(bps)} bps`
}

export function formatPct(apy: number | null | undefined): string {
  if (apy === null || apy === undefined) return '—'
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
