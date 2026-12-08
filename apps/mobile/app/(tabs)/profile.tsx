import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { useState } from 'react'
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AuroraBackground } from '@/components/ui/aurora-background'
import { GradientButton } from '@/components/ui/gradient-button'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { DEMO_OPPORTUNITIES } from '@/data/demo'
import { scheduleDemoAlert } from '@/utils/notifications'
import { colors, fonts } from '@/theme/tokens'
import { formatAddress, formatUsd } from '@/utils/format'

function SettingRow({
  icon,
  label,
  value,
  right,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value?: string
  right?: React.ReactNode
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowIcon}>
        <Ionicons color={colors.textDim} name={icon} size={16} />
      </View>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowRight}>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
        {right}
      </View>
    </View>
  )
}

export default function ProfileScreen() {
  const { account, chain, connect, disconnect } = useSeekerWallet()
  const [alerts, setAlerts] = useState(true)
  const [demoMode, setDemoMode] = useState(true)
  const [sendingAlert, setSendingAlert] = useState(false)

  const onWalletPress = async () => {
    try {
      if (account) {
        await disconnect()
      } else {
        await connect()
      }
    } catch {
      Alert.alert(
        'Wallet did not connect',
        'Install Solflare (or another Mobile Wallet Adapter wallet) on this device, then try again. Emulators need a wallet APK too.',
      )
    }
  }

  const onTestAlert = async () => {
    if (sendingAlert) return
    setSendingAlert(true)
    try {
      const card = DEMO_OPPORTUNITIES[0]
      const yearly = Math.round((1_000 * (card.netBps ?? 0)) / 10_000)
      await scheduleDemoAlert({
        cardId: card.id,
        title: `Pearch: ${card.title}`,
        body: `${card.asset} est. ${formatUsd(yearly)} per year. Tap to review.`,
      })
      Alert.alert('Test alert scheduled', 'Background the app and wait about 3 seconds, then tap the alert.')
    } catch (e) {
      Alert.alert('Could not schedule alert', String(e).replace(/^Error:\s*/, ''))
    } finally {
      setSendingAlert(false)
    }
  }

  return (
    <View style={styles.root}>
      <AuroraBackground />
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={styles.eyebrow}>YOU</Text>
            <Text style={styles.title}>Profile</Text>
          </View>

          <LinearGradient
            colors={['rgba(94,234,212,0.18)', 'rgba(167,139,250,0.14)', 'rgba(15,22,32,0.96)']}
            end={{ x: 1, y: 1 }}
            start={{ x: 0, y: 0 }}
            style={styles.profileCard}
          >
            <View style={styles.avatarRing}>
              <LinearGradient
                colors={['#5EEAD4', '#7DD3FC', '#A78BFA']}
                end={{ x: 1, y: 1 }}
                start={{ x: 0, y: 0 }}
                style={styles.avatar}
              >
                <Text style={styles.avatarText}>P</Text>
              </LinearGradient>
            </View>
            <View style={styles.profileText}>
              <Text style={styles.profileName}>{account ? 'Connected' : 'Demo explorer'}</Text>
              <Text style={styles.profileSub}>
                {account ? formatAddress(account.address) : 'Connect to see your real positions'}
              </Text>
            </View>
            {account ? (
              <View style={styles.connectedBadge}>
                <View style={styles.connectedDot} />
                <Text style={styles.connectedText}>LIVE</Text>
              </View>
            ) : null}
          </LinearGradient>

          <GradientButton
            icon={account ? 'log-out-outline' : 'wallet-outline'}
            label={account ? 'Disconnect wallet' : 'Connect with Solflare'}
            onPress={() => void onWalletPress()}
          />
          <Text style={styles.walletHint}>
            Works with Solflare, Phantom, Seed Vault, and any Mobile Wallet Adapter wallet.
          </Text>

          <View style={styles.group}>
            <Text style={styles.groupTitle}>PREFERENCES</Text>
            <View style={styles.groupBody}>
              <SettingRow icon="globe-outline" label="Network" value={chain === 'solana:mainnet' ? 'Mainnet' : chain} />
              <View style={styles.divider} />
              <SettingRow icon="cash-outline" label="Currency" value="USD (USDC)" />
              <View style={styles.divider} />
              <SettingRow
                icon="notifications-outline"
                label="Opportunity alerts"
                right={
                  <Switch
                    onValueChange={setAlerts}
                    thumbColor={alerts ? colors.positive : colors.textFaint}
                    trackColor={{ false: 'rgba(255,255,255,0.12)', true: 'rgba(94,234,212,0.32)' }}
                    value={alerts}
                  />
                }
              />
              <View style={styles.divider} />
              <SettingRow
                icon="notifications-outline"
                label="Test alert"
                right={
                  <Pressable
                    disabled={sendingAlert}
                    onPress={() => void onTestAlert()}
                    style={({ pressed }) => [styles.testButton, pressed ? styles.pressed : null]}
                  >
                    <Text style={styles.testButtonText}>
                      {sendingAlert ? 'Sending' : 'Send'}
                    </Text>
                  </Pressable>
                }
              />
              <View style={styles.divider} />
              <SettingRow
                icon="flask-outline"
                label="Demo mode"
                right={
                  <Switch
                    onValueChange={setDemoMode}
                    thumbColor={demoMode ? colors.riskMed : colors.textFaint}
                    trackColor={{ false: 'rgba(255,255,255,0.12)', true: 'rgba(251,191,36,0.30)' }}
                    value={demoMode}
                  />
                }
              />
            </View>
          </View>

          <View style={styles.group}>
            <Text style={styles.groupTitle}>ABOUT</Text>
            <View style={styles.groupBody}>
              <SettingRow icon="shield-checkmark-outline" label="Non-custodial" value="We never hold keys" />
              <View style={styles.divider} />
              <SettingRow icon="analytics-outline" label="Market data" value="CoinGecko" />
              <View style={styles.divider} />
              <SettingRow icon="code-slash-outline" label="Version" value="0.1.0 · Long Tail" />
            </View>
          </View>

          <View style={styles.legal}>
            <Text style={styles.legalTitle}>No profit promises.</Text>
            <Text style={styles.legalText}>
              Pearch shows yield that exists now, with risk on every card. It does not predict prices.
              Every transaction is simulated and approved by you. Not financial advice.
            </Text>
          </View>

          <Pressable style={styles.attributionLink}>
            <Ionicons color={colors.textFaint} name="open-outline" size={12} />
            <Text style={styles.attributionText}>Market data by CoinGecko</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  content: { gap: 14, paddingBottom: 34, paddingHorizontal: 18, paddingTop: 8 },
  header: { gap: 2 },
  eyebrow: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1.4,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 30,
    letterSpacing: -0.8,
  },
  profileCard: {
    alignItems: 'center',
    borderColor: colors.lineStrong,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    padding: 18,
  },
  avatarRing: {
    backgroundColor: 'rgba(6,8,12,0.55)',
    borderRadius: 999,
    padding: 3,
  },
  avatar: {
    alignItems: 'center',
    borderRadius: 999,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  avatarText: {
    color: '#061018',
    fontFamily: fonts.display,
    fontSize: 24,
    marginTop: -1,
  },
  profileText: { flex: 1 },
  profileName: { color: colors.text, fontFamily: fonts.displaySemi, fontSize: 17 },
  profileSub: { color: colors.textDim, fontFamily: fonts.body, fontSize: 11, marginTop: 2 },
  connectedBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(94,234,212,0.10)',
    borderColor: 'rgba(94,234,212,0.28)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  connectedDot: { backgroundColor: colors.positive, borderRadius: 999, height: 5, width: 5 },
  connectedText: { color: colors.positive, fontFamily: fonts.bodySemi, fontSize: 8, letterSpacing: 0.8 },
  walletHint: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 9,
    lineHeight: 14,
    textAlign: 'center',
  },
  group: { gap: 7, marginTop: 4 },
  groupTitle: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 8,
    letterSpacing: 1.3,
    marginLeft: 4,
  },
  groupBody: {
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderColor: colors.line,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  rowIcon: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 9,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  rowLabel: { color: colors.text, flex: 1, fontFamily: fonts.bodyMedium, fontSize: 12 },
  rowRight: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  rowValue: { color: colors.textDim, fontFamily: fonts.body, fontSize: 11 },
  pressed: { opacity: 0.72 },
  testButton: {
    backgroundColor: 'rgba(94,234,212,0.10)',
    borderColor: 'rgba(94,234,212,0.28)',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  testButtonText: {
    color: colors.positive,
    fontFamily: fonts.bodySemi,
    fontSize: 10,
  },
  divider: { backgroundColor: colors.line, height: 1, marginLeft: 52 },
  legal: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1,
    gap: 5,
    padding: 14,
  },
  legalTitle: { color: colors.text, fontFamily: fonts.bodySemi, fontSize: 12 },
  legalText: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 10, lineHeight: 15 },
  attributionLink: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    justifyContent: 'center',
    paddingVertical: 4,
  },
  attributionText: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 9 },
})
