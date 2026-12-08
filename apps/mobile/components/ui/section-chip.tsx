import { Pressable, StyleSheet, Text } from 'react-native'
import { cardSurface, colors, fonts, type SectionKey } from '@/theme/tokens'

interface SectionChipProps {
  label: string
  active: boolean
  onPress: () => void
  section?: SectionKey
}

export function SectionChip({ label, active, onPress }: SectionChipProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active
          ? {
              backgroundColor: cardSurface.solid,
              borderColor: cardSurface.solid,
            }
          : null,
        pressed ? styles.pressed : null,
      ]}
    >
      <Text style={[styles.label, active ? styles.labelActive : null]}>{label}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  label: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
  },
  labelActive: {
    color: colors.text,
  },
  pressed: {
    opacity: 0.75,
  },
})
