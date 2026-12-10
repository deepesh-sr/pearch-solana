import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { cardSurface, fonts, riskColorOnCard, riskStyles, type RiskTier } from '@/theme/tokens'

interface RiskBadgeProps {
  tier: RiskTier
  /** Light text and chip for the solid card surface. */
  onCard?: boolean
}

export function RiskBadge({ tier, onCard }: RiskBadgeProps) {
  const style = riskStyles[tier]
  const backgroundColor = onCard ? cardSurface.solidSoft : style.soft
  const borderColor = onCard ? cardSurface.solidBorder : style.border
  const color = onCard ? riskColorOnCard(tier) : style.color

  return (
    <View style={[styles.badge, { backgroundColor, borderColor }]}>
      <Ionicons color={color} name={style.icon} size={12} />
      <Text style={[styles.text, { color }]}>{style.label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  text: {
    fontFamily: fonts.bodyMedium,
    fontSize: 10,
    letterSpacing: 0.2,
  },
})
