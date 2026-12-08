import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import type { ComponentProps } from 'react'
import { Pressable, StyleSheet, Text } from 'react-native'
import { colors, fonts } from '@/theme/tokens'

interface GradientButtonProps {
  label: string
  onPress: () => void
  icon?: ComponentProps<typeof Ionicons>['name']
  disabled?: boolean
  compact?: boolean
}

/** Brand gradient: teal → violet. Dark text keeps contrast on the bright end. */
export function GradientButton({ label, onPress, icon, disabled, compact }: GradientButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.wrap, pressed ? styles.pressed : null, disabled ? styles.disabled : null]}
    >
      <LinearGradient
        colors={['#5EEAD4', '#7DD3FC', '#A78BFA']}
        end={{ x: 1, y: 1 }}
        start={{ x: 0, y: 0 }}
        style={[styles.fill, compact ? styles.compact : null]}
      >
        {icon ? <Ionicons color="#061018" name={icon} size={17} /> : null}
        <Text style={styles.label}>{label}</Text>
      </LinearGradient>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 15,
  },
  compact: {
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  label: {
    color: '#061018',
    fontFamily: fonts.bodySemi,
    fontSize: 14,
    letterSpacing: 0.1,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.45,
  },
})
