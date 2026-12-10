import { Stack, useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import * as Notifications from 'expo-notifications'
import { useEffect } from 'react'
import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk'
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
} from '@expo-google-fonts/inter'
import 'react-native-reanimated'
import { AppProviders } from '@/components/app-providers'
import { colors } from '@/theme/tokens'
import { openPendingCard } from '@/utils/pending-card'

export default function RootLayout() {
  const router = useRouter()
  const [loaded] = useFonts({
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  })

  useEffect(() => {
    const openCard = (response: Notifications.NotificationResponse | null) => {
      const cardId = response?.notification.request.content.data?.cardId
      if (typeof cardId === 'string' && cardId.length > 0) {
        openPendingCard(cardId)
        router.push('/')
      }
    }
    const sub = Notifications.addNotificationResponseReceivedListener(openCard)
    void Notifications.getLastNotificationResponseAsync().then(openCard)
    return () => sub.remove()
  }, [router])

  if (!loaded) return null

  return (
    <AppProviders>
      <Stack screenOptions={{ contentStyle: { backgroundColor: colors.bg }, headerShown: false }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="dark" />
    </AppProviders>
  )
}
