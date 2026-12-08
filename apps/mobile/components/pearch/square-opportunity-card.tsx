import { Ionicons } from '@expo/vector-icons'
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native'
import { SolidCard } from '@/components/ui/solid-card'
import { fonts, riskColorOnCard, riskStyles, sections } from '@/theme/tokens'
import type { Opportunity } from '@/data/types'
import { formatBps, formatPct, formatUsd } from '@/utils/format'

interface SquareOpportunityCardProps {
  card: Opportunity
  notional: number
  onPress: () => void
  onPreview: () => void
}

function netYearFor(card: Opportunity, notional: number): number | null {
  if (!card.annualizable || card.netBps === null) return null
  return Math.round((notional * card.netBps) / 10_000)
}

export function SquareOpportunityCard({
  card,
  notional,
  onPress,
  onPreview,
}: SquareOpportunityCardProps) {
  const palette = sections[card.section]
  const risk = riskStyles[card.riskTier]
  const riskColor = riskColorOnCard(card.riskTier)
  const netYear = netYearFor(card, notional)
  const isDrop = card.kind === 'money_alert' && !card.annualizable
  const hasPreview = Boolean(card.action?.mintIn && card.action?.mintOut)
  const apyText = card.apy !== null ? `${formatPct(card.apy)} APY` : card.subtitle

  const openPreview = (event: GestureResponderEvent) => {
    event.stopPropagation?.()
    onPreview()
  }

  return (
    <SolidCard
      compact
      onPress={onPress}
      section={card.section}
      style={[styles.card, card.riskTier === 'high' ? styles.highRisk : null]}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, { backgroundColor: palette.solidSoft, borderColor: palette.solidBorder }]}>
          <Ionicons color={palette.solidText} name={palette.icon} size={13} />
        </View>
        <Text numberOfLines={1} style={[styles.asset, { color: palette.solidText }]}>
          {card.asset}
        </Text>
        <View style={styles.spacer} />
        <View style={[styles.riskDot, { backgroundColor: palette.solidSoft, borderColor: palette.solidBorder }]}>
          <Ionicons color={riskColor} name={risk.icon} size={12} />
        </View>
      </View>

      <View style={styles.body}>
        <View style={styles.amountRow}>
          {netYear !== null ? (
            <>
              <Text style={[styles.amount, { color: palette.solidProfit }]}>{formatUsd(netYear)}</Text>
              <Text style={[styles.perYear, { color: palette.solidMuted }]}>/yr</Text>
            </>
          ) : (
            <Text style={[styles.amount, styles.amountDrop, { color: palette.solidLoss }]}>{formatBps(card.netBps)}</Text>
          )}
        </View>
        <Text numberOfLines={2} style={[styles.apy, { color: palette.solidMuted }]}>
          {isDrop ? `${formatPct(card.apy)} now` : apyText}
        </Text>
      </View>

      <View style={styles.bottomRow}>
        <Text numberOfLines={1} style={[styles.protocol, { color: palette.solidMuted }]}>
          {card.protocol}
        </Text>
        {hasPreview ? (
          <Pressable
            accessibilityLabel={`Preview ${card.asset} swap`}
            hitSlop={10}
            onPress={openPreview}
            style={[styles.arrowButton, { backgroundColor: palette.solidSoft, borderColor: palette.solidBorder }]}
          >
            <Ionicons color={palette.solidText} name="arrow-forward" size={14} />
          </Pressable>
        ) : (
          <Ionicons color={palette.solidMuted} name="chevron-forward" size={15} />
        )}
      </View>
    </SolidCard>
  )
}

const styles = StyleSheet.create({
  card: {
    aspectRatio: 1,
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 14,
    width: '100%',
  },
  highRisk: { borderColor: '#FFC2BB', borderWidth: 1.5 },
  topRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  asset: {
    flexShrink: 1,
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 0.7,
  },
  spacer: { flex: 1 },
  riskDot: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
  body: { gap: 2, marginTop: 6 },
  amountRow: { alignItems: 'baseline', flexDirection: 'row', gap: 4 },
  amount: {
    fontFamily: fonts.display,
    fontSize: 26,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.8,
  },
  amountDrop: { fontSize: 20 },
  perYear: { fontFamily: fonts.bodyMedium, fontSize: 9 },
  apy: { fontFamily: fonts.bodyMedium, fontSize: 10 },
  bottomRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  protocol: { flexShrink: 1, fontFamily: fonts.body, fontSize: 9 },
  arrowButton: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
})
