import { Ionicons } from '@expo/vector-icons'
import { useEffect, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GradientButton } from '@/components/ui/gradient-button'
import { RiskBadge } from '@/components/ui/risk-badge'
import { colors, fonts, radii, sections } from '@/theme/tokens'
import type { Insight, Opportunity } from '@/data/types'
import { formatBps, formatPct, formatUsd, timeAgo } from '@/utils/format'

interface OpportunitySheetProps {
  card: Opportunity | null
  notional: number
  insights?: Insight[]
  onClose: () => void
  onPreview: (card: Opportunity) => void
}

export function OpportunitySheet({ card, notional, insights, onClose, onPreview }: OpportunitySheetProps) {
  const insets = useSafeAreaInsets()
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [insightOpen, setInsightOpen] = useState(false)

  useEffect(() => {
    setSummaryOpen(false)
    setInsightOpen(false)
  }, [card?.id])

  if (!card) return null
  const palette = sections[card.section]
  const insight = insights?.[0]
  const netYear =
    card.annualizable && card.netBps !== null ? Math.round((notional * card.netBps) / 10_000) : null

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible>
      <View style={styles.root}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.backdrop} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.handle} />
          <ScrollView
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            style={styles.scroll}
          >
            <View style={styles.header}>
              <View style={[styles.iconWrap, { backgroundColor: palette.soft, borderColor: palette.border }]}>
                <Ionicons color={palette.hue} name={palette.icon} size={17} />
              </View>
              <View style={styles.headerText}>
                <Text style={[styles.eyebrow, { color: palette.hue }]}>
                  {palette.label.toUpperCase()} · {card.protocol}
                </Text>
                <Text style={styles.title}>{card.title}</Text>
              </View>
              <Pressable hitSlop={10} onPress={onClose} style={styles.close}>
                <Ionicons color={colors.textDim} name="close" size={20} />
              </Pressable>
            </View>

            <View style={styles.badgeRow}>
              <RiskBadge tier={card.riskTier} />
              <Text style={styles.time}>checked {timeAgo(card.fetchedAt)}</Text>
            </View>

            <View style={styles.amountBlock}>
              <Text style={styles.kicker}>IF YOU MOVE {formatUsd(notional)}</Text>
              {netYear !== null ? (
                <View style={styles.amountRow}>
                  <Text style={styles.amount}>{formatUsd(netYear)}</Text>
                  <Text style={styles.perYear}>/year</Text>
                </View>
              ) : (
                <View style={styles.amountRow}>
                  <Text style={[styles.amount, styles.amountDrop]}>{formatBps(card.netBps)}</Text>
                  <Text style={styles.perYear}>vs 30d avg</Text>
                </View>
              )}
              <Text style={styles.apy}>
                {card.apy !== null
                  ? `${formatPct(card.apy)} APY${card.compareApy !== null ? ` · was ${formatPct(card.compareApy)}` : ''}`
                  : card.subtitle}
              </Text>
            </View>

            <View style={styles.compareRow}>
              <View style={styles.compareTile}>
                <Text style={styles.compareLabel}>NOW</Text>
                <Text numberOfLines={2} style={styles.compareValue}>
                  {card.currentLabel}
                </Text>
              </View>
              <Ionicons color={colors.textFaint} name="arrow-forward" size={16} />
              <View style={[styles.compareTile, styles.compareTileAlt, { borderColor: palette.border }]}>
                <Text style={[styles.compareLabel, { color: palette.hue }]}>AFTER</Text>
                <Text numberOfLines={2} style={styles.compareValue}>
                  {card.alternativeLabel}
                </Text>
              </View>
            </View>

            <View style={styles.sectionBlock}>
              <Text style={styles.blockTitle}>Why this showed up</Text>
              <Text numberOfLines={summaryOpen ? undefined : 2} style={styles.summary}>
                {card.summary}
              </Text>
              <Pressable hitSlop={8} onPress={() => setSummaryOpen((open) => !open)}>
                <Text style={[styles.readMore, { color: palette.hue }]}>
                  {summaryOpen ? 'Show less' : 'Read more'}
                </Text>
              </Pressable>
            </View>

            {insight ? (
              <View style={styles.sectionBlock}>
                <Text style={styles.blockTitle}>CoinGecko context</Text>
                <Text numberOfLines={insightOpen ? undefined : 2} style={styles.insightTitle}>
                  {insight.title}
                </Text>
                <Text numberOfLines={insightOpen ? undefined : 2} style={styles.summary}>
                  {insight.description}
                </Text>
                <Pressable hitSlop={8} onPress={() => setInsightOpen((open) => !open)}>
                  <Text style={[styles.readMore, { color: palette.hue }]}>
                    {insightOpen ? 'Show less' : 'Read more'}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.sectionBlock}>
              <Text style={styles.blockTitle}>Risk check</Text>
              {card.riskMetrics?.volatility30d !== null &&
              card.riskMetrics?.volatility30d !== undefined ? (
                <Text style={styles.metricsText}>
                  CoinGecko 30d: volatility {formatPct(card.riskMetrics.volatility30d)}, max drawdown{' '}
                  {formatPct(card.riskMetrics.maxDrawdown30d)}
                </Text>
              ) : null}
              <View style={styles.riskList}>
                {card.risks.length ? (
                  card.risks.map((risk) => (
                    <View key={risk} style={styles.riskPill}>
                      <Ionicons color={colors.riskMed} name="alert-circle-outline" size={12} />
                      <Text style={styles.riskText}>{risk}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.summary}>No extra risk tag from this data source.</Text>
                )}
              </View>
            </View>

            <View style={styles.sectionBlock}>
              <Text style={styles.blockTitle}>Sources</Text>
              <Text style={styles.sources}>{card.sources.join(' · ')}</Text>
            </View>

            <View style={styles.footer}>
              <GradientButton
                icon="shield-checkmark-outline"
                label={netYear !== null ? 'Preview transaction' : 'Review position'}
                onPress={() => onPreview(card)}
              />
              <Text style={styles.footerNote}>
                Next: simulate the exact transaction, show what you send and receive, then let you
                approve in your wallet. Nothing signs automatically.
              </Text>
              <Text style={styles.disclaimer}>
                Estimates, not guarantees. Rates move. Not financial advice.
              </Text>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.66)',
  },
  sheet: {
    backgroundColor: colors.bgSoft,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.lineStrong,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  handle: {
    alignSelf: 'center',
    backgroundColor: colors.lineStrong,
    borderRadius: 999,
    height: 4,
    marginTop: 10,
    width: 42,
  },
  scroll: { maxHeight: '100%' },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 16,
  },
  header: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 11,
  },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 11,
    borderWidth: 1,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  headerText: { flex: 1 },
  eyebrow: {
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 21,
    letterSpacing: -0.3,
  },
  close: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 999,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  badgeRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  time: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 10,
  },
  amountBlock: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  kicker: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  amountRow: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  amount: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 38,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  amountDrop: { color: colors.negative },
  perYear: {
    color: colors.textFaint,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  apy: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 11,
    marginTop: 2,
  },
  compareRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  compareTile: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    gap: 4,
    padding: 12,
  },
  compareTileAlt: {
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  compareLabel: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 8,
    letterSpacing: 1,
  },
  compareValue: {
    color: colors.text,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  sectionBlock: {
    gap: 7,
  },
  blockTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
  },
  summary: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 19,
  },
  insightTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    lineHeight: 17,
  },
  readMore: {
    fontFamily: fonts.bodySemi,
    fontSize: 11,
    marginTop: 1,
  },
  metricsText: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
  },
  riskList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  riskPill: {
    alignItems: 'center',
    backgroundColor: 'rgba(251,191,36,0.08)',
    borderColor: 'rgba(251,191,36,0.22)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  riskText: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 10,
  },
  sources: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 15,
  },
  footer: {
    gap: 11,
    paddingBottom: 8,
  },
  footerNote: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
  },
  disclaimer: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 9,
    textAlign: 'center',
  },
})
