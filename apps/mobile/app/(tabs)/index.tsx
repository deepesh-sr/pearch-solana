import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import * as Haptics from 'expo-haptics'
import { useRouter, useLocalSearchParams } from 'expo-router'
import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { AuroraBackground } from '@/components/ui/aurora-background'
import { SectionChip } from '@/components/ui/section-chip'
import { SquareOpportunityCard } from '@/components/pearch/square-opportunity-card'
import { SolidHeroCard } from '@/components/pearch/solid-hero-card'
import { SkrBonusCard } from '@/components/pearch/skr-bonus-card'
import { OpportunitySheet } from '@/components/pearch/opportunity-sheet'
import { TransactionPreviewSheet } from '@/components/pearch/transaction-preview-sheet'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { useOpportunities } from '@/data/use-opportunities'
import { DEMO_OPPORTUNITIES } from '@/data/demo'
import type { Opportunity } from '@/data/types'
import { colors, fonts, type SectionKey } from '@/theme/tokens'
import { formatAddress, formatUsd } from '@/utils/format'

const NOTIONALS = [
  { value: 100, label: '$100' },
  { value: 1_000, label: '$1k' },
  { value: 10_000, label: '$10k' },
] as const

type Filter = 'all' | SectionKey

export default function RadarScreen() {
  const router = useRouter()
  const { cardId } = useLocalSearchParams<{ cardId?: string }>()
  const { account } = useSeekerWallet()
  const { cards, market, insights, skr, isDemo, isFetching, refetch } = useOpportunities()
  const [notional, setNotional] = useState(1_000)
  const [pulseOpen, setPulseOpen] = useState(false)
  const insight = insights?.[0]
  const [filter, setFilter] = useState<Filter>('all')
  const [selected, setSelected] = useState<Opportunity | null>(null)
  const [previewCard, setPreviewCard] = useState<Opportunity | null>(null)
  const { width } = useWindowDimensions()
  const gridGap = 12
  const cardWidth = (width - 44 - gridGap) / 2
  const contentWidth = cardWidth * 2 + gridGap

  const filtered = useMemo(
    () => (filter === 'all' ? cards : cards.filter((card) => card.section === filter)),
    [cards, filter],
  )

  const ranked = useMemo(
    () => [...filtered].sort((a, b) => (b.netBps ?? -9999) - (a.netBps ?? -9999)),
    [filtered],
  )
  const hero = useMemo(
    () =>
      ranked.find(
        (card) => card.riskTier !== 'high' && card.annualizable && (card.netBps ?? 0) > 0,
      ) ?? null,
    [ranked],
  )
  const gridCards = hero ? ranked.filter((card) => card.id !== hero.id) : ranked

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
              <LinearGradient
                colors={['#EBD7FF', '#DAA4FF', '#BFA2FF']}
                end={{ x: 1, y: 1 }}
                start={{ x: 0, y: 0 }}
                style={styles.logo}
              >
                <Text style={styles.logoText}>P</Text>
              </LinearGradient>
              <View style={styles.brandText}>
                <Text style={styles.brand}>PEARCH</Text>
                <Text style={styles.tagline}>yield radar for Solana</Text>
              </View>
              <Pressable
                onPress={() => router.push('/profile')}
                style={({ pressed }) => [styles.walletChip, pressed ? styles.pressed : null]}
              >
                <View style={styles.walletDot} />
                <Text style={styles.walletText}>
                  {account ? formatAddress(account.address) : 'Demo'}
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
              <Text style={styles.marketSource}>CoinGecko</Text>
            </View>
          </View>

          <View style={styles.notionalBlock}>
            <Text style={styles.notionalLabel}>If I move</Text>
            <View style={styles.notionalRow}>
              {NOTIONALS.map((option) => {
                const active = option.value === notional
                return (
                  <Pressable
                    key={option.value}
                    onPress={() => {
                      void Haptics.selectionAsync()
                      setNotional(option.value)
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

          {hero ? (
            <SolidHeroCard
              card={hero}
              notional={notional}
              onPress={() => openCard(hero)}
              onPreview={() => previewIfSwap(hero)}
            />
          ) : null}

          {gridCards.length ? (
            <View style={styles.grid}>
              {gridCards.map((card) => (
                <View key={card.id} style={{ width: cardWidth }}>
                  <SquareOpportunityCard
                    card={card}
                    notional={notional}
                    onPress={() => openCard(card)}
                    onPreview={() => previewIfSwap(card)}
                  />
                </View>
              ))}
            </View>
          ) : null}

          {!hero && !gridCards.length ? (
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
              style={{ width: contentWidth }}
            />
          ) : null}

          {insight ? (
            <Pressable
              onPress={() => setPulseOpen((open) => !open)}
              style={({ pressed }) => [styles.pulseCard, pressed ? styles.pressed : null]}
            >
              <View style={styles.pulseTop}>
                <Ionicons color={colors.positive} name="sparkles-outline" size={13} />
                <Text style={styles.pulseLabel}>MARKET PULSE</Text>
                <View style={styles.statusSpacer} />
                <Text style={styles.marketSource}>CoinGecko</Text>
              </View>
              <Text numberOfLines={pulseOpen ? undefined : 1} style={styles.pulseTitle}>
                {insight.title}
              </Text>
              {pulseOpen ? <Text style={styles.pulseBody}>{insight.description}</Text> : null}
              <Text style={styles.pulseMore}>{pulseOpen ? 'Show less' : 'Read more'}</Text>
            </Pressable>
          ) : null}

          <Text style={styles.attribution}>
            Market data by CoinGecko · protocol data from Kamino, MarginFi, Marinade, Jito, Sanctum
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
              'Protocol move preview next',
              'This card moves funds between lending protocols. The Jupiter swap preview is available on yield switch and peg cards.',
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
    alignItems: 'center',
    borderRadius: 12,
    height: 34,
    justifyContent: 'center',
    width: 34,
  },
  logoText: {
    color: '#061018',
    fontFamily: fonts.display,
    fontSize: 20,
    marginTop: -1,
  },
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
    backgroundColor: 'rgba(255,255,255,0.06)',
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
    backgroundColor: 'rgba(255,255,255,0.035)',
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
  pulseCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: 1,
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  pulseTop: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  pulseLabel: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 9,
    letterSpacing: 1.2,
  },
  pulseTitle: {
    color: colors.text,
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    lineHeight: 17,
  },
  pulseBody: {
    color: colors.textDim,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
  },
  pulseMore: {
    color: colors.positive,
    fontFamily: fonts.bodySemi,
    fontSize: 10,
    marginTop: 1,
  },
  notionalBlock: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.035)',
    borderColor: colors.line,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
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
    backgroundColor: 'rgba(255,255,255,0.09)',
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
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  moreText: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 10,
    marginTop: -4,
    textAlign: 'center',
  },
  empty: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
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
})
