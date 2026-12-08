import { LinearGradient } from 'expo-linear-gradient'
import { useEffect } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated'

/** Slow, fluid aurora behind every screen. No flat fills. */
export function AuroraBackground() {
  const drift = useSharedValue(0)

  useEffect(() => {
    drift.value = withRepeat(
      withTiming(1, { duration: 22_000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    )
  }, [drift])

  const teal = useAnimatedStyle(() => ({
    transform: [
      { translateX: -30 + drift.value * 70 },
      { translateY: drift.value * 36 },
      { scale: 1 + drift.value * 0.08 },
    ],
  }))
  const violet = useAnimatedStyle(() => ({
    transform: [
      { translateX: 40 - drift.value * 64 },
      { translateY: -20 + drift.value * 42 },
      { scale: 1.05 - drift.value * 0.06 },
    ],
  }))
  const blue = useAnimatedStyle(() => ({
    transform: [
      { translateX: -20 + drift.value * 40 },
      { translateY: 30 - drift.value * 26 },
      { scale: 0.9 + drift.value * 0.1 },
    ],
  }))

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['#06080C', '#0A1018', '#06080C']} style={StyleSheet.absoluteFill} />
      <Animated.View style={[styles.blob, styles.tealBlob, teal]}>
        <LinearGradient
          colors={['rgba(45,212,191,0.30)', 'rgba(45,212,191,0.06)', 'rgba(45,212,191,0)']}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View style={[styles.blob, styles.violetBlob, violet]}>
        <LinearGradient
          colors={['rgba(167,139,250,0.28)', 'rgba(167,139,250,0.05)', 'rgba(167,139,250,0)']}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View style={[styles.blob, styles.blueBlob, blue]}>
        <LinearGradient
          colors={['rgba(96,165,250,0.18)', 'rgba(96,165,250,0.03)', 'rgba(96,165,250,0)']}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  blob: {
    position: 'absolute',
    width: 420,
    height: 420,
    borderRadius: 999,
    overflow: 'hidden',
  },
  tealBlob: { top: -170, left: -150 },
  violetBlob: { top: 120, right: -180 },
  blueBlob: { bottom: -220, left: 20 },
})
