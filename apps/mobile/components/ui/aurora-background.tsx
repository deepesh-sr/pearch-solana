import { StyleSheet, View } from 'react-native'
import { colors } from '@/theme/tokens'

/** Flat app background. No animated orbs, no gradients. */
export function AuroraBackground() {
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.bg]} />
}

const styles = StyleSheet.create({
  bg: { backgroundColor: colors.bg },
})
