import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AuroraBackground } from '@/components/ui/aurora-background'
import { SectionChip } from '@/components/ui/section-chip'
import { CoinGeckoAttribution } from '@/components/ui/coingecko-attribution'
import { SolidHeroCard } from '@/components/pearch/solid-hero-card'
import { SkrBonusCard } from '@/components/pearch/skr-bonus-card'
import { OpportunitySheet } from '@/components/pearch/opportunity-sheet'
import { TransactionPreviewSheet } from '@/components/pearch/transaction-preview-sheet'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { useOpportunities } from '@/data/use-opportunities'
import { DEMO_OPPORTUNITIES } from '@/data/demo'
import type { Opportunity } from '@/data/types'
import { colors, fonts, sections, type SectionKey } from '@/theme/tokens'
import { formatAddress, formatUsd, timeAgo } from '@/utils/format'
import { subscribePendingCard } from '@/utils/pending-card'

const NOTIONALS = [
  { value: 1, label: '$1' },
  { value: 100, label: '$100' },
  { value: 1_000, label: '$1k' },
  { value: 10_000, label: '$10k' },
] as const

type Filter = 'all' | SectionKey

export default function RadarScreen() {
  const router = useRouter()
  const { cardId } = useLocalSearchParams<{ cardId?: string }>()
  const { account } = useSeekerWallet()
  const { cards, market, skr, isDemo, isFetching, refetch } = useOpportunities()
  const [notional, setNotional] = useState(1_000)
  const [customText, setCustomText] = useState('')
  const [customActive, setCustomActive] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [selected, setSelected] = useState<Opportunity | null>(null)
  const [previewCard, setPreviewCard] = useState<Opportunity | null>(null)
  const [pendingCardId, setPendingCardId] = useState<string | null>(null)
  const filtered = useMemo(
    () => (filter === 'all' ? cards : cards.filter((card) => card.section === filter)),
    [cards, filter],
  )

  const ranked = useMemo(
    () => [...filtered].sort((a, b) => (b.netBps ?? -9999) - (a.netBps ?? -9999)),
    [filtered],
  )
  const topCard = useMemo(
    () =>
      ranked.find(
        (card) => card.riskTier !== 'high' && card.annualizable && (card.netBps ?? 0) > 0,
      ) ?? ranked[0] ?? null,
    [ranked],
  )
  const ordered = useMemo(
    () => (topCard ? [topCard, ...ranked.filter((card) => card.id !== topCard.id)] : ranked),
    [ranked, topCard],
  )

  const kickerFor = (card: Opportunity) => {
    if (card.id === topCard?.id) return 'TOP OPPORTUNITY'
    if (card.kind === 'money_alert') {
      return card.subtitle.toLowerCase().includes('peg') ? 'PEG DISCOUNT' : 'MONEY ALERT'
    }
    if (card.kind === 'yield_switch') return 'YIELD SWITCH'
    return sections[card.section].label.toUpperCase()
  }

  const openCard = (card: Opportunity) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    setSelected(card)
  }

  const previewIfSwap = (card: Opportunity) => {
    if (card.action?.mintIn && card.action?.mintOut) {
      setSelected(null)
      setPreviewCard(card)
    } else {
      openCard(card)
    }
  }

  useEffect(() => subscribePendingCard(setPendingCardId), [])

  useEffect(() => {
    if (!pendingCardId) return
    const card = [...cards, ...DEMO_OPPORTUNITIES].find((item) => item.id === pendingCardId)
    if (card) {
      setSelected(card)
      setPendingCardId(null)
    }
  }, [pendingCardId, cards])

  useEffect(() => {
    const id = Array.isArray(cardId) ? cardId[0] : cardId
    if (!id) return
    const card = [...cards, ...DEMO_OPPORTUNITIES].find((item) => item.id === id)
    if (card) {
      setSelected(card)
      router.setParams({ cardId: '' })
    }
  }, [cardId, cards, router])

  return (
    <View style={styles.root}>
      <AuroraBackground />
      <SafeAreaView edges={['top']} style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              onRefresh={() => void refetch()}
              refreshing={isFetching}
              tintColor={colors.text}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.brandRow}>
              <Image
                accessibilityLabel="Pearch logo"
                source={require('../../assets/images/logo-circle.png')}
                style={styles.logo}
              />
              <View style={styles.brandText}>
                <Text style={styles.brand}>PEARCH</Text>
                <Text style={styles.tagline}>yield radar for Solana</Text>
                <CoinGeckoAttribution style={styles.brandAttribution} />
              </View>
              <Pressable
                onPress={() => router.push('/profile')}
                style={({ pressed }) => [styles.walletChip, pressed ? styles.pressed : null]}
              >
                <View style={[styles.walletDot, !account ? styles.walletDotOff : null]} />
                <Text style={styles.walletText}>
                  {account ? formatAddress(account.address) : 'Connect'}
                </Text>
              </Pressable>
            </View>

            <View style={styles.marketStrip}>
              <View style={styles.marketLeft}>
                <View style={[styles.statusDot, isDemo ? styles.statusDotDemo : null]} />
                <Text style={styles.marketLabel}>SOL</Text>
                <Text style={styles.marketValue}>{formatUsd(market.solUsd, { decimals: 2 })}</Text>
              </View>
              <Text
                style={[
                  styles.marketChange,
                  { color: market.change24hPct >= 0 ? colors.positive : colors.negative },
                ]}
              >
                {market.change24hPct >= 0 ? '+' : ''}
                {market.change24hPct.toFixed(2)}% 24h
              </Text>
              <View style={styles.statusSpacer} />
              <Text style={styles.marketSource}>Updated {timeAgo(market.updatedAt)}</Text>
            </View>
          </View>

          <View style={styles.notionalBlock}>
            <View style={styles.notionalTop}>
              <Text style={styles.notionalLabel}>If I move</Text>
              <View style={styles.notionalRow}>
                {NOTIONALS.map((option) => {
                  const active = !customActive && option.value === notional
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => {
                        void Haptics.selectionAsync()
                        setNotional(option.value)
                        setCustomActive(false)
                        setCustomText('')
                      }}
                      style={[styles.notionalChip, active ? styles.notionalChipActive : null]}
                    >
                      <Text style={[styles.notionalText, active ? styles.notionalTextActive : null]}>
                        {option.label}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            </View>
            <View style={styles.customRow}>
              <Text style={styles.customLabel}>Custom</Text>
              <View style={styles.customInputWrap}>
                <Text style={styles.customDollar}>$</Text>
                <TextInput
                  keyboardType="decimal-pad"
                  placeholder="250"
                  placeholderTextColor={colors.textFaint}
                  value={customText}
                  onChangeText={(text) => {
                    setCustomText(text)
                    const value = Number(text.replace(',', '.'))
                    if (Number.isFinite(value) && value >= 1 && value <= 1_000_000) {
                      setNotional(value)
                      setCustomActive(true)
                    }
                  }}
                  style={styles.customInput}
                />
                <Text style={styles.customUnit}>USD</Text>
              </View>
            </View>
          </View>
          <ScrollView
            contentContainerStyle={styles.filterRow}
            horizontal
            showsHorizontalScrollIndicator={false}
          >
            <SectionChip active={filter === 'all'} label="All" onPress={() => setFilter('all')} />
            <SectionChip
              active={filter === 'lending'}
              label="Lending"
              onPress={() => setFilter('lending')}
              section="lending"
            />
            <SectionChip
              active={filter === 'staking'}
              label="Staking"
              onPress={() => setFilter('staking')}
              section="staking"
            />
          </ScrollView>

          {filter === 'staking' && !filtered.some((card) => card.kind === 'yield_switch') ? (
            <View style={styles.lstEmpty}>
              <Ionicons color={colors.textFaint} name="trending-up-outline" size={16} />
              <Text style={styles.lstEmptyText}>
                No LST rotation above 1.5% after costs right now. Live LST prices are in Market.
              </Text>
            </View>
          ) : null}

          {ordered.length ? (
            <View style={styles.stack}>
              {ordered.map((card) => (
                <SolidHeroCard
                  key={card.id}
                  card={card}
                  kicker={kickerFor(card)}
                  notional={notional}
                  onPress={() => openCard(card)}
                  onPreview={() => previewIfSwap(card)}
                />
              ))}
            </View>
          ) : null}

          {!ordered.length ? (
            <View style={styles.empty}>
              <Ionicons color={colors.textFaint} name="sparkles-outline" size={22} />
              <Text style={styles.emptyTitle}>Nothing new in this section</Text>
              <Text style={styles.emptyText}>
                Rates move every few minutes. Pull down to refresh.
              </Text>
            </View>
          ) : null}

          {skr ? (
            <SkrBonusCard
              skr={skr}
              onPress={() => void Linking.openURL('https://stake.solanamobile.com/')}
              style={styles.fullWidth}
            />
          ) : null}

          <Text style={styles.attribution}>
            Market data provided by{' '}
            <Text
              accessibilityRole="link"
              onPress={() => void Linking.openURL('https://www.coingecko.com')}
              style={styles.attributionLinkText}
            >
              CoinGecko
            </Text>{' '}
            · protocol data from Kamino, MarginFi, Marinade, Jito, Sanctum
          </Text>
        </ScrollView>
      </SafeAreaView>

      <OpportunitySheet
        card={selected}
        notional={notional}
        onClose={() => setSelected(null)}
        onPreview={(card) => {
          setSelected(null)
          if (card.action?.mintIn && card.action?.mintOut) {
            setPreviewCard(card)
          } else {
            Alert.alert(
              'Lending moves are two steps',
              'Withdraw from the current protocol, then deposit into the new one. Pearch does not build those two instructions yet. The swap preview is available on yield switch and peg cards.',
            )
          }
        }}
      />

      <TransactionPreviewSheet
        card={previewCard}
        notional={notional}
        onClose={() => setPreviewCard(null)}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  safe: { flex: 1 },
  content: {
    gap: 10,
    paddingBottom: 96,
    paddingHorizontal: 22,
    paddingTop: 6,
  },
  header: { gap: 8 },
  brandRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  logo: {
    borderRadius: 17,
    height: 34,
    width: 34,
  },
  brandAttribution: { marginTop: 3 },
  brandText: { flex: 1 },
  brand: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 15,
    letterSpacing: 2.4,
  },
  tagline: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 9,
    letterSpacing: 0.4,
  },
  walletChip: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  pressed: { opacity: 0.72 },
  walletDot: {
    backgroundColor: colors.positive,
    borderRadius: 999,
    height: 6,
    width: 6,
  },
  walletDotOff: { backgroundColor: colors.riskMed },
  walletText: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 10,
  },
  headline: {
    color: colors.text,
    fontFamily: fonts.display,
    fontSize: 27,
    letterSpacing: -0.9,
    lineHeight: 31,
    marginTop: 6,
  },
  headlineAccent: {
    color: colors.positive,
  },
  sub: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
    maxWidth: 320,
  },
  statusRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    marginTop: 2,
  },
  statusDot: {
    backgroundColor: colors.positive,
    borderRadius: 999,
    height: 6,
    width: 6,
  },
  statusDotDemo: { backgroundColor: colors.riskMed },
  statusText: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 9,
  },
  statusSpacer: { flex: 1 },
  marketStrip: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  marketLeft: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 6,
  },
  marketLabel: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1,
  },
  marketValue: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  marketChange: {
    fontFamily: fonts.bodySemi,
    fontSize: 10,
  },
  marketSource: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 8,
  },
  notionalBlock: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: 1,
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  notionalTop: { alignItems: 'center', flexDirection: 'row', gap: 10 },
  customRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  customLabel: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1,
  },
  customInputWrap: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  customDollar: { color: colors.textDim, fontFamily: fonts.bodySemi, fontSize: 12 },
  customInput: {
    color: colors.text,
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    height: 20,
    padding: 0,
  },
  customUnit: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 8 },
  notionalLabel: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1,
  },
  notionalRow: { flex: 1, flexDirection: 'row', gap: 6 },
  notionalChip: {
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 7,
  },
  notionalChipActive: {
    backgroundColor: colors.surfaceRaised,
    borderColor: colors.lineStrong,
  },
  notionalText: {
    color: colors.textDim,
    fontFamily: fonts.bodyMedium,
    fontSize: 12,
    textAlign: 'center',
  },
  notionalTextActive: { color: colors.text },
  filterRow: { gap: 7, paddingVertical: 2 },
  sectionHeader: {
    alignItems: 'baseline',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 0,
  },
  sectionTitle: {
    color: colors.text,
    fontFamily: fonts.displaySemi,
    fontSize: 16,
  },
  sectionCount: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 10,
  },
  stack: { gap: 12 },
  lstEmpty: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  lstEmptyText: {
    color: colors.textDim,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 15,
  },
  fullWidth: { width: '100%' },
  moreText: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 10,
    marginTop: -4,
    textAlign: 'center',
  },
  empty: {
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
    padding: 24,
  },
  emptyTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 13,
  },
  emptyText: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 11,
    textAlign: 'center',
  },
  attribution: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 9,
    lineHeight: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  attributionLinkText: {
    color: '#2E4BD8',
    textDecorationLine: 'underline',
  },
})
