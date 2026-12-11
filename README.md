# Pearch

**A yield radar for Solana that shows the rate, the cost, and the risk before you sign.**

Built for the **Long Tail hackathon** (CoinGecko API × Superteam, Dec 2026), **Seeker Mobile Apps** track.

Native Android app (Expo + React Native, not a wrapped web app). Non-custodial. No profit promises. Risk is on every card. CoinGecko data is credited in the app.

**Demo video:** [Pearch demo, 2 minutes](https://www.youtube.com/watch?v=DvYoo2DsfwY)

**Android APK:** [Pearch-1.0.0.apk](https://github.com/deepesh-sr/pearch-solana/releases/download/v1.0.0/Pearch-1.0.0.apk) (install on a Seeker, any Android phone, or an emulator)

---

## What it does

Pearch watches Solana yield and tells you when a move is worth the cost.

| Tab | What it shows |
|---|---|
| **Radar** | Opportunity cards: better lending rate, LST yield switch, peg discount, rate alert. Each card shows dollars per year, APY, a plain-language reason, and a risk tag. |
| **Staking** | LST rotation check over 7 and 30 days after switch costs, plus peg discounts for mSOL and INF. Says "nothing clears costs" when nothing does. |
| **Market** | SOL price, 30d volatility and max drawdown, LST prices in SOL, long-tail RWA / T-Bills / Credit lanes, and a market pulse feed. |
| **Positions** | Live wallet value, token holdings, realized and unrealized PnL, refreshed on tab focus and pull to refresh. |
| **Profile** | Network, USD (USDC) base, opportunity alerts, demo mode, attribution, and the one rule: no profit promises. |

The loop is **watch → alert → explain → simulate → sign**. Pearch never signs for you and never holds keys.

---

## Screenshots

| Radar | Detail sheet | Positions | Staking |
|---|---|---|---|
| ![Radar](screenshots/01-radar.png) | ![Detail](screenshots/02-detail-sheet.png) | ![Positions](screenshots/03-positions.png) | ![Staking](screenshots/12-staking.png) |

More: `screenshots/05-scenarios.png` (exit and scenarios), `screenshots/06-swap-preview.png` (simulation passed), `screenshots/07-seeker-skr.png` (SKR bonus), `screenshots/08-alert.png` and `screenshots/09-alert-open.png` (local alert and deep link), `screenshots/10-market.png` (Market), `screenshots/11-rwa.png` (RWA lanes).

---

## How the CoinGecko API is used

CoinGecko is the data layer. The API key lives only on the backend; the APK never sees it.

| Endpoint | What it drives |
|---|---|
| `GET /simple/price` | SOL, mSOL, jitoSOL, INF, JupSOL and SKR prices. Powers the Radar header, card math, and USD conversion. |
| `GET /coins/{id}/market_chart?days=30` | 30-day daily prices. Used for SOL volatility, max drawdown, and the 30-day average that every rate is compared against. |
| `GET /coins/markets?category=...` | Long-tail lanes on Market: real-world assets, tokenized treasuries, tokenized credit. Price, 24h and 7d change, market cap, volume. |
| `GET /insights?coin_id=solana` | Market pulse headlines on Market. |
| `GET /onchain/wallets/{address}/balances?networks=solana` | Positions: real token balances for the connected wallet, including mSOL, INF and JupSOL. |
| `GET /onchain/wallets/{address}/pnl?networks=solana` | Positions: realized and unrealized PnL. |

Attribution follows the CoinGecko guide: "Powered by CoinGecko" beside the logo on Radar, a credited line on Market, a link in the Positions footnote, and "Market data by CoinGecko" on Profile. Every attribution opens `https://www.coingecko.com`.

**Why the data matters:** a card only appears when today's rate differs from the 30-day average by enough to clear a threshold. The 30-day series is also what flags a spike as temporary instead of calling it the best rate.

---

## How Solana Mobile is used

- **Native Android app:** Expo + React Native, built with the Solana Mobile template. Not a wrapped web app, not a PWA.
- **Wallet connect:** Mobile Wallet Adapter (MWA). Works with Solflare, Phantom, Seed Vault and any MWA wallet. No keys in the app.
- **Seeker extras:** SKR price and a SKR staking card, tagged as paid in SKR and inflation funded, not USD yield.
- **Execution:** the backend builds a real Jupiter swap transaction; the user's wallet signs and sends it. Pearch is non-custodial.
- **Simulation:** every transaction is simulated through Solana RPC `simulateTransaction` before the wallet opens, and the result is shown as balance changes.
- **Preflight:** the backend checks SOL for fees and the spend token balance before building, so the wallet is not opened for a swap that cannot land.
- **Receipt recovery:** if the wallet closes before returning the signature, the backend looks up recent transactions and the app reports the real on-chain result instead of a false error.
- **On-chain reads:** SOL balance, token accounts and transaction receipts come from Solana RPC.
- **Phone first:** the loop is built for a phone: a notification lands, you tap it, the exact card opens, you review the cost, and your wallet signs. Alerts are local and work without a server push.

Verified end to end on mainnet with a $1 USDC to INF swap signed in Solflare.

---

## Setup

Requirements: Node 20+, Android SDK, an emulator or Android device, a CoinGecko API key, and a Solana RPC endpoint.

```bash
git clone https://github.com/deepesh-sr/pearch-solana.git
cd pearch-solana
npm install
```

### Backend

```bash
cp apps/backend/.env.example apps/backend/.env
# fill COINGECKO_API_KEY and, if you have one, JUPITER_API_KEY
npm run dev:backend
curl http://localhost:8080/health
```

Production: `npm run build && npm start`.

### Mobile

```bash
cd apps/mobile
npm install
npx expo run:android          # builds and installs the native app
```

Point the app at your backend:

```bash
EXPO_PUBLIC_API_URL=http://<your-host>:8080 npx expo start --dev-client
```

On an emulator the default is `10.0.2.2:8080`. On a physical device use your machine's LAN IP or an HTTPS host.

### Environment

`apps/backend/.env.example` lists every variable. No real keys are committed. `.env` files are gitignored.

---

## What was built from 1 Dec 2026

Pearch is a new project, written inside the hackathon window. Everything in this repo was built from 1 December onwards: the data layer, the trigger engine, the card design, the simulation and signing flow, and the Android app.

---

## Rules the product follows

- No profit promises and no price predictions. Cards say "about" and show the cost of getting out.
- Risk is visible on every card, including a High risk tag on rate spikes.
- Lending and staking moves are explained, not auto-executed.
- If the data is thin, the app says so instead of guessing. RWA lanes show price only, with no APY unless the issuer publishes a verified on-chain yield.
- Every transaction is simulated and explicitly approved in the user's wallet.

---

## Repo layout

```
apps/backend   Fastify + TypeScript: CoinGecko data, triggers, Jupiter build, simulate, receipt check
apps/mobile    Expo / React Native Android app: Radar, Staking, Market, Positions, Profile
packages/shared  Shared types
screenshots    App screenshots from a Pixel 9 emulator
```

---

## License

MIT. See [LICENSE](LICENSE).
