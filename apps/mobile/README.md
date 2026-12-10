# Pearch mobile

Native Android app for **Pearch** — Seeker yield radar.
Expo SDK 58 · expo-router · generic Mobile Wallet Adapter (**Solflare**, Phantom, Seed Vault).

## Run

```bash
npm install
npx expo run:android     # first build creates ./android
```

If the emulator is already running and Metro is up:

```bash
adb reverse tcp:8081 tcp:8081
adb reverse tcp:8080 tcp:8080
npx expo start --dev-client
```

Backend URL:

- emulator: `http://10.0.2.2:8080` (automatic fallback)
- device: `EXPO_PUBLIC_API_URL=http://<your-lan-ip>:8080`
- app falls back to demo cards if the backend is offline

## Structure

```
app/(tabs)/index.tsx     Radar: 6-square grid, market strip, filters
app/(tabs)/positions.tsx Positions: total + deployed cards
app/(tabs)/profile.tsx   Profile: wallet connect + preferences
components/pearch/       SquareOpportunityCard, OpportunitySheet, TransactionPreviewSheet
components/ui/           AuroraBackground, GradientCard, RiskBadge, SectionChip
theme/tokens.ts          colors, section hues, risk styles, type
data/                    API mapping + demo fallback
```

## Swap preview (M6)

- `POST /tx/build` calls Jupiter v2 `/order` with `taker` and returns an unsigned transaction.
- `POST /tx/simulate` runs the exact bytes and returns token + native SOL diffs.
- Preview shows send, receive, signature fee, priority fee, price impact, route, and simulation status.
- Sample-wallet preview works without funds; signing requires the user wallet.
- Stale previews are rejected after 30s.

## Seeker bonus (M7)

- `GET /skr` returns live SKR staking APY from the official portal plus SKR price from CoinGecko.
- Card shows APY in SKR, not USD, with price risk, inflation-funded and 48h cooldown labels.
- Tapping opens the official staking portal.

## Alerts (M7)

- `expo-notifications` local alert from Profile -> Test alert.
- Tap notification -> deep link -> card sheet.
- Remote FCM is not wired yet; it needs your Firebase project and backend credentials.
- Android channel `pearch-alerts` uses HIGH importance.

## Design rules (locked)

- Full-width rectangle cards, ranked by expected **USD/year**. The top card gets `TOP OPPORTUNITY`.
- APY lives in the circular badge on each card; the badge also opens the swap preview.
- Notional chips $100 / $1k / $10k before wallet connect. Base is USDC.
- Mint profit number, salmon loss number. Blue cards on a light cloudy background.
- One primary action per card; detail is a bottom sheet, no extra pages.
- WCAG AA contrast, never color-only risk.
- 4 tabs: Radar, Market, Positions, Profile. No left nav. Portrait only.

## Notes

- `expo-dev-client` is required for native MWA modules; Expo Go cannot run this app.
- The dev-menu floating gear is hidden for screenshots via its dev preference; release builds don't show it.
- API keys stay on the backend. Never add them here.
