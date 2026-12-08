import { Ionicons } from '@expo/vector-icons'
import { StyleSheet, Text, View } from 'react-native'
import { fonts, riskStyles, type RiskTier } from '@/theme/tokens'

export function RiskBadge({ tier }: { tier: RiskTier }) {
  const style = riskStyles[tier]
  return (
    <View style={[styles.badge, { backgroundColor: style.soft, borderColor: style.border }]}>
      <Ionicons color={style.color} name={style.icon} size={12} />
      <Text style={[styles.text, { color: style.color }]}>{style.label}</Text>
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
