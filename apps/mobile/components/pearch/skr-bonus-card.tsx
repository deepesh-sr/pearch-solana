import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { SolidCard } from '@/components/ui/solid-card'
import type { SkrStaking } from '@/data/types'
import { colors, fonts, sections } from '@/theme/tokens'
import { formatUsd } from '@/utils/format'

interface SkrBonusCardProps {
  skr: SkrStaking
  onPress: () => void
  style?: StyleProp<ViewStyle>
}

export function SkrBonusCard({ skr, onPress, style }: SkrBonusCardProps) {
  const palette = sections.seeker
  const apy = skr.apy !== null ? `${skr.apy.toFixed(1)}%` : '-'
  const price = skr.priceUsd !== null ? formatUsd(skr.priceUsd, { decimals: 4 }) : '-'
  const change = skr.change24hPct

  return (
    <SolidCard onPress={onPress} section="seeker" style={[styles.card, style]}>
      <View style={styles.topRow}>
        <View style={styles.labelRow}>
          <Ionicons color={palette.solidText} name="sparkles-outline" size={13} />
          <Text style={[styles.label, { color: palette.solidText }]}>SEEKER BONUS</Text>
        </View>
        <Text numberOfLines={1} style={[styles.source, { color: palette.solidMuted }]}>
          CoinGecko + SKR
        </Text>
      </View>

      <View style={styles.mainRow}>
        <View style={styles.left}>
          <Text style={[styles.title, { color: palette.solidText }]}>SKR staking</Text>
          <View style={styles.apyRow}>
            <Text style={[styles.apy, { color: palette.solidText }]}>{apy}</Text>
            <Text style={[styles.apyLabel, { color: palette.solidMuted }]}>APY in SKR</Text>
          </View>
        </View>
        <View style={styles.right}>
          <Text style={[styles.price, { color: palette.solidText }]}>{price}</Text>
          {change !== null ? (
            <Text
              style={[
                styles.change,
                { color: change >= 0 ? colors.profitOnLight : colors.lossOnLight },
              ]}
            >
              {change >= 0 ? '+' : ''}
              {change.toFixed(2)}% 24h
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.riskRow}>
        {['Paid in SKR', 'Price risk', '48h cooldown'].map((label) => (
          <Text
            key={label}
            style={[
              styles.riskPill,
              {
                backgroundColor: palette.solidSoft,
                borderColor: palette.solidBorder,
                color: palette.solidMuted,
              },
            ]}
          >
            {label}
          </Text>
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerText, { color: palette.solidMuted }]}>
          Inflation-funded, not USD yield
        </Text>
        <Ionicons color={palette.solidText} name="arrow-forward" size={15} />
      </View>
    </SolidCard>
  )
}

const styles = StyleSheet.create({
  card: {
    gap: 10,
    minHeight: 168,
    paddingHorizontal: 18,
    paddingVertical: 16,
    width: '100%',
  },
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
  source: { flexShrink: 1, fontFamily: fonts.body, fontSize: 8, textAlign: 'right' },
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
