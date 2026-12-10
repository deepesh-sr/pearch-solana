# pearch-solana

**Pearch** — a Seeker-native yield radar for Solana.
Built for the **Long Tail hackathon** (CoinGecko API × Superteam, Dec 2026) — Seeker Mobile Apps track.

Loop: **watch → notify → explain → simulate → informed sign.**
Non-custodial · no profit promises · risk visible on every card · CoinGecko data credited.

## Layout

```
apps/backend   Node + TypeScript + Fastify (current phase)
apps/mobile    Expo / React Native via official Solana Mobile template (next phase)
packages/*     shared types (added with the data layer)
```

## Backend quickstart

```bash
cp apps/backend/.env.example apps/backend/.env   # fill keys — never commit .env
npm install
npm run dev:backend
curl http://localhost:8080/health
```

Build + run: `npm run build && npm start`

## Mobile quickstart

```bash
cd apps/mobile
npm install
npx expo run:android   # first build needs Android SDK + emulator/device
```

Wallet: Mobile Wallet Adapter (works with **Solflare**, Phantom, Seed Vault).
Backend URL override: `EXPO_PUBLIC_API_URL=http://<host>:8080`; emulator default is `10.0.2.2:8080`.

Mobile phases: `../milestone-mobile.md` · design system in `apps/mobile/theme/tokens.ts`.

## Data sources

CoinGecko (prices, OHLCV, insights, wallet PnL) · Kamino + MarginFi + Jupiter Lend (lending rates) ·
Marinade / Jito / Sanctum (LST rates) · Jupiter (swap quotes + txs) · Solana RPC (`simulateTransaction`).
**All API keys live on the backend only — never in the APK.**

## Mobile UI

Native Android app (Expo SDK 58 + expo-router) with generic Mobile Wallet Adapter — tested with the **Pixel 9 emulator**.
Wallet connection uses **Solflare / Phantom / Seed Vault** (any MWA wallet). No keys in the app.

| Radar | Detail sheet | Positions | Profile |
|---|---|---|---|
| ![Radar](screenshots/01-radar.png) | ![Detail](screenshots/02-detail-sheet.png) | ![Positions](screenshots/03-positions.png) | ![Profile](screenshots/04-profile.png) |

The **Market** tab uses CoinGecko for SOL price, 30d volatility and max drawdown, LST prices in SOL, and long-tail RWA lanes (RWA, T-Bills, Credit) with price, market cap and volume. It does not show APY unless the issuer publishes a verified on-chain yield.

Every card sheet shows **exit route, exit cost, break-even days, and 30-day scenarios** (base year, rate drop 100 bps, exit after fees), so the user can see whether a long-tail yield survives the way out.

Market: `screenshots/10-market.png`.
Long tail / RWA: `screenshots/11-rwa.png`.
Exit and scenarios: `screenshots/05-scenarios.png`.
Swap preview: `screenshots/06-swap-preview.png` (sample wallet, simulation passed).
Seeker SKR bonus: `screenshots/07-seeker-skr.png`.
Local alert + deep link: `screenshots/08-alert.png` and `screenshots/09-alert-open.png`.

Design system: `apps/mobile/theme/tokens.ts` · phases: `../milestone-mobile.md`.

## Status

Phase 3 trigger engine live ✅ (not yet pushed — user verification pending):
- `GET /feed` — opportunity cards (better rate · yield switch · money alert)
- `GET /cards/:id` — full card: current vs alternative, net bps, risks, sources, action
- `GET /triggers/preview` — dry run + thresholds · `POST /triggers/evaluate` — manual run
- `GET /rates` (9 snapshots) · `GET /prices` · `GET /history` (SQLite) · `GET /health`
- Dedupe: 6h cooldown window per rule, verified (re-run → 0 new cards)

Next: Expo mobile app → FCM push → simulate-before-sign flow.

Official docs: [Solana Mobile](https://docs.solanamobile.com) · [CoinGecko API](https://docs.coingecko.com)
