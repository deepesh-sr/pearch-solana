import type { PropsWithChildren } from 'react'
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { radii, sections, type SectionKey } from '@/theme/tokens'

interface SolidCardProps extends PropsWithChildren {
  section: SectionKey
  onPress?: () => void
  style?: StyleProp<ViewStyle>
  /** Smaller arc for square cards. */
  compact?: boolean
}

/** Solid card with dark text and a soft same-tone arc, reference style. */
export function SolidCard({ children, section, onPress, style, compact }: SolidCardProps) {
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
      <View
        pointerEvents="none"
        style={[
          styles.arc,
          compact ? styles.arcCompact : null,
          { borderColor: palette.solidArc },
        ]}
      />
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
  arc: {
    borderRadius: 160,
    borderWidth: 34,
    height: 280,
    position: 'absolute',
    right: -92,
    top: -120,
    width: 280,
  },
  arcCompact: {
    borderRadius: 120,
    borderWidth: 22,
    height: 200,
    position: 'absolute',
    right: -70,
    top: -84,
    width: 200,
  },
})
