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

## Data sources

CoinGecko (prices, OHLCV, insights, wallet PnL) · Kamino + MarginFi (lending rates) ·
Marinade / Jito / Sanctum (LST rates) · Jupiter (swap quotes + txs) · Solana RPC (`simulateTransaction`).
**All API keys live on the backend only — never in the APK.**

## Status

Phase 0–1: backend scaffold + `/health` ✅ · mobile scaffold next.

Official docs: [Solana Mobile](https://docs.solanamobile.com) · [CoinGecko API](https://docs.coingecko.com)
