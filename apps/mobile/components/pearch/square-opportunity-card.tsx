import { Ionicons } from '@expo/vector-icons'
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native'
import { GradientCard } from '@/components/ui/gradient-card'
import { colors, fonts, riskStyles, sections } from '@/theme/tokens'
import type { Opportunity } from '@/data/types'
import { formatBps, formatPct, formatUsd } from '@/utils/format'

interface SquareOpportunityCardProps {
  card: Opportunity
  notional: number
  top?: boolean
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
  top,
  onPress,
  onPreview,
}: SquareOpportunityCardProps) {
  const palette = sections[card.section]
  const risk = riskStyles[card.riskTier]
  const netYear = netYearFor(card, notional)
  const isDrop = card.kind === 'money_alert' && !card.annualizable
  const hasPreview = Boolean(card.action?.mintIn && card.action?.mintOut)
  const apyText = card.apy !== null ? `${formatPct(card.apy)} APY` : card.subtitle

  const openPreview = (event: GestureResponderEvent) => {
    event.stopPropagation?.()
    onPreview()
  }

  return (
    <GradientCard
      onPress={onPress}
      section={card.section}
      size="square"
      style={[
        styles.card,
        top ? styles.topCard : null,
        card.riskTier === 'high' ? styles.highRisk : null,
      ]}
    >
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, { backgroundColor: palette.soft, borderColor: palette.border }]}>
          <Ionicons color={palette.hue} name={palette.icon} size={13} />
        </View>
        <Text numberOfLines={1} style={[styles.asset, { color: palette.hue }]}>
          {card.asset}
        </Text>
        <View style={styles.spacer} />
        <View style={[styles.riskDot, { backgroundColor: risk.soft, borderColor: risk.border }]}>
          <Ionicons color={risk.color} name={risk.icon} size={12} />
        </View>
      </View>

      <View style={styles.body}>
        {top ? <Text style={styles.topLabel}>TOP</Text> : null}
        <View style={styles.amountRow}>
          {netYear !== null ? (
            <>
              <Text style={styles.amount}>{formatUsd(netYear)}</Text>
              <Text style={styles.perYear}>/yr</Text>
            </>
          ) : (
            <Text style={[styles.amount, styles.amountDrop]}>{formatBps(card.netBps)}</Text>
          )}
        </View>
        <Text numberOfLines={1} style={styles.apy}>
          {isDrop ? `${formatPct(card.apy)} now` : apyText}
        </Text>
      </View>

      <View style={styles.bottomRow}>
        <Text numberOfLines={1} style={styles.protocol}>
          {card.protocol}
        </Text>
        {hasPreview ? (
          <Pressable
            accessibilityLabel={`Preview ${card.asset} swap`}
            hitSlop={10}
            onPress={openPreview}
            style={styles.arrowButton}
          >
            <Ionicons color={colors.text} name="arrow-forward" size={15} />
          </Pressable>
        ) : (
          <Ionicons color={colors.textDim} name="chevron-forward" size={15} />
        )}
      </View>
    </GradientCard>
  )
}

const styles = StyleSheet.create({
  card: { width: '100%' },
  topCard: { borderColor: colors.positive, borderWidth: 1.5 },
  highRisk: { borderColor: colors.riskHigh },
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
  body: { gap: 2, marginTop: 8 },
  topLabel: {
    color: colors.positive,
    fontFamily: fonts.bodySemi,
    fontSize: 8,
    letterSpacing: 1.1,
  },
  amountRow: { alignItems: 'baseline', flexDirection: 'row', gap: 4 },
  amount: {
    color: colors.positive,
    fontFamily: fonts.display,
    fontSize: 28,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.8,
  },
  amountDrop: { color: colors.negative, fontSize: 22 },
  perYear: { color: colors.textFaint, fontFamily: fonts.bodyMedium, fontSize: 9 },
  apy: { color: colors.textDim, fontFamily: fonts.bodyMedium, fontSize: 10 },
  bottomRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  protocol: { color: colors.textFaint, flexShrink: 1, fontFamily: fonts.body, fontSize: 9 },
  arrowButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 999,
    height: 24,
    justifyContent: 'center',
    width: 24,
  },
})
