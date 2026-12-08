import type { PropsWithChildren } from 'react'
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { radii, sections, type SectionKey } from '@/theme/tokens'

interface SolidCardProps extends PropsWithChildren {
  section: SectionKey
  onPress?: () => void
  style?: StyleProp<ViewStyle>
  /** Kept for callers that still pass it. */
  compact?: boolean
}

/** Solid card with dark text and a small corner ring, no big pattern. */
export function SolidCard({ children, section, onPress, style }: SolidCardProps) {
  const palette = sections[section]
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      android_ripple={{ color: 'rgba(255,255,255,0.10)' }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: palette.solid, borderColor: palette.solidBorder },
        pressed && onPress ? styles.pressed : null,
        style,
      ]}
    >
      <View pointerEvents="none" style={[styles.ring, { borderColor: palette.solidArc }]} />
      {children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  pressed: { opacity: 0.92 },
  ring: {
    borderRadius: 30,
    borderWidth: 5,
    bottom: -18,
    height: 60,
    position: 'absolute',
    right: -18,
    width: 60,
  },
})
