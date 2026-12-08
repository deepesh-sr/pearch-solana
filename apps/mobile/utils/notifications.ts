import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'

export const ALERT_CHANNEL = 'pearch-alerts'

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
})

async function ensurePermission(): Promise<void> {
  const current = await Notifications.getPermissionsAsync()
  if (current.granted) return
  const requested = await Notifications.requestPermissionsAsync()
  if (!requested.granted) throw new Error('Notification permission was not granted')
}

/** Local demo alert. Remote FCM push is wired separately once Firebase is configured. */
export async function scheduleDemoAlert(params: {
  cardId: string
  title: string
  body: string
}): Promise<void> {
  await ensurePermission()
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ALERT_CHANNEL, {
      name: 'Pearch alerts',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#5EEAD4',
    })
  }
  await Notifications.scheduleNotificationAsync({
    content: {
      title: params.title,
      body: params.body,
      data: { cardId: params.cardId },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
      channelId: Platform.OS === 'android' ? ALERT_CHANNEL : undefined,
    },
  })
}
