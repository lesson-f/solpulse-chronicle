# SolPulse Chronicle

> **Live Demo:** https://solpulse-chronicle.netlify.app  
> **Demo Video (YouTube):** https://youtu.be/pCCd64ubezY  
> **Solana Actions Manifest:** https://solpulse-chronicle.netlify.app/actions.json


**Solana Long-Tail Market Intelligence Desk, Launchpad Survival Study & Embeddable Charts for Writers**

Built by [LessonF](https://github.com/lesson-f) for the **Superteam Earn × CoinGecko** *"Long Tail: Analytics, Data & Media with CoinGecko Data"* track.

> Editorial data journalism for the Solana onchain economy — styled like a modern financial broadsheet (*Financial Times* / *The Economist* / *Bloomberg Opinion*) and engineered for analysts, researchers, and newsletter writers who read, verify, and publish live onchain stories.

---

## Editorial Preview

| Front Page: DEX Market Share & Capital Flows | Launchpad & New-Pool Survival Study |
| :---: | :---: |
| ![SolPulse Chronicle Front Page](docs/screenshots/01-front-page.png) | ![Launchpad Survival Study](docs/screenshots/02-survival-study.png) |

| Auto-Generated Daily Dispatch & X Thread | Live Writer Embeds & Dynamic SVG Badges |
| :---: | :---: |
| ![SolPulse Daily Dispatch](docs/screenshots/03-daily-brief.png) | ![Writer Embed Studio](docs/screenshots/04-writer-embeds.png) |

---

## Four Live Data-Storytelling Modules

### I. Live Solana DEX Market-Share & Capital Flow Edition
- Aggregates live CoinGecko Solana trending & top-volume pools (`/networks/solana/trending_pools` + `/networks/solana/pools?sort=h24_volume_usd_desc`) into canonical DEX venue families (**Raydium**, **Orca**, **Meteora**, **PumpSwap**, **PancakeSwap**, etc.).
- Computes **24h Volume Share vs. TVL Share**, **Capital Efficiency (Volume/TVL turnover)**, **Market Breadth** (Advancers vs. Decliners, A/D ratio, median & interquartile 24h returns, buy/sell swap pressure), and exact **Volume Gini Coefficient** + **Top-5 Volume Concentration**.
- Features a **Crypto vs. Tokenized RWA & Stocks** liquidity spotlight comparing native Solana crypto pools against tokenized equities (e.g., `xStocks` like `BRK.Bx` / `NVDAx`) and yield-bearing RWAs trading directly on Solana AMMs.

### II. Launchpad & New-Pool Survival Funnel Study
- Pulls live `/networks/solana/new_pools` from CoinGecko and empirically buckets newly launched Solana pools into three survival cohorts:
  - **Ghost Pools (`< $10k TVL`)**
  - **Fragile Mid-Tier (`$10k – $100k TVL`)**
  - **Surviving Pools (`> $100k TVL`)**
- Renders a 5-stage **Empirical Survival Funnel SVG**, compares **Survival Rates by DEX Origin** (PumpSwap vs. Raydium vs. Meteora vs. LetsBonk), and cross-checks base token mints via **live Solana Mainnet RPC** to report real-time mint & freeze authority renouncement rates.

### III. Auto-Generated Daily Research Brief & Newsletter Publisher
- Deterministically synthesizes every live CoinGecko & Solana RPC metric into a publication-ready **"SolPulse Daily Dispatch"** article — complete with Executive Headline, Key Takeaways, Market Breadth table, DEX Venue breakdown, Survival Snapshot, Top Movers, and Data Provenance citations.
- One-click **Copy Markdown**, **Download `.md` Newsletter**, and **Copy 5-Part X Thread** (automatically bounded to ≤ 280 characters per post).

### IV. Live Embeddable Charts & Dynamic SVG Badges for Writers
- Writers on **Substack, Mirror, Paragraph, Ghost, Notion, or GitHub** can search *any* Solana pool via CoinGecko Onchain, switch between **Editorial Light** and **Terminal Dark** themes and `1H` / `1D` OHLCV candles, preview live charts side-by-side, and copy:
  - Interactive **`<iframe>` Embed** (`/embed/pool/:address?theme=light|dark&tf=hour|day`)
  - Zero-JS Auto-Updating **Dynamic SVG Sparkline Card** (`/api/badge/:address.svg?theme=light|dark&tf=hour|day`) that continues updating from CoinGecko data after the article is published!

---

## How CoinGecko API Is Used

SolPulse Chronicle runs **out-of-the-box in Zero-Key Public Onchain mode** and upgrades seamlessly to **CoinGecko Pro / Analyst Onchain API** via `.env` with zero code changes:

| Mode | Configuration | Onchain Base URL | Spot Base URL | Auth Header |
| :--- | :--- | :--- | :--- | :--- |
| **Public Onchain (Default)** | `COINGECKO_API_TIER=public` (no key needed) | `https://api.geckoterminal.com/api/v2` | `https://api.coingecko.com/api/v3` | None |
| **Pro / Analyst Onchain** | `COINGECKO_API_TIER=pro` + `COINGECKO_API_KEY=...` | `https://pro-api.coingecko.com/api/v3/onchain` | `https://pro-api.coingecko.com/api/v3` | `x-cg-pro-api-key` |
| **Demo Key** | `COINGECKO_API_TIER=demo` + `COINGECKO_API_KEY=...` | `https://api.coingecko.com/api/v3/onchain` (graceful public fallback) | `https://api.coingecko.com/api/v3` | `x-cg-demo-api-key` |

### CoinGecko Endpoints Consumed
1. `GET /networks/solana/trending_pools?include=base_token,quote_token,dex&page=1` — Trending Solana liquidity pools & included token/DEX metadata.
2. `GET /networks/solana/pools?include=base_token,quote_token,dex&page=1&sort=h24_volume_usd_desc` — Top Solana pools by 24h swap volume.
3. `GET /networks/solana/new_pools?include=base_token,quote_token,dex&page=1` — Freshly indexed Solana launchpad & AMM pools for the Survival Study.
4. `GET /search/pools?query=<q>&network=solana&include=base_token,quote_token,dex` — Live Solana pool search for the Writer Embed Studio and tokenized RWA (`xStock`) spotlight.
5. `GET /networks/solana/pools/:address?include=base_token,quote_token,dex` — Individual pool telemetry for `/embed/pool/:address` and `/api/badge/:address.svg`.
6. `GET /networks/solana/pools/:address/ohlcv/:timeframe?aggregate=1&limit=48&currency=usd` — Live OHLCV candlesticks powering interactive hover charts and dynamic SVG sparklines.
7. `GET /simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_market_cap=true` — Global SOL spot reference in the masthead & Daily Dispatch.

Built-in TTL caching, request deduplication, polite public-tier pacing, and stale-while-revalidate fallback protect against upstream `429` rate limits.

---

## How Solana Is Used

1. **Live Solana Mainnet Heartbeat (`getEpochInfo`)**:
   - The masthead ticker renders the live Solana **Epoch number**, **Epoch progress bar**, and **Absolute Slot** directly from Solana Mainnet JSON-RPC (`SOLANA_RPC_URL`, defaulting to `https://api.mainnet-beta.solana.com`).
2. **Onchain SPL Token & Token-2022 Authority Audits (`getMultipleAccounts` with `jsonParsed`)**:
   - Batches live mint account inspections across featured trending pools and newly launched pools to verify whether `mintAuthority` and `freezeAuthority` are renounced (`null`) and whether the asset uses `spl-token` or `spl-token-2022`.
   - Surfaces empirical immutability rates on both the Front Page KPI strip, the Launchpad Survival Funnel, and every Embed Widget.
3. **Spec-Compliant Solana Actions / Blinks (`GET /actions.json` & `GET|POST /api/actions/brief`)**:
   - Exposes `GET /actions.json` and `GET /api/actions/brief` (with Actions CORS headers `X-Action-Version: 2.1.3` and `X-Blockchain-Ids: solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp`) returning today's live Solana headline market brief and external links to the full Daily Dispatch and lead pool embed.

---

## Writer Embed Guide

### 1. Interactive `<iframe>` Widget
```html
<iframe
  src="https://YOUR-DOMAIN/embed/pool/<SOLANA_POOL_ADDRESS>?theme=light&tf=hour"
  title="SolPulse Chronicle Live Chart"
  width="100%"
  height="390"
  style="border:0;border-radius:6px;overflow:hidden;max-width:720px;"
  loading="lazy"
></iframe>
```
Query options:
- `theme`: `light` (Editorial Newsprint) or `dark` (Terminal Dark)
- `tf`: `hour` (48 hourly candles) or `day` (48 daily candles)

### 2. Zero-JS Live SVG Sparkline Badge (Substack / Mirror / GitHub / Notion)
```markdown
[![Live Solana Pool Chart](https://YOUR-DOMAIN/api/badge/<SOLANA_POOL_ADDRESS>.svg?theme=light&tf=hour)](https://YOUR-DOMAIN/embed/pool/<SOLANA_POOL_ADDRESS>?theme=light&tf=hour)
```

---

## Setup & Local Development

### Prerequisites
- Node.js 20+ and npm 10+

### Quick Start (Zero API Key Required)
```bash
git clone https://github.com/lesson-f/solpulse-chronicle.git
cd solpulse-chronicle
npm install
cp .env.example .env
npm run dev
```
- Frontend (Vite): `http://localhost:5173`
- Backend API (Express): `http://localhost:3001`

### Upgrade to CoinGecko Pro / Analyst Onchain API
Edit your local `.env` (never committed):
```dotenv
COINGECKO_API_TIER=pro
COINGECKO_API_KEY=your_coingecko_pro_api_key
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
```

### Scripts
- `npm run dev` — Run Express API (`:3001`) + Vite client (`:5173`) concurrently
- `npm test` — Run the Vitest analytics, newsletter, SVG badge & config unit test suite
- `npm run build` — Type-check (`tsc --noEmit`) and build production frontend (`vite build`)
- `npm start` — Serve production API + built `dist/` bundle on `PORT` (default `3001`)

---

## Deployment

### Netlify Full-Stack (Included)
Configured via [netlify.toml](netlify.toml) and [netlify/functions/api.ts](netlify/functions/api.ts) (`serverless-http` wrapping `createApp()`):
- Static SPA published from `dist/`
- `/api/*` and `/actions.json` routed seamlessly to the Netlify serverless API function
- Set optional `COINGECKO_API_KEY` + `COINGECKO_API_TIER=pro` in Netlify Environment Variables if upgrading from Public Onchain mode.

### Render Web Service (Included)
Configured via [render.yaml](render.yaml):
- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Health check: `/api/health`

---

## License

MIT © [LessonF](https://github.com/lesson-f)
