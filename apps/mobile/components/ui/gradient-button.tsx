import { Ionicons } from '@expo/vector-icons'
import type { ComponentProps } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { fonts } from '@/theme/tokens'

interface GradientButtonProps {
  label: string
  onPress: () => void
  icon?: ComponentProps<typeof Ionicons>['name']
  disabled?: boolean
  compact?: boolean
}

/** Primary button: solid accent, no gradient. */
export function GradientButton({ label, onPress, icon, disabled, compact }: GradientButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.wrap, pressed ? styles.pressed : null, disabled ? styles.disabled : null]}
    >
      <View style={[styles.fill, compact ? styles.compact : null]}>
        {icon ? <Ionicons color="#FFFFFF" name={icon} size={17} /> : null}
        <Text style={styles.label}>{label}</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: '#4460EE',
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
    color: '#FFFFFF',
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
