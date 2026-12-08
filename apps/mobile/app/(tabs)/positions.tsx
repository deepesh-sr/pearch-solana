import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AuroraBackground } from '@/components/ui/aurora-background'
import { GradientCard } from '@/components/ui/gradient-card'
import { RiskBadge } from '@/components/ui/risk-badge'
import { colors, fonts, sections, type RiskTier, type SectionKey } from '@/theme/tokens'
import { formatInr, formatPct } from '@/utils/format'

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
    amount: 42_000,
    apy: 0.0304,
    riskTier: 'low',
    note: 'rate fell 70 bps vs 30d avg',
  },
  {
    id: 'marginfi-sol',
    section: 'lending',
    protocol: 'MarginFi',
    asset: 'SOL',
    amount: 18_000,
    apy: 0.0454,
    riskTier: 'medium',
    note: 'smaller pool — watch liquidity',
  },
  {
    id: 'marinade-msol',
    section: 'staking',
    protocol: 'Marinade',
    asset: 'mSOL',
    amount: 7_200,
    apy: 0.0355,
    riskTier: 'low',
    units: '1.24 mSOL',
    note: 'market-based estimate',
  },
]

const IDLE = 12_000

export default function PositionsScreen() {
  const total = POSITIONS.reduce((sum, position) => sum + position.amount, 0) + IDLE
  const deployed = total - IDLE
  const yearly = POSITIONS.reduce((sum, position) => sum + position.amount * position.apy, 0)

  return (
    <View style={styles.root}>
      <AuroraBackground />
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.eyebrow}>YOUR MONEY</Text>
              <Text style={styles.title}>Positions</Text>
            </View>
            <View style={styles.demoChip}>
              <View style={styles.demoDot} />
              <Text style={styles.demoText}>Demo</Text>
            </View>
          </View>

          <GradientCard section="lending" size="hero" style={styles.summaryCard}>
            <View style={styles.summaryTop}>
              <Text style={styles.summaryLabel}>TOTAL WATCHED</Text>
              <Ionicons color={colors.textDim} name="eye-outline" size={16} />
            </View>
            <View>
              <Text style={styles.summaryAmount}>{formatInr(total)}</Text>
              <Text style={styles.summarySub}>
                {formatInr(deployed, { compact: true })} deployed · {formatInr(IDLE, { compact: true })} idle
              </Text>
            </View>
            <View style={styles.summaryBottom}>
              <View>
                <Text style={styles.summaryLabel}>EST. YEARLY</Text>
                <Text style={styles.summaryYear}>{formatInr(yearly)}</Text>
              </View>
              <View style={styles.summaryRight}>
                <Text style={styles.summaryLabel}>BLENDED APY</Text>
                <Text style={styles.summaryYear}>{formatPct(yearly / total)}</Text>
              </View>
            </View>
          </GradientCard>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Deployed</Text>
            <Text style={styles.sectionCount}>{POSITIONS.length} positions</Text>
          </View>

          {POSITIONS.map((position) => (
            <GradientCard key={position.id} section={position.section} size="medium">
              <View style={styles.positionTop}>
                <View style={styles.positionIcon}>
                  <Ionicons color={sections[position.section].hue} name={sections[position.section].icon} size={16} />
                </View>
                <View style={styles.positionName}>
                  <Text style={styles.positionTitle}>
                    {position.protocol} · {position.asset}
                  </Text>
                  <Text style={styles.positionUnits}>
                    {position.units ?? formatInr(position.amount)}
                  </Text>
                </View>
                <RiskBadge tier={position.riskTier} />
              </View>

              <View style={styles.positionStats}>
                <View>
                  <Text style={styles.statLabel}>VALUE</Text>
                  <Text style={styles.statValue}>{formatInr(position.amount)}</Text>
                </View>
                <View>
                  <Text style={styles.statLabel}>APY</Text>
                  <Text style={styles.statValue}>{formatPct(position.apy)}</Text>
                </View>
                <View>
                  <Text style={styles.statLabel}>EST. / YR</Text>
                  <Text style={[styles.statValue, styles.statPositive]}>
                    +{formatInr(position.amount * position.apy)}
                  </Text>
                </View>
              </View>

              {position.note ? (
                <View style={styles.noteRow}>
                  <Ionicons color={colors.riskMed} name="pulse-outline" size={12} />
                  <Text style={styles.noteText}>{position.note}</Text>
                </View>
              ) : null}

              <View style={styles.barTrack}>
                <LinearGradient
                  colors={[sections[position.section].hue, 'rgba(255,255,255,0.10)']}
                  end={{ x: 1, y: 0 }}
                  start={{ x: 0, y: 0 }}
                  style={[styles.barFill, { width: `${Math.min(100, (position.amount / deployed) * 100)}%` }]}
                />
              </View>
            </GradientCard>
          ))}

          <View style={styles.idleCard}>
            <View>
              <Text style={styles.idleTitle}>Idle USDC</Text>
              <Text style={styles.idleSub}>Not earning yet · {formatInr(IDLE)}</Text>
            </View>
            <View style={styles.idleBadge}>
              <Text style={styles.idleBadgeText}>0%</Text>
            </View>
          </View>

          <Text style={styles.footnote}>
            Demo positions until wallet connect. Once connected, this screen reads your real balances.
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
  demoText: { color: colors.riskMed, fontFamily: fonts.bodyMedium, fontSize: 10 },
  summaryCard: { minHeight: 196 },
  summaryTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 8,
    letterSpacing: 1.2,
  },
  summaryAmount: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 38,
    letterSpacing: -1.2,
    marginTop: 4,
  },
  summarySub: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 11,
    marginTop: 2,
  },
  summaryBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryYear: {
    color: colors.positive,
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    marginTop: 3,
  },
  summaryRight: { alignItems: 'flex-end' },
  sectionHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 3,
  },
  sectionTitle: { color: colors.text, fontFamily: fonts.displaySemi, fontSize: 15 },
  sectionCount: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 10 },
  positionTop: { alignItems: 'center', flexDirection: 'row', gap: 9 },
  positionIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 10,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  positionName: { flex: 1 },
  positionTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 13,
  },
  positionUnits: {
    color: colors.textFaint,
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
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 7,
    letterSpacing: 1,
  },
  statValue: {
    color: colors.text,
    fontFamily: fonts.displayMedium,
    fontSize: 15,
    marginTop: 2,
  },
  statPositive: { color: colors.positive },
  noteRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    marginTop: 10,
  },
  noteText: {
    color: colors.riskMed,
    fontFamily: fonts.body,
    fontSize: 9,
  },
  barTrack: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 999,
    height: 4,
    marginTop: 10,
    overflow: 'hidden',
  },
  barFill: { borderRadius: 999, height: 4 },
  idleCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 15,
  },
  idleTitle: { color: colors.text, fontFamily: fonts.bodySemi, fontSize: 13 },
  idleSub: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 10, marginTop: 2 },
  idleBadge: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  idleBadgeText: { color: colors.textDim, fontFamily: fonts.bodySemi, fontSize: 11 },
  footnote: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 9,
    lineHeight: 14,
    textAlign: 'center',
  },
})
