import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from 'expo-router'
import { useCallback } from 'react'
import {
  ActivityIndicator,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AuroraBackground } from '@/components/ui/aurora-background'
import { SolidCard } from '@/components/ui/solid-card'
import { RiskBadge } from '@/components/ui/risk-badge'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { usePortfolio } from '@/data/use-portfolio'
import { cardSurface, colors, fonts, sections, type RiskTier, type SectionKey } from '@/theme/tokens'
import { formatPct, formatUsd } from '@/utils/format'

interface Position {
  id: string
  section: SectionKey
  protocol: string
  asset: string
  amount: number
  apy: number
  riskTier: RiskTier
  note?: string
  units?: string
}

const POSITIONS: Position[] = [
  {
    id: 'kamino-usdc',
    section: 'lending',
    protocol: 'Kamino',
    asset: 'USDC',
    amount: 4_200,
    apy: 0.0304,
    riskTier: 'low',
    note: 'rate fell 70 bps vs 30d avg',
  },
  {
    id: 'marginfi-sol',
    section: 'lending',
    protocol: 'MarginFi',
    asset: 'SOL',
    amount: 1_800,
    apy: 0.0454,
    riskTier: 'medium',
    note: 'smaller pool, watch liquidity',
  },
  {
    id: 'marinade-msol',
    section: 'staking',
    protocol: 'Marinade',
    asset: 'mSOL',
    amount: 720,
    apy: 0.0355,
    riskTier: 'low',
    units: '1.24 mSOL',
    note: 'market-based estimate',
  },
]

const IDLE = 1_200

/** PnL can be a fraction of a cent. Never print a bare "-$0". */
const formatPnl = (value: number): string => {
  if (!Number.isFinite(value) || Math.abs(value) < 0.005) return '$0.00'
  const sign = value < 0 ? '-' : '+'
  return `${sign}${formatUsd(Math.abs(value), { decimals: Math.abs(value) < 100 ? 2 : 0 })}`
}

/** Token balances are often tiny; never round them to a bare 0. */
const formatBalance = (value: number): string => {
  if (!Number.isFinite(value)) return '0'
  if (value >= 1_000) return value.toLocaleString('en-US', { maximumFractionDigits: 2 })
  if (value >= 1) return value.toFixed(3)
  if (value >= 0.001) return value.toFixed(5)
  if (value > 0) return value.toPrecision(3)
  return '0'
}

export default function PositionsScreen() {
  const { account } = useSeekerWallet()
  const { data: portfolioData, isLoading, refetch, isRefetching } = usePortfolio(account?.address)
  const portfolio = portfolioData?.portfolio
  // A swap can land while this tab is already mounted. Refresh on every focus
  // so the holdings list is never a stale snapshot.
  useFocusEffect(
    useCallback(() => {
      if (account?.address) void refetch()
    }, [account?.address, refetch]),
  )
  // Demo numbers exist only for the not-connected state. A connected wallet must
  // never be shown balances or positions it does not own.
  const liveMode = Boolean(account)
  const demoTotal = POSITIONS.reduce((sum, position) => sum + position.amount, 0) + IDLE
  const demoDeployed = demoTotal - IDLE
  const demoYearly = POSITIONS.reduce((sum, position) => sum + position.amount * position.apy, 0)

  return (
    <View style={styles.root}>
      <AuroraBackground />
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              onRefresh={() => void refetch()}
              refreshing={Boolean(account) && isRefetching}
              tintColor={colors.textDim}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>YOUR MONEY</Text>
              <Text style={styles.title}>Positions</Text>
            </View>
            <View style={[styles.demoChip, liveMode ? styles.liveChip : null]}>
              <View style={[styles.demoDot, portfolio ? styles.liveDot : null]} />
              <Text style={[styles.demoText, portfolio ? styles.liveText : null]}>
                {portfolio ? 'Live wallet' : liveMode ? 'Loading' : 'Demo'}
              </Text>
            </View>
          </View>

          {portfolio ? (
            <SolidCard section="lending" style={styles.summaryCard}>
              <View style={styles.summaryTop}>
                <Text style={styles.summaryLabel}>WALLET VALUE</Text>
                <Ionicons color={sections.lending.solidText} name="wallet-outline" size={16} />
              </View>
              <View>
                <Text style={styles.summaryAmount}>{formatUsd(portfolio.totalValueUsd, { decimals: 2 })}</Text>
                <Text style={styles.summarySub}>
                  {portfolio.holdingsCount} tokens · {portfolio.address.slice(0, 4)}...{portfolio.address.slice(-4)}
                </Text>
              </View>
              <View style={styles.summaryBottom}>
                <View>
                  <Text style={styles.summaryLabel}>REALIZED PNL</Text>
                  <Text
                    style={[
                      styles.summaryYear,
                      { color: (portfolio.pnl?.realizedUsd ?? 0) >= 0 ? cardSurface.solidProfit : cardSurface.solidLoss },
                    ]}
                  >
                    {portfolio.pnl ? formatPnl(portfolio.pnl.realizedUsd) : '-'}
                  </Text>
                </View>
                <View style={styles.summaryRight}>
                  <Text style={styles.summaryLabel}>UNREALIZED PNL</Text>
                  <Text
                    style={[
                      styles.summaryYear,
                      { color: (portfolio.pnl?.unrealizedUsd ?? 0) >= 0 ? cardSurface.solidProfit : cardSurface.solidLoss },
                    ]}
                  >
                    {portfolio.pnl ? formatPnl(portfolio.pnl.unrealizedUsd) : '-'}
                  </Text>
                </View>
              </View>
            </SolidCard>
          ) : liveMode ? (
            <SolidCard section="lending" style={styles.summaryCard}>
              <View style={styles.summaryTop}>
                <Text style={styles.summaryLabel}>WALLET VALUE</Text>
                <ActivityIndicator color={sections.lending.solidText} />
              </View>
              <View>
                <Text style={styles.summaryAmount}>
                  {isLoading ? 'Reading wallet' : 'No data yet'}
                </Text>
                <Text style={styles.summarySub}>
                  {account ? `${account.address.slice(0, 4)}...${account.address.slice(-4)}` : ''}
                </Text>
              </View>
            </SolidCard>
          ) : (
            <SolidCard section="lending" style={styles.summaryCard}>
              <View style={styles.summaryTop}>
                <Text style={styles.summaryLabel}>TOTAL WATCHED</Text>
                <Ionicons color={sections.lending.solidText} name="eye-outline" size={16} />
              </View>
              <View>
                <Text style={styles.summaryAmount}>{formatUsd(demoTotal)}</Text>
                <Text style={styles.summarySub}>
                  {formatUsd(demoDeployed, { compact: true })} deployed · {formatUsd(IDLE, { compact: true })} idle
                </Text>
              </View>
              <View style={styles.summaryBottom}>
                <View>
                  <Text style={styles.summaryLabel}>EST. YEARLY</Text>
                  <Text style={[styles.summaryYear, styles.summaryProfit]}>{formatUsd(demoYearly)}</Text>
                </View>
                <View style={styles.summaryRight}>
                  <Text style={styles.summaryLabel}>BLENDED APY</Text>
                  <Text style={[styles.summaryYear, styles.summaryProfit]}>{formatPct(demoYearly / demoTotal)}</Text>
                </View>
              </View>
            </SolidCard>
          )}

          {portfolio && portfolio.topHoldings.length ? (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Your holdings</Text>
                <Text style={styles.sectionCount}>CoinGecko</Text>
              </View>
              <View style={styles.holdingsCard}>
                {portfolio.topHoldings.slice(0, 10).map((holding, index) => (
                  <View key={`${holding.symbol}-${index}`} style={styles.holdingRow}>
                    <View style={styles.holdingIcon}>
                      <Text style={styles.holdingIconText}>{holding.symbol.slice(0, 2)}</Text>
                    </View>
                    <View style={styles.holdingName}>
                      <Text style={styles.holdingTitle}>{holding.symbol}</Text>
                      <Text style={styles.holdingSub}>
                        {formatBalance(holding.balance)} {holding.symbol}
                      </Text>
                    </View>
                    <View style={styles.holdingValue}>
                      <Text style={styles.holdingAmount}>{formatUsd(holding.valueUsd, { decimals: 2 })}</Text>
                      {holding.change24hPct !== null ? (
                        <Text
                          style={[
                            styles.holdingChange,
                            { color: holding.change24hPct >= 0 ? colors.positive : colors.negative },
                          ]}
                        >
                          {holding.change24hPct >= 0 ? '+' : ''}
                          {holding.change24hPct.toFixed(2)}%
                        </Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            </>
          ) : null}

          {!liveMode ? (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Deployed</Text>
                <Text style={styles.sectionCount}>{POSITIONS.length} positions</Text>
              </View>

              {POSITIONS.map((position) => (
            <SolidCard compact key={position.id} section={position.section} style={styles.positionCard}>
              <View style={styles.positionTop}>
                <View style={styles.positionIcon}>
                  <Ionicons color={sections[position.section].solidText} name={sections[position.section].icon} size={16} />
                </View>
                <View style={styles.positionName}>
                  <Text style={styles.positionTitle}>
                    {position.protocol} · {position.asset}
                  </Text>
                  <Text style={styles.positionUnits}>{position.units ?? formatUsd(position.amount)}</Text>
                </View>
                <RiskBadge onCard tier={position.riskTier} />
              </View>

              <View style={styles.positionStats}>
                <View>
                  <Text style={styles.statLabel}>VALUE</Text>
                  <Text style={styles.statValue}>{formatUsd(position.amount)}</Text>
                </View>
                <View>
                  <Text style={styles.statLabel}>APY</Text>
                  <Text style={styles.statValue}>{formatPct(position.apy)}</Text>
                </View>
                <View>
                  <Text style={styles.statLabel}>EST. / YR</Text>
                  <Text style={[styles.statValue, styles.statPositive]}>
                    +{formatUsd(position.amount * position.apy)}
                  </Text>
                </View>
              </View>

              {position.note ? (
                <View style={styles.noteRow}>
                  <Ionicons color={cardSurface.solidRiskMedium} name="pulse-outline" size={12} />
                  <Text style={styles.noteText}>{position.note}</Text>
                </View>
              ) : null}

              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { width: `${Math.min(100, (position.amount / demoDeployed) * 100)}%` },
                  ]}
                />
              </View>
                </SolidCard>
              ))}

              <SolidCard section="lending" style={styles.idleCard}>
                <View>
                  <Text style={styles.idleTitle}>Idle USDC</Text>
                  <Text style={styles.idleSub}>Not earning yet · {formatUsd(IDLE)}</Text>
                </View>
                <View style={styles.idleBadge}>
                  <Text style={styles.idleBadgeText}>0%</Text>
                </View>
              </SolidCard>
            </>
          ) : (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Deployed</Text>
                <Text style={styles.sectionCount}>Not indexed</Text>
              </View>
              <SolidCard section="staking" style={styles.idleCard}>
                <View style={styles.deployedNote}>
                  <Text style={styles.idleTitle}>No protocol positions read</Text>
                  <Text style={styles.idleSub}>
                    Your wallet holdings are above. Lending and staking positions are not indexed yet,
                    so Pearch does not guess.
                  </Text>
                </View>
              </SolidCard>
            </>
          )}

          <Text style={styles.footnote}>
            {liveMode ? 'Wallet value, holding prices and PnL from ' : 'Demo positions. Connect your wallet to see your own balances and PnL. Prices from '}
            <Text
              accessibilityRole="link"
              onPress={() => void Linking.openURL('https://www.coingecko.com')}
              style={styles.link}
            >
              CoinGecko
            </Text>
            {liveMode ? '. Holdings are read from Solana. Protocol positions are not indexed yet.' : '.'}
          </Text>
        </ScrollView>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  content: { gap: 13, paddingBottom: 32, paddingHorizontal: 18, paddingTop: 8 },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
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
  demoChip: {
    alignItems: 'center',
    backgroundColor: 'rgba(251,191,36,0.10)',
    borderColor: 'rgba(251,191,36,0.28)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  demoDot: { backgroundColor: colors.riskMed, borderRadius: 999, height: 6, width: 6 },
  liveChip: {
    backgroundColor: 'rgba(34,197,94,0.10)',
    borderColor: 'rgba(34,197,94,0.28)',
  },
  liveDot: { backgroundColor: colors.positive },
  demoText: { color: colors.riskMed, fontFamily: fonts.bodyMedium, fontSize: 10 },
  liveText: { color: colors.positive },
  summaryCard: {
    justifyContent: 'space-between',
    minHeight: 196,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  summaryTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    color: cardSurface.solidMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 8,
    letterSpacing: 1.2,
  },
  summaryAmount: {
    color: cardSurface.solidText,
    fontFamily: fonts.display,
    fontSize: 38,
    letterSpacing: -1.2,
    marginTop: 4,
  },
  summarySub: {
    color: cardSurface.solidMuted,
    fontFamily: fonts.body,
    fontSize: 11,
    marginTop: 2,
  },
  summaryBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryYear: {
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    marginTop: 3,
  },
  summaryProfit: { color: cardSurface.solidProfit },
  summaryRight: { alignItems: 'flex-end' },
  sectionHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 3,
  },
  sectionTitle: { color: colors.text, fontFamily: fonts.displaySemi, fontSize: 15 },
  sectionCount: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 10 },
  holdingsCard: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  holdingRow: {
    alignItems: 'center',
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  holdingIcon: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 9,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  holdingIconText: { color: colors.textDim, fontFamily: fonts.bodySemi, fontSize: 9 },
  holdingName: { flex: 1 },
  holdingTitle: { color: colors.text, fontFamily: fonts.bodySemi, fontSize: 12 },
  holdingSub: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 9, marginTop: 1 },
  holdingValue: { alignItems: 'flex-end' },
  holdingAmount: { color: colors.text, fontFamily: fonts.displayMedium, fontSize: 12 },
  holdingChange: { fontFamily: fonts.bodyMedium, fontSize: 9, marginTop: 1 },
  positionCard: { paddingHorizontal: 16, paddingVertical: 15 },
  positionTop: { alignItems: 'center', flexDirection: 'row', gap: 9 },
  positionIcon: {
    alignItems: 'center',
    backgroundColor: cardSurface.solidSoft,
    borderRadius: 10,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  positionName: { flex: 1 },
  positionTitle: {
    color: cardSurface.solidText,
    fontFamily: fonts.bodySemi,
    fontSize: 13,
  },
  positionUnits: {
    color: cardSurface.solidMuted,
    fontFamily: fonts.body,
    fontSize: 10,
    marginTop: 1,
  },
  positionStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  statLabel: {
    color: cardSurface.solidMuted,
    fontFamily: fonts.bodySemi,
    fontSize: 7,
    letterSpacing: 1,
  },
  statValue: {
    color: cardSurface.solidText,
    fontFamily: fonts.displayMedium,
    fontSize: 15,
    marginTop: 2,
  },
  statPositive: { color: cardSurface.solidProfit },
  noteRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    marginTop: 10,
  },
  noteText: {
    color: cardSurface.solidRiskMedium,
    fontFamily: fonts.body,
    fontSize: 9,
  },
  barTrack: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 999,
    height: 4,
    marginTop: 10,
    overflow: 'hidden',
  },
  barFill: { backgroundColor: 'rgba(255,255,255,0.72)', borderRadius: 999, height: 4 },
  idleCard: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  deployedNote: { flex: 1, gap: 1, paddingRight: 4 },
  idleTitle: { color: cardSurface.solidText, fontFamily: fonts.bodySemi, fontSize: 13 },
  idleSub: { color: cardSurface.solidMuted, fontFamily: fonts.body, fontSize: 10, marginTop: 2 },
  idleBadge: {
    backgroundColor: cardSurface.solidSoft,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  idleBadgeText: { color: cardSurface.solidText, fontFamily: fonts.bodySemi, fontSize: 11 },
  link: { color: '#2E4BD8', textDecorationLine: 'underline' },
  footnote: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 9,
    lineHeight: 14,
    textAlign: 'center',
  },
})
