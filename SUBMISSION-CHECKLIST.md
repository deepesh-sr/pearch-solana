# Pearch submission checklist

Deadline: **Dec 15, 2026, 23:59 UTC**. Submit one day early if possible.
Track: **Seeker Mobile Apps** (CoinGecko API x Superteam, Long Tail).

Status: `[x]` done, `[ ]` pending.

## 1. Code and repo

- [x] Radar, Market, Positions, Profile tabs build.
- [x] Market tab uses CoinGecko: SOL price, 24h change, 30d volatility, 30d max drawdown, LST prices in SOL, market insights.
- [x] Local alert plus deep link to the card sheet.
- [x] SKR staking bonus card with official APY and CoinGecko price.
- [x] Jupiter build and simulate flow verified with funded wallets.
- [x] `apps/mobile/data` sources are tracked in git (was ignored by a bad `data/` rule).
- [x] `npx tsc --noEmit` passes for mobile, backend and shared.
- [ ] Run `git status` and confirm a clean tree.
- [ ] Add a LICENSE file.
- [ ] Add `.env.example` with no real keys.
- [ ] Confirm no API keys, keystores or `.env` files are committed.

## 2. Backend

- [x] `/feed`, `/market`, `/insights`, `/skr`, `/prices`, `/tx/build`, `/tx/simulate`, `/wallet/:address/portfolio` work locally.
- [ ] Deploy the backend to a public HTTPS host. **Not done yet, per your instruction.**
- [ ] Set `EXPO_PUBLIC_API_URL` to that public URL before the release build.
- [ ] Confirm CoinGecko demo/pro plan limits are enough for demo traffic.
- [ ] Confirm the public host allows Android requests and CORS if needed.
- [ ] Keep all API keys on the backend only.

## 3. Android release build

- [ ] Create a release keystore and signing config.
- [ ] Build a signed release APK, not the debug APK.
- [ ] Set `versionCode` and `versionName` (currently 1.0.0).
- [ ] Turn `usesCleartextTraffic` off for release if the API is HTTPS.
- [ ] Test install on a clean emulator with no dev client.
- [ ] Test install on a real Android phone.
- [ ] Confirm the app still shows demo data when the backend is unreachable.
- [ ] Check the app icon and splash screen are Pearch, not Expo defaults.

## 4. Wallet and signing

- [ ] Connect Solflare through Mobile Wallet Adapter on your phone.
- [ ] Sign one small real transaction end to end.
- [ ] Confirm the simulation result matches what the wallet shows.
- [ ] Confirm rejection and cancel paths do not leave stale state.
- [ ] Confirm the app never asks for a seed phrase or private key.

## 5. Alerts

- [x] Local notification works and opens the correct card.
- [ ] Decide: ship local-only alerts, or wire Firebase/FCM before submission.
- [ ] If local-only, say it clearly in the README and submission text.
- [ ] If FCM, add the Firebase project, `google-services.json`, backend credentials, and rebuild.

## 6. UX and content

- [x] One card color, flat background, small corner ring, no gradients or orbs.
- [x] Rectangle cards with risk on every card.
- [x] Green profit and red loss numbers.
- [x] USD and USDC base, not INR.
- [x] CoinGecko attribution on Radar, Market and card details.
- [x] No profit promises and no price predictions.
- [ ] Bump the smallest 7 to 9px labels one step if time allows.
- [ ] Test at 360dp and 412dp widths.
- [ ] Check text overflow on long card titles.

## 7. Screenshots and video

- [ ] Retake screenshots in the final blue rectangle design:
  - Radar top
  - Market tab
  - Card detail sheet
  - Swap preview with simulation
  - Positions
  - Profile
  - Alert and alert opened
  - Seeker SKR card
- [ ] Record a demo video under 3 minutes. Suggested flow:
  1. Open Radar, pick a card, explain the rate gap.
  2. Show the risk labels and CoinGecko 30d risk.
  3. Open Market and show CoinGecko data.
  4. Trigger the local alert, tap it, land on the card.
  5. Open swap preview, show simulation, then sign in Solflare.
  6. Close with the SKR bonus and non-custodial message.
- [ ] Upload the video to YouTube or Loom with public access.

## 8. README

- [ ] Update screenshots to the final design.
- [ ] Document the Market tab and its CoinGecko endpoints.
- [ ] Document CoinGecko attribution and which data comes from where.
- [ ] Document Solana Mobile / MWA usage and the Solflare test.
- [ ] Document setup: backend, mobile, env vars, seeded demo data.
- [ ] Document known limits: remote push status, public backend, demo fallback.
- [ ] Add architecture diagram or short flow.

## 9. Submission form

- [ ] Project name: Pearch.
- [ ] Track: Seeker Mobile Apps.
- [ ] Short description: yield radar that watches Solana rates, sends one clear alert, explains the trade with risk, simulates the exact transaction, then lets the user sign in their wallet.
- [ ] Repo URL: https://github.com/deepesh-sr/pearch-solana
- [ ] APK link.
- [ ] Demo video link.
- [ ] Team and contact details.
- [ ] Confirm CoinGecko and Superteam rules are met.
- [ ] Submit before **Dec 15, 2026, 23:59 UTC**.

## Known blockers

1. Public backend URL, needed for a useful release APK.
2. Signed release APK, not built yet.
3. Solflare signing test on the user's device.
4. Remote push, blocked on a Firebase project.
5. Final screenshots and demo video.

## Not to do before submission

- Do not add new protocols.
- Do not redesign the UI again.
- Do not deploy until you finish local testing.
