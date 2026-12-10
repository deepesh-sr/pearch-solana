import { Ionicons } from '@expo/vector-icons'
import { Base64 } from 'js-base64'
import { getBase58Decoder, getTransactionDecoder } from '@solana/kit'
import { useEffect, useState } from 'react'
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { GradientButton } from '@/components/ui/gradient-button'
import { useSeekerWallet } from '@/components/seeker-wallet-provider'
import { apiBase } from '@/data/use-opportunities'
import type { Opportunity } from '@/data/types'
import { colors, fonts, radii, sections } from '@/theme/tokens'
import { formatUsd } from '@/utils/format'

interface BuildResponse {
  inputSymbol: string
  outputSymbol: string
  inAmountUi: number
  outAmountUi: number
  amountUsd: number
  priceImpactPct: string
  feeBps: number
  signatureFeeLamports: number
  prioritizationFeeLamports: number
  router: string
  transaction: string
  builtAt: string
}

interface BalanceDiff {
  symbol: string
  before: number
  after: number
  delta: number
}

interface SimResponse {
  ok: boolean
  error: string | null
  unitsConsumed: number | null
  balanceDiffs: BalanceDiff[]
  nativeSol?: { before: number; after: number; delta: number }
}

interface TransactionPreviewSheetProps {
  card: Opportunity | null
  notional: number
  onClose: () => void
}

const SOL_MINT = 'So11111111111111111111111111111111111111112'
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'

/** Read-only preview wallet so judges can see a real simulation without funds. Holds mSOL and SOL. */
const SAMPLE_PREVIEW_WALLET = 'Fr8JaD1Q8aFCfcBsfixcrRTzygWshmbehAjgQKEFs48P'

export function TransactionPreviewSheet({ card, notional, onClose }: TransactionPreviewSheetProps) {
  const insets = useSafeAreaInsets()
  const { account, connect, signAndSendTransaction } = useSeekerWallet()
  const [build, setBuild] = useState<BuildResponse | null>(null)
  const [sim, setSim] = useState<SimResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [signing, setSigning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [signature, setSignature] = useState<string | null>(null)
  const [spendMint, setSpendMint] = useState<string | null>(null)

  const action = card?.action
  const canBuild = Boolean(action?.mintIn && action?.mintOut)
  const canChooseSpend = action?.type === 'buy_peg_discount' && action.mintIn === SOL_MINT
  const activeSpendMint = spendMint ?? action?.mintIn ?? null
  const spendSymbol = activeSpendMint === USDC_MINT ? 'USDC' : 'SOL'
  const previewAddress = account?.address ?? SAMPLE_PREVIEW_WALLET
  const palette = sections[card?.section ?? 'lending']

  useEffect(() => {
    setSpendMint(action?.mintIn ?? null)
  }, [card?.id, action?.mintIn])

  const friendlyError = (message: string): string => {
    if (/failed to get quotes|could not route|no route/i.test(message)) {
      return 'Jupiter could not route this amount. Try a larger notional, like $10 or more.'
    }
    if (/insufficient funds/i.test(message)) {
      return spendSymbol === 'USDC'
        ? 'This swap spends USDC and still needs a little SOL for the network fee. Keep a small SOL balance. If your USDC is below the amount, lower the notional.'
        : 'This swap spends SOL. You need enough SOL for the swap plus a little SOL for the fee. If you only hold USDC, switch Spend to USDC.'
    }
    return message
  }

  useEffect(() => {
    if (!card || !canBuild) return
    let cancelled = false
    const run = async () => {
      setLoading(true)
      setError(null)
      setBuild(null)
      setSim(null)
      setSignature(null)
      try {
        const buildRes = await fetch(`${apiBase()}/tx/build`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            userPublicKey: previewAddress,
            inputMint: activeSpendMint,
            outputMint: action?.mintOut,
            amountUsd: notional,
            slippageBps: 50,
            checkFunds: Boolean(account),
          }),
        })
        const buildJson = await buildRes.json()
        if (!buildRes.ok) throw new Error(buildJson.error ?? `build ${buildRes.status}`)
        if (cancelled) return
        setBuild(buildJson)
        const simRes = await fetch(`${apiBase()}/tx/simulate`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            transaction: buildJson.transaction,
            userPublicKey: previewAddress,
          }),
        })
        const simJson = await simRes.json()
        if (!simRes.ok) throw new Error(simJson.error ?? `simulate ${simRes.status}`)
        if (cancelled) return
        setSim(simJson)
      } catch (e) {
        if (!cancelled) setError(friendlyError(String(e).replace(/^Error:\s*/, '')))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [card?.id, canBuild, previewAddress, notional, activeSpendMint, action?.mintOut])

  if (!card) return null

  /** The wallet can close before it returns a signature. Ask the chain directly. */
  const findOnChainReceipt = async (sinceMs: number): Promise<string | null> => {
    if (!action?.mintOut) return null
    try {
      const res = await fetch(`${apiBase()}/tx/receipt`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          userPublicKey: previewAddress,
          outputMint: action.mintOut,
          sinceMs,
        }),
      })
      if (!res.ok) return null
      const data = (await res.json()) as { found?: boolean; signature?: string }
      return data.found && data.signature ? data.signature : null
    } catch {
      return null
    }
  }

  const approve = async () => {
    if (!build || !sim?.ok || !account) return
    setSigning(true)
    setError(null)
    const startedAt = Date.now() - 15_000
    try {
      // Rebuild right before opening the wallet. A blockhash is only valid for
      // about a minute; a sheet left open would otherwise expire in Solflare.
      const freshBuildRes = await fetch(`${apiBase()}/tx/build`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          userPublicKey: previewAddress,
          inputMint: activeSpendMint,
          outputMint: action?.mintOut,
          amountUsd: notional,
          slippageBps: 50,
          checkFunds: true,
        }),
      })
      const freshBuild = (await freshBuildRes.json()) as BuildResponse & { error?: string }
      if (!freshBuildRes.ok) {
        throw new Error(freshBuild.error ?? `build ${freshBuildRes.status}`)
      }
      const freshSimRes = await fetch(`${apiBase()}/tx/simulate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          transaction: freshBuild.transaction,
          userPublicKey: previewAddress,
        }),
      })
      const freshSim = (await freshSimRes.json()) as SimResponse & { error?: string }
      if (!freshSimRes.ok) {
        throw new Error(freshSim.error ?? `simulate ${freshSimRes.status}`)
      }
      if (!freshSim.ok) throw new Error('Fresh simulation failed. Please try again.')
      setBuild(freshBuild)
      setSim(freshSim)
      const bytes = Base64.toUint8Array(freshBuild.transaction)
      const transaction = getTransactionDecoder().decode(bytes)
      const sig = await signAndSendTransaction(transaction, 0n)
      setSignature(getBase58Decoder().decode(sig as Uint8Array))
    } catch (e) {
      const landed = await findOnChainReceipt(startedAt)
      if (landed) {
        setSignature(landed)
      } else {
        setError(friendlyError(String(e).replace(/^Error:\s*/, '')))
      }
    } finally {
      setSigning(false)
    }
  }

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible>
      <View style={styles.root}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.backdrop} />
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.handle} />
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <View style={[styles.iconWrap, { backgroundColor: palette.soft, borderColor: palette.border }]}>
                <Ionicons color={palette.hue} name="swap-horizontal" size={18} />
              </View>
              <View style={styles.headerText}>
                <Text style={[styles.eyebrow, { color: palette.hue }]}>PREVIEW SWAP</Text>
                <Text style={styles.title}>{card.title}</Text>
              </View>
              <Pressable hitSlop={10} onPress={onClose} style={styles.close}>
                <Ionicons color={colors.textDim} name="close" size={20} />
              </Pressable>
            </View>

            {canChooseSpend ? (
              <View style={styles.spendRow}>
                <Text style={styles.spendLabel}>SPEND</Text>
                {[SOL_MINT, USDC_MINT].map((mint) => {
                  const active = activeSpendMint === mint
                  return (
                    <Pressable
                      key={mint}
                      accessibilityState={{ selected: active }}
                      onPress={() => setSpendMint(mint)}
                      style={[styles.spendChip, active ? styles.spendChipActive : null]}
                    >
                      <Text style={[styles.spendChipText, active ? styles.spendChipTextActive : null]}>
                        {mint === USDC_MINT ? 'USDC' : 'SOL'}
                      </Text>
                    </Pressable>
                  )
                })}
              </View>
            ) : null}

            {!account ? (
              <View style={styles.demoNote}>
                <Ionicons color={colors.riskMed} name="flask-outline" size={14} />
                <Text style={styles.demoNoteText}>
                  Sample wallet preview. Connect your wallet to sign.
                </Text>
              </View>
            ) : null}

            {loading ? (
              <View style={styles.loadingBlock}>
                <ActivityIndicator color={colors.positive} />
                <Text style={styles.body}>Building quote and simulating the transaction.</Text>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorBlock}>
                <Ionicons color={colors.negative} name="alert-circle-outline" size={16} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {build ? (
              <>
                <View style={styles.requirementRow}>
                  <Ionicons color={colors.riskMed} name="wallet-outline" size={13} />
                  <Text style={styles.requirementText}>
                    You need {build.inAmountUi.toFixed(4)} {build.inputSymbol} plus a little SOL
                    for the network fee.
                  </Text>
                </View>

                <View style={styles.sendReceiveRow}>
                  <View style={styles.amountTile}>
                    <Text style={styles.tileLabel}>YOU SEND</Text>
                    <Text style={styles.tileAmount}>
                      {build.inAmountUi.toFixed(4)} {build.inputSymbol}
                    </Text>
                  </View>
                  <Ionicons color={colors.textFaint} name="arrow-forward" size={16} />
                  <View style={[styles.amountTile, { borderColor: palette.border }]}>
                    <Text style={[styles.tileLabel, { color: palette.hue }]}>YOU RECEIVE</Text>
                    <Text style={styles.tileAmount}>
                      {build.outAmountUi.toFixed(4)} {build.outputSymbol}
                    </Text>
                  </View>
                </View>

                <View style={styles.rows}>
                  <Row
                    label="Signature fee (est.)"
                    value={`${(build.signatureFeeLamports / 1e9).toFixed(5)} SOL`}
                  />
                  <Row
                    label="Priority fee (est.)"
                    value={`${((Number(build.prioritizationFeeLamports) || 0) / 1e9).toFixed(5)} SOL`}
                  />
                  <Row label="Price impact" value={`${Number(build.priceImpactPct).toFixed(3)}%`} />
                  <Row label="Route" value={build.router} />
                </View>

                <View style={[styles.simBlock, sim?.ok ? styles.simOk : styles.simFail]}>
                  <Ionicons
                    color={sim?.ok ? colors.positive : colors.negative}
                    name={sim?.ok ? 'shield-checkmark-outline' : 'warning-outline'}
                    size={16}
                  />
                  <Text style={[styles.simTitle, { color: sim?.ok ? colors.positive : colors.negative }]}>
                    {sim?.ok ? 'Simulation passed' : 'Simulation failed'}
                  </Text>
                  {sim?.balanceDiffs?.length ? (
                    <Text style={styles.simDetail}>
                      {sim.balanceDiffs
                        .slice(0, 2)
                        .map((d) => `${d.delta > 0 ? '+' : ''}${d.delta.toFixed(4)} ${d.symbol}`)
                        .join(' · ')}
                      {sim.nativeSol && Math.abs(sim.nativeSol.delta) > 0
                        ? ` · ${sim.nativeSol.delta > 0 ? '+' : ''}${sim.nativeSol.delta.toFixed(5)} SOL`
                        : ''}
                    </Text>
                  ) : null}
                </View>

                {signature ? (
                  <View style={styles.successBlock}>
                    <Ionicons color={colors.positive} name="checkmark-circle" size={20} />
                    <Text style={styles.successTitle}>Sent</Text>
                    <Text style={styles.successSig}>{signature.slice(0, 20)}...</Text>
                  </View>
                ) : !account ? (
                  <GradientButton
                    icon="wallet-outline"
                    label="Connect wallet to sign"
                    onPress={() =>
                      void connect().catch(() => setError('Wallet connection failed'))
                    }
                  />
                ) : (
                  <GradientButton
                    disabled={!sim?.ok || signing}
                    icon="shield-checkmark-outline"
                    label={signing ? 'Waiting for wallet...' : 'Approve in wallet'}
                    onPress={() => void approve()}
                  />
                )}

                <Text style={styles.footnote}>
                  {account
                    ? `Simulated on ${formatUsd(build.amountUsd)} of value. Nothing signs automatically. If your wallet warns about an unknown site, enable "I trust this site" for Pearch once.`
                    : 'Sample wallet preview. Connect your wallet to simulate and sign for your own account.'}
                </Text>
              </>
            ) : null}

            {!canBuild && !loading ? (
              <Text style={styles.body}>
                This card is a protocol move, not a swap. The Jupiter preview is available on yield
                switch and peg cards.
              </Text>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.68)',
  },
  sheet: {
    backgroundColor: colors.bgSoft,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.lineStrong,
    maxHeight: '92%',
    overflow: 'hidden',
  },
  handle: {
    alignSelf: 'center',
    backgroundColor: colors.lineStrong,
    borderRadius: 999,
    height: 4,
    marginTop: 10,
    width: 42,
  },
  content: { gap: 18, paddingHorizontal: 24, paddingTop: 18 },
  header: { alignItems: 'flex-start', flexDirection: 'row', gap: 11 },
  iconWrap: {
    alignItems: 'center',
    borderRadius: 11,
    borderWidth: 1,
    height: 38,
    justifyContent: 'center',
    width: 38,
  },
  headerText: { flex: 1 },
  eyebrow: { fontFamily: fonts.bodySemi, fontSize: 9, letterSpacing: 1.2, marginBottom: 4 },
  title: { color: colors.text, fontFamily: fonts.displaySemi, fontSize: 21, letterSpacing: -0.3 },
  close: {
    alignItems: 'center',
    backgroundColor: colors.surfaceRaised,
    borderRadius: 999,
    height: 32,
    justifyContent: 'center',
    width: 32,
  },
  block: { gap: 10 },
  blockTitle: { color: colors.text, fontFamily: fonts.bodySemi, fontSize: 13 },
  body: { color: colors.textDim, fontFamily: fonts.body, fontSize: 12, lineHeight: 18 },
  spendRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  spendLabel: {
    color: colors.textFaint,
    fontFamily: fonts.bodySemi,
    fontSize: 8,
    letterSpacing: 1,
    marginRight: 2,
  },
  spendChip: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  spendChipActive: { backgroundColor: '#4460EE', borderColor: '#4460EE' },
  spendChipText: { color: colors.textDim, fontFamily: fonts.bodySemi, fontSize: 10 },
  spendChipTextActive: { color: '#FFFFFF' },
  requirementRow: {
    alignItems: 'center',
    backgroundColor: 'rgba(251,191,36,0.07)',
    borderColor: 'rgba(251,191,36,0.22)',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    padding: 10,
  },
  requirementText: {
    color: colors.textDim,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 14,
  },
  demoNote: {
    alignItems: 'center',
    backgroundColor: 'rgba(251,191,36,0.07)',
    borderColor: 'rgba(251,191,36,0.24)',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 7,
    padding: 11,
  },
  demoNoteText: {
    color: colors.textDim,
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 11,
    lineHeight: 16,
  },
  loadingBlock: { alignItems: 'center', gap: 10, paddingVertical: 24 },
  errorBlock: {
    alignItems: 'center',
    backgroundColor: 'rgba(251,113,133,0.08)',
    borderColor: 'rgba(251,113,133,0.28)',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    padding: 12,
  },
  errorText: { color: colors.negative, flex: 1, fontFamily: fonts.body, fontSize: 11, lineHeight: 16 },
  sendReceiveRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  amountTile: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 14,
    borderWidth: 1,
    flex: 1,
    gap: 5,
    padding: 12,
  },
  tileLabel: { color: colors.textFaint, fontFamily: fonts.bodySemi, fontSize: 8, letterSpacing: 1 },
  tileAmount: { color: colors.text, fontFamily: fonts.displaySemi, fontSize: 15 },
  rows: {
    backgroundColor: colors.surface,
    borderColor: colors.line,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  row: {
    alignItems: 'center',
    borderBottomColor: colors.line,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  rowLabel: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 11 },
  rowValue: { color: colors.textDim, fontFamily: fonts.bodyMedium, fontSize: 11 },
  simBlock: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: 12,
  },
  simOk: { backgroundColor: 'rgba(94,234,212,0.07)', borderColor: 'rgba(94,234,212,0.28)' },
  simFail: { backgroundColor: 'rgba(251,113,133,0.08)', borderColor: 'rgba(251,113,133,0.28)' },
  simTitle: { fontFamily: fonts.bodySemi, fontSize: 11 },
  simDetail: { color: colors.textDim, fontFamily: fonts.body, fontSize: 10, width: '100%' },
  successBlock: {
    alignItems: 'center',
    backgroundColor: 'rgba(94,234,212,0.07)',
    borderColor: 'rgba(94,234,212,0.28)',
    borderRadius: 16,
    borderWidth: 1,
    gap: 4,
    padding: 16,
  },
  successTitle: { color: colors.positive, fontFamily: fonts.bodySemi, fontSize: 13 },
  successSig: { color: colors.textFaint, fontFamily: fonts.body, fontSize: 10 },
  footnote: {
    color: colors.textFaint,
    fontFamily: fonts.body,
    fontSize: 9,
    lineHeight: 14,
    textAlign: 'center',
  },
})
