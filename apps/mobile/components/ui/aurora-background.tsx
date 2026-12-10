import { LinearGradient } from 'expo-linear-gradient'
import { StyleSheet, View } from 'react-native'

/** Light cloudy background: soft blue base with white cloud washes. */
export function AuroraBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={['#F8FBFF', '#E9F0FF', '#DCE7FF']}
        end={{ x: 0.9, y: 1 }}
        start={{ x: 0.15, y: 0 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.35)', 'rgba(255,255,255,0)']}
        end={{ x: 0.9, y: 1 }}
        start={{ x: 0.1, y: 0 }}
        style={[styles.cloud, styles.cloudA]}
      />
      <LinearGradient
        colors={['rgba(255,255,255,0.85)', 'rgba(255,255,255,0.25)', 'rgba(255,255,255,0)']}
        end={{ x: 0.1, y: 0.9 }}
        start={{ x: 0.9, y: 0 }}
        style={[styles.cloud, styles.cloudB]}
      />
      <LinearGradient
        colors={['rgba(255,255,255,0.7)', 'rgba(255,255,255,0.18)', 'rgba(255,255,255,0)']}
        end={{ x: 0.5, y: 0 }}
        start={{ x: 0.5, y: 1 }}
        style={[styles.cloud, styles.cloudC]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  cloud: {
    borderRadius: 999,
    position: 'absolute',
  },
  cloudA: { height: 520, left: -180, top: -170, width: 520 },
  cloudB: { height: 460, right: -170, top: 210, width: 460 },
  cloudC: { bottom: -210, height: 480, left: 30, width: 480 },
})
