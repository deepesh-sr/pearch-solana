import { Ionicons } from '@expo/vector-icons'
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native'
import { SolidCard } from '@/components/ui/solid-card'
import { fonts, riskColorOnCard, riskStyles, sections } from '@/theme/tokens'
import type { Opportunity } from '@/data/types'
import { formatBps, formatGainUsd, formatPct, formatUsd } from '@/utils/format'

interface SolidHeroCardProps {
  card: Opportunity
  notional: number
  kicker: string
  onPress: () => void
  onPreview: () => void
}

function netYearFor(card: Opportunity, notional: number): number {
  return (notional * (card.netBps ?? 0)) / 10_000
}

export function SolidHeroCard({ card, notional, kicker, onPress, onPreview }: SolidHeroCardProps) {
  const palette = sections[card.section]
  const risk = riskStyles[card.riskTier]
  const riskColor = riskColorOnCard(card.riskTier)
  const netYear = netYearFor(card, notional)
  const isLoss = !card.annualizable || (card.netBps ?? 0) < 0
  const hasPreview = Boolean(card.action?.mintIn && card.action?.mintOut)
  const amountText = isLoss ? formatBps(card.netBps) : formatGainUsd(netYear)
  const pegMatch = card.subtitle.match(/([\d.]+%)/)
  const isPeg =
    card.subtitle.toLowerCase().includes('peg') ||
    card.title.toLowerCase().includes('redeem value')
  const bpsText =
    card.netBps === null ? '-' : `${card.netBps > 0 ? '+' : ''}${Math.round(card.netBps)}`
  const badgeValue =
    card.apy !== null
      ? formatPct(card.apy)
      : isPeg
        ? pegMatch?.[1] ?? bpsText
        : card.kind === 'yield_switch'
          ? bpsText
          : '-'
  const badgeLabel =
    card.apy !== null
      ? isLoss
        ? 'now'
        : 'APY'
      : isPeg
        ? pegMatch
          ? 'DISC'
          : 'BPS'
        : card.kind === 'yield_switch'
          ? 'BPS'
          : 'DISC'

  const description =
    card.kind === 'better_rate'
      ? `Move ${formatUsd(notional)} from ${card.fromProtocol ?? 'your pool'} to ${card.toProtocol ?? card.protocol} to earn about ${formatGainUsd(Math.abs(netYear))}/year more.`
      : card.kind === 'yield_switch'
        ? `Swap ${formatUsd(notional)} from ${card.fromAsset ?? 'one LST'} to ${card.toAsset ?? card.asset} to earn about ${formatGainUsd(Math.abs(netYear))}/year more.`
        : isPeg
          ? `Buy ${card.asset} at ${badgeValue} below redeem value. Redemption can take time.`
          : card.kind === 'money_alert'
            ? `${card.protocol} ${card.asset} is ${Math.abs(card.netBps ?? 0)} bps below its 30-day average.`
            : card.summary

  const openPreview = (event: GestureResponderEvent) => {
    event.stopPropagation?.()
    onPreview()
  }

  return (
    <SolidCard onPress={onPress} section={card.section} style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, { backgroundColor: palette.solidSoft, borderColor: palette.solidBorder }]}>
          <Ionicons color={palette.solidText} name={palette.icon} size={16} />
        </View>
        <Text numberOfLines={1} style={[styles.kicker, { color: palette.solidMuted }]}>
          {kicker}
        </Text>
        <View style={styles.spacer} />
        <View style={[styles.riskChip, { backgroundColor: palette.solidSoft, borderColor: palette.solidBorder }]}>
          <Ionicons color={riskColor} name={risk.icon} size={12} />
          <Text style={[styles.riskText, { color: riskColor }]}>{risk.label}</Text>
        </View>
      </View>

      <Text numberOfLines={1} style={[styles.title, { color: palette.solidText }]}>
        {card.title}
      </Text>

      <View style={styles.amountRow}>
        <Text
          style={[styles.amount, { color: isLoss ? palette.solidLoss : palette.solidProfit }]}
        >
          {amountText}
        </Text>
        <Text style={[styles.perYear, { color: palette.solidMuted }]}>{isLoss ? '' : '/year'}</Text>
        {badgeValue !== '-' ? (
          <>
            <Text style={[styles.separator, { color: palette.solidMuted }]}>|</Text>
            <Text style={[styles.inlineBadge, { color: palette.solidMuted }]}>
              <Text style={{ color: palette.solidText }}>{badgeValue}</Text> {badgeLabel}
            </Text>
          </>
        ) : null}
      </View>

      <View style={styles.bottomRow}>
        <Text numberOfLines={2} style={[styles.description, { color: palette.solidMuted }]}>
          {description}
        </Text>
        <Pressable
          accessibilityLabel={
            hasPreview
              ? `Preview the ${card.title} swap. Tap the card for details.`
              : `Open details for ${card.title}.`
          }
          hitSlop={8}
          onPress={hasPreview ? openPreview : onPress}
          style={[
            styles.badge,
            { backgroundColor: palette.solidSoft, borderColor: palette.solidBorder },
          ]}
        >
          <Ionicons color={palette.solidText} name="arrow-forward" size={18} />
        </Pressable>
      </View>
    </SolidCard>
  )
}

const styles = StyleSheet.create({
  card: {
    gap: 8,
    minHeight: 168,
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  topRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 9,
    borderWidth: 1,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  kicker: {
    flexShrink: 1,
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  spacer: { flex: 1 },
  riskChip: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  riskText: { fontFamily: fonts.bodySemi, fontSize: 9 },
  title: {
    fontFamily: fonts.displaySemi,
    fontSize: 19,
    letterSpacing: -0.3,
  },
  amountRow: { alignItems: 'baseline', flexDirection: 'row', gap: 5 },
  amount: {
    fontFamily: fonts.display,
    fontSize: 38,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  perYear: { fontFamily: fonts.bodyMedium, fontSize: 10 },
  separator: { fontFamily: fonts.body, fontSize: 12, marginHorizontal: 2 },
  inlineBadge: { flexShrink: 1, fontFamily: fonts.bodySemi, fontSize: 11 },
  bottomRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  description: { flex: 1, fontFamily: fonts.body, fontSize: 10, lineHeight: 14 },
  badge: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    height: 52,
    justifyContent: 'center',
    width: 52,
  },
})
