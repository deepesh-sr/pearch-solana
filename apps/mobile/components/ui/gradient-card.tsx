import { LinearGradient } from 'expo-linear-gradient'
import type { PropsWithChildren } from 'react'
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { colors, radii, sections, type SectionKey } from '@/theme/tokens'

export type CardSize = 'hero' | 'medium' | 'small' | 'square'

interface GradientCardProps extends PropsWithChildren {
  section: SectionKey
  size?: CardSize
  onPress?: () => void
  style?: StyleProp<ViewStyle>
}

export function GradientCard({ children, section, size = 'medium', onPress, style }: GradientCardProps) {
  const palette = sections[section]
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      android_ripple={{ color: 'rgba(255,255,255,0.06)' }}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        sizeStyles[size],
        { borderColor: palette.border },
        pressed && onPress ? styles.pressed : null,
        style,
      ]}
    >
      <LinearGradient
        colors={[...palette.gradient]}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
      <View pointerEvents="none" style={styles.highlight} />
      {children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: radii.card,
    overflow: 'hidden',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  hero: {
    minHeight: 224,
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 22,
  },
  medium: {
    minHeight: 152,
    justifyContent: 'space-between',
  },
  small: {
    minHeight: 112,
    borderRadius: radii.cardSmall,
    justifyContent: 'space-between',
    paddingHorizontal: 17,
    paddingVertical: 15,
  },
  square: {
    aspectRatio: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  pressed: {
    opacity: 0.88,
  },
  highlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },
})

const sizeStyles = StyleSheet.create({
  hero: styles.hero,
  medium: styles.medium,
  small: styles.small,
  square: styles.square,
})
