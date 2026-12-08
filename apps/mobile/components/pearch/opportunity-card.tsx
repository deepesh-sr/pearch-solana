import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { GradientCard, type CardSize } from '@/components/ui/gradient-card'
import { RiskBadge } from '@/components/ui/risk-badge'
import { colors, fonts, sections } from '@/theme/tokens'
import type { Opportunity } from '@/data/types'
import { formatBps, formatPct, formatUsd } from '@/utils/format'

interface OpportunityCardProps {
  card: Opportunity
  size: CardSize
  notional: number
  onPress: () => void
}

function netYearFor(card: Opportunity, notional: number): number | null {
  if (!card.annualizable || card.netBps === null) return null
  return Math.round((notional * card.netBps) / 10_000)
}

export function OpportunityCard({ card, size, notional, onPress }: OpportunityCardProps) {
  const palette = sections[card.section]
  const netYear = netYearFor(card, notional)
  const hero = size === 'hero'
  const small = size === 'small'
  const isDrop = card.kind === 'money_alert' && !card.annualizable

  const apyLine = isDrop
    ? `now ${formatPct(card.apy)} · 30d ${formatPct(card.compareApy)}`
    : card.apy !== null
      ? `${formatPct(card.apy)} APY${card.compareApy !== null ? ` · was ${formatPct(card.compareApy)}` : ''}`
      : card.subtitle

  return (
    <GradientCard onPress={onPress} section={card.section} size={size}>
      <View style={styles.topRow}>
        <View style={[styles.iconWrap, { backgroundColor: palette.soft, borderColor: palette.border }]}>
          <Ionicons color={palette.hue} name={palette.icon} size={small ? 13 : 15} />
        </View>
        <Text numberOfLines={1} style={[styles.section, { color: palette.hue }]}>
          {palette.label} · {card.protocol}
        </Text>
        <View style={styles.spacer} />
        <RiskBadge tier={card.riskTier} />
      </View>

      <View style={styles.body}>
        {hero ? <Text style={styles.kicker}>TOP OPPORTUNITY</Text> : null}
        <Text numberOfLines={1} style={[styles.title, hero ? styles.titleHero : small ? styles.titleSmall : null]}>
          {card.title}
        </Text>
        {hero ? (
          <Text numberOfLines={1} style={styles.subtitle}>
            {card.subtitle}
          </Text>
        ) : null}

        <View style={styles.amountRow}>
          {netYear !== null ? (
            <>
              <Text style={[styles.amount, hero ? styles.amountHero : small ? styles.amountSmall : null]}>
                {formatUsd(netYear)}
              </Text>
              <Text style={styles.perYear}>/year</Text>
            </>
          ) : (
            <Text style={[styles.amount, styles.amountDrop, hero ? styles.amountHero : small ? styles.amountSmall : null]}>
              {formatBps(card.netBps)}
            </Text>
          )}
        </View>
        <Text numberOfLines={1} style={styles.apy}>
          {apyLine}
        </Text>
      </View>

      <View style={styles.bottomRow}>
        {small ? null : (
          <Text style={styles.note}>{netYear !== null ? 'net after fees' : 'vs 30-day average'}</Text>
        )}
        {small ? (
          <Ionicons color={colors.textDim} name="chevron-forward" size={16} />
        ) : (
          <View style={styles.cta}>
            <Text style={styles.ctaText}>See & act</Text>
            <Ionicons color={colors.text} name="arrow-forward" size={14} />
          </View>
        )}
      </View>
    </GradientCard>
  )
}

const styles = StyleSheet.create({
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 9,
    borderWidth: 1,
    height: 26,
    justifyContent: 'center',
    width: 26,
  },
  section: {
    flexShrink: 1,
    fontFamily: fonts.bodySemi,
    fontSize: 10,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  spacer: { flex: 1 },
  body: {
    marginTop: 12,
  },
  kicker: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1.4,
    marginBottom: 5,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  titleHero: { fontSize: 21 },
  titleSmall: { fontSize: 13 },
  subtitle: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 11,
    marginTop: 2,
  },
  amountRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 5,
    marginTop: 8,
  },
  amount: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 28,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.8,
  },
  amountHero: { fontSize: 40 },
  amountSmall: { fontSize: 22 },
  amountDrop: { color: colors.negative },
  perYear: {
    color: colors.textFaint,
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
  },
  apy: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    marginTop: 2,
  },
  bottomRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  note: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 10,
  },
  cta: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  ctaText: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 11,
  },
})
