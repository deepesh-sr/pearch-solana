import { Ionicons } from '@expo/vector-icons'
import { useState } from 'react'
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AuroraBackground } from '@/components/ui/aurora-background'
import { SolidCard } from '@/components/ui/solid-card'
import { useMarket } from '@/data/use-market'
import { cardSurface, colors, fonts } from '@/theme/tokens'
import { formatPct, formatUsd, timeAgo } from '@/utils/format'

export default function MarketScreen() {
  const { market, insights, lsts, solUsd, isDemo, isFetching, refetch } = useMarket()
  const [openInsight, setOpenInsight] = useState<number | null>(null)
  const up = market.change24hPct >= 0
  const volatility = market.risk30d?.volatility30d ?? null
  const drawdown = market.risk30d?.maxDrawdown30d ?? null

  return (
    <View style={styles.root}>
      <AuroraBackground />
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              onRefresh={refetch}
              refreshing={isFetching}
              tintColor={colors.text}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>COINGECKO DATA</Text>
              <Text style={styles.title}>Market</Text>
            </View>
            <View style={styles.sourceChip}>
              <View style={[styles.sourceDot, isDemo ? styles.sourceDotDemo : null]} />
              <Text style={styles.sourceText}>{isDemo ? 'Demo' : 'Live'}</Text>
            </View>
          </View>

          <SolidCard section="lending" style={styles.solCard}>
            <View style={styles.cardTop}>
              <View style={styles.cardTitleRow}>
                <View style={styles.cardIcon}>
                  <Ionicons color={cardSurface.solidText} name="stats-chart-outline" size={15} />
                </View>
                <Text style={styles.cardKicker}>SOL / USD</Text>
              </View>
              <Text style={styles.cardSource}>CoinGecko</Text>
            </View>

            <View style={styles.priceRow}>
              <Text style={styles.price}>{formatUsd(solUsd, { decimals: 2 })}</Text>
              <View style={styles.changePill}>
                <Ionicons
                  color={up ? cardSurface.solidProfit : cardSurface.solidLoss}
                  name={up ? 'trending-up' : 'trending-down'}
                  size={12}
                />
                <Text
                  style={[
                    styles.changeText,
                    { color: up ? cardSurface.solidProfit : cardSurface.solidLoss },
                  ]}
                >
                  {up ? '+' : ''}
                  {market.change24hPct.toFixed(2)}% 24h
                </Text>
              </View>
            </View>

            <View style={styles.cardDivider} />

            <View style={styles.riskRow}>
              <View style={styles.riskItem}>
                <Text style={styles.riskLabel}>VOLATILITY 30D</Text>
                <Text style={styles.riskValue}>
                  {volatility === null ? '-' : formatPct(volatility)}
                </Text>
              </View>
              <View style={[styles.riskItem, styles.riskItemRight]}>
                <Text style={styles.riskLabel}>MAX DRAWDOWN 30D</Text>
                <Text style={[styles.riskValue, styles.riskLoss]}>
                  {drawdown === null ? '-' : formatPct(drawdown)}
                </Text>
              </View>
            </View>

            <Text style={styles.cardNote}>
              Market risk from CoinGecko 30d daily prices. Not protocol risk.
            </Text>
          </SolidCard>

          {lsts.length ? (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>LST prices</Text>
                <Text style={styles.sectionCount}>1 token in SOL</Text>
              </View>
              <View style={styles.panel}>
                {lsts.map((row, index) => (
                  <View
                    key={row.id}
                    style={[styles.priceRowItem, index > 0 ? styles.priceRowBorder : null]}
                  >
                    <View style={styles.tokenIcon}>
                      <Text style={styles.tokenIconText}>{row.symbol.slice(0, 2)}</Text>
                    </View>
                    <View style={styles.tokenName}>
                      <Text style={styles.tokenSymbol}>{row.symbol}</Text>
                      <Text style={styles.tokenSub}>
                        {row.name} · {formatUsd(row.usd, { decimals: 2 })}
                      </Text>
                    </View>
                    <Text style={styles.tokenRatio}>
                      {row.sol === null ? '-' : `${row.sol.toFixed(4)} SOL`}
                    </Text>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Market pulse</Text>
            <Text style={styles.sectionCount}>CoinGecko</Text>
          </View>

          {insights.slice(0, 4).map((insight, index) => {
            const open = openInsight === index
            return (
              <Pressable
                key={`${insight.title}-${index}`}
                accessibilityRole="button"
                onPress={() => setOpenInsight(open ? null : index)}
                style={({ pressed }) => [styles.insight, pressed ? styles.pressed : null]}
              >
                <View style={styles.insightTop}>
                  <Text style={styles.insightLabel}>MARKET PULSE</Text>
                  <Text style={styles.insightTime}>{timeAgo(insight.postedAt)}</Text>
                </View>
                <Text style={styles.insightTitle}>{insight.title}</Text>
                <Text numberOfLines={open ? undefined : 2} style={styles.insightBody}>
                  {insight.description}
                </Text>
                <Text style={styles.insightMore}>{open ? 'Show less' : 'Read more'}</Text>
              </Pressable>
            )
          })}

          <Text style={styles.attribution}>
            Market data and insights by CoinGecko. Prices refresh about every minute.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.bg, flex: 1 },
  safe: { flex: 1 },
  content: { gap: 13, paddingBottom: 32, paddingHorizontal: 18, paddingTop: 8 },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  eyebrow: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1.4,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 30,
    letterSpacing: -0.8,
    marginTop: 2,
  },
  sourceChip: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sourceDot: { backgroundColor: colors.positive, borderRadius: 999, height: 6, width: 6 },
  sourceDotDemo: { backgroundColor: colors.riskMed },
  sourceText: { color: colors.textDim, fontFamily: fonts.bodyMedium, fontSize: 10 },
  solCard: { gap: 10, paddingHorizontal: 18, paddingVertical: 16 },
  cardTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardTitleRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  cardIcon: {
    alignItems: 'center',
    backgroundColor: cardSurface.solidSoft,
    borderColor: cardSurface.solidBorder,
    borderRadius: 9,
    borderWidth: 1,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  cardKicker: {
    color: cardSurface.solidMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  cardSource: { color: cardSurface.solidMuted, fontFamily: fonts.body, fontSize: 9 },
  priceRow: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  price: {
    color: cardSurface.solidText,
    fontFamily: fonts.display,
    fontSize: 38,
    fontVariant: ['tabular-nums'],
    letterSpacing: -1,
  },
  changePill: {
    alignItems: 'center',
    backgroundColor: cardSurface.solidSoft,
    borderColor: cardSurface.solidBorder,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  changeText: { fontFamily: fonts.bodySemi, fontSize: 10 },
  cardDivider: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    height: StyleSheet.hairlineWidth,
    marginVertical: 2,
  },
  riskRow: { flexDirection: 'row', justifyContent: 'space-between' },
  riskItem: { gap: 3 },
  riskItemRight: { alignItems: 'flex-end' },
  riskLabel: {
    color: cardSurface.solidMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 8,
    letterSpacing: 1,
  },
  riskValue: {
    color: cardSurface.solidText,
    fontFamily: fonts.displayMedium,
    fontSize: 16,
  },
  riskLoss: { color: cardSurface.solidLoss },
  cardNote: {
    color: cardSurface.solidMuted,
    fontFamily: fonts.body,
    fontSize: 9,
    lineHeight: 14,
  },
  sectionHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 3,
  },
  sectionTitle: { color: colors.text, fontFamily: fonts.displaySemi, fontSize: 15 },
  sectionCount: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 10 },
  panel: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  priceRowItem: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  priceRowBorder: {
    borderTopColor: colors.line,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tokenIcon: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 9,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  tokenIconText: { color: colors.textDim, fontFamily: fonts.bodySemi, fontSize: 9 },
  tokenName: { flex: 1 },
  tokenSymbol: { color: colors.text, fontFamily: fonts.bodySemi, fontSize: 12 },
  tokenSub: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 9, marginTop: 1 },
  tokenRatio: {
    color: colors.text,
    fontFamily: fonts.displayMedium,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  insight: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1,
    gap: 5,
    padding: 14,
  },
  pressed: { opacity: 0.75 },
  insightTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  insightLabel: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 8,
    letterSpacing: 1.2,
  },
  insightTime: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 9 },
  insightTitle: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 14,
    letterSpacing: -0.2,
    lineHeight: 19,
  },
  insightBody: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 15,
  },
  insightMore: { color: '#A9C0FF', fontFamily: fonts.bodySemi, fontSize: 10 },
  attribution: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 9,
    lineHeight: 14,
    textAlign: 'center',
  },
})
