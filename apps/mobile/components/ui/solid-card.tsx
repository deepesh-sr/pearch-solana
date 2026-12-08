import type { PropsWithChildren } from 'react'
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native'
import { radii, sections, type SectionKey } from '@/theme/tokens'

interface SolidCardProps extends PropsWithChildren {
  section: SectionKey
  onPress?: () => void
  style?: StyleProp<ViewStyle>
  /** Kept for square cards so callers do not need to change. */
  compact?: boolean
}

/** Solid card with dark text, flat surface, no decorative pattern. */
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
})
