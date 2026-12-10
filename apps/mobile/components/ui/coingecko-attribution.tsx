import { Linking, Pressable, StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native'
import { fonts } from '@/theme/tokens'

interface CoinGeckoAttributionProps {
  label?: string
  style?: StyleProp<TextStyle>
}

/** Visible text attribution with the required hyperlink to CoinGecko. */
export function CoinGeckoAttribution({
  label = 'Powered by CoinGecko',
  style,
}: CoinGeckoAttributionProps) {
  return (
    <Pressable
      accessibilityRole="link"
      hitSlop={6}
      onPress={() => void Linking.openURL('https://www.coingecko.com')}
    >
      <Text style={[styles.text, style]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  text: {
    color: '#2E4BD8',
    fontFamily: fonts.bodyMedium,
    fontSize: 8,
    textDecorationLine: 'underline',
  },
})
