import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { GradientCard } from '@/components/ui/gradient-card'
import type { SkrStaking } from '@/data/types'
import { colors, fonts } from '@/theme/tokens'
import { formatUsd } from '@/utils/format'

interface SkrBonusCardProps {
  skr: SkrStaking
  onPress: () => void
}

export function SkrBonusCard({ skr, onPress }: SkrBonusCardProps) {
  const apy = skr.apy !== null ? `${skr.apy.toFixed(1)}%` : '-'
  const price = skr.priceUsd !== null ? formatUsd(skr.priceUsd, { decimals: 4 }) : '-'
  const change = skr.change24hPct

  return (
    <GradientCard onPress={onPress} section="seeker" size="medium" style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.labelRow}>
          <Ionicons color="#F5C76A" name="sparkles-outline" size={13} />
          <Text style={styles.label}>SEEKER BONUS</Text>
        </View>
        <Text style={styles.source}>CoinGecko + Solana Mobile</Text>
      </View>

      <View style={styles.mainRow}>
        <View style={styles.left}>
          <Text style={styles.title}>SKR staking</Text>
          <View style={styles.apyRow}>
            <Text style={styles.apy}>{apy}</Text>
            <Text style={styles.apyLabel}>APY in SKR</Text>
          </View>
        </View>
        <View style={styles.right}>
          <Text style={styles.price}>{price}</Text>
          {change !== null ? (
            <Text style={[styles.change, { color: change >= 0 ? colors.positive : colors.negative }]}>
              {change >= 0 ? '+' : ''}
              {change.toFixed(2)}% 24h
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.riskRow}>
        <Text style={styles.riskPill}>Paid in SKR</Text>
        <Text style={styles.riskPill}>Price risk</Text>
        <Text style={styles.riskPill}>48h cooldown</Text>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Inflation-funded, not USD yield</Text>
        <Ionicons color="#F5C76A" name="arrow-forward" size={15} />
      </View>
    </GradientCard>
  )
}

const styles = StyleSheet.create({
  card: { minHeight: 178, gap: 10 },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  labelRow: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  label: {
    color: '#F5C76A',
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  source: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 8 },
  mainRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  left: { flex: 1 },
  title: { color: colors.text, fontFamily: fonts.displaySemi, fontSize: 18 },
  apyRow: { alignItems: 'baseline', flexDirection: 'row', gap: 6, marginTop: 2 },
  apy: {
    color: '#F5C76A',
    fontFamily: fonts.display,
    fontSize: 32,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.8,
  },
  apyLabel: { color: colors.textDim, fontFamily: fonts.bodyMedium, fontSize: 10 },
  right: { alignItems: 'flex-end', gap: 2 },
  price: { color: colors.text, fontFamily: fonts.displayMedium, fontSize: 14 },
  change: { fontFamily: fonts.bodyMedium, fontSize: 10 },
  riskRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  riskPill: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderColor: 'rgba(245,199,106,0.24)',
    borderRadius: 999,
    borderWidth: 1,
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 9,
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  footer: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  footerText: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 9 },
})
