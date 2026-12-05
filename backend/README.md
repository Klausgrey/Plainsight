# Plainsight backend

The API behind Plainsight: today's Solana meme coin market for the dashboard, and the Cook or Cope 2026 Wrapped story for a wallet. Express 5, PostgreSQL (Neon) as a cache. Data by CoinGecko API.

## Setup

```bash
npm install
cp .env.example .env   # then fill in the values
npm run dev            # or: npm start
```

Node 20+.

## Environment variables

| Name | What |
| --- | --- |
| `COINGECKO_API_KEY` | CoinGecko Pro API key (Analyst plan). Server side only, never sent to the client or logged. |
| `DATABASE_URL` | Neon connection string (`...?sslmode=require`). |
| `FRONTEND_URL` | Origins allowed by CORS, comma-separated, e.g. `https://your-app.vercel.app,http://localhost:5173`. Exact match: scheme, host and port, no path. |
| `PORT` | Port to listen on (Render sets this itself). |
| `SOLANA_RPC_URL` | Optional. A Solana RPC endpoint for reading network fees, e.g. a free Helius key. Without it the public endpoint is used with a smaller sample. |

## Database (Neon)

Run `schema.sql` once, either:

- in the Neon console: **SQL Editor** → paste the contents of `schema.sql` → **Run**, or
- from your machine: `psql "$DATABASE_URL" -f schema.sql`

## Raw samples

Save raw CoinGecko responses for a wallet to `samples/`:

```bash
npm run samples -- <solana-wallet-address>
```

## API

Full response reference and missing-data guidance for the frontend: [docs/API.md](docs/API.md).

### `GET /api/health`
`200 { "status": "ok" }`. The database is only a cache, so health never depends on it.

### `GET /api/health/db`
`200 { "status": "ok", "db": "ok" }`, or `503` with `"db": "down"` if Postgres is unreachable.

### `GET /api/snapshot`
Today's Solana meme coin market for the Plainsight dashboard and landing page: coins, theme groups, launchpads, new, graduated and trending pools. About 22 CoinGecko calls, so it is cached and refreshed only on request when over 5 minutes old. `Cache-Control: public, max-age=60`.

### `POST /api/font-request`
Plain-text body, a font name (2 to 40 letters, numbers, spaces or dashes). Logged only. Origin must be in `FRONTEND_URL`; 10 per hour per IP.

### `GET /api/wrap/:address`
- `400 { error }`: not a base58 Solana address (32 to 44 characters).
- `200`: the wrap. Served from cache (`cached: true`) if it was built less than 12 hours ago.
- `200` with `empty: true` (other sections null): no trades in 2026.
- `429 { error }`: more than 20 requests per IP in 10 minutes.
- `502` / `503 { error }`: CoinGecko failed or is rate limiting us.

Field notes:
- `dataUntil` (ISO time): trades from the last 24 hours are left out so CoinGecko's data has settled. Everything in the wrap covers 2026 trades up to this moment. Change `TRADE_DELAY_HOURS` in `src/services/wrapService.js` to adjust.
- Everything covers 2026 only (UTC). `pnl`, `topCalls`, `worstToken`, `ladder`, `traderType` and `verdict` are computed from the 2026 trades (FIFO), not CoinGecko's all-time PnL. A token sold in 2026 but bought earlier uses CoinGecko's all-time average buy price as its cost; if that is unknown, the token is left out. `unrealizedUsd` values tokens still held from 2026 buys at today's price.
- SOL, USDC and USDT are the assets traded *with*: counted in trade numbers and volume, never as a token in per-token stats.
- `numbers.busiestMonth` is a short month name (`"Mar"`). `favouriteHourUtc` is 0–23 in UTC.
- `worstToken.lossPct` and `lossUsd` are positive magnitudes. `worstToken` is null if no token lost money.
- `paperHands.soldAt` is the average sell price in USD (unrounded, since memecoin prices are tiny).
- `daysHeld` comes from FIFO matching of 2026 trades. It is null for tokens with no buys in 2026.

## Postman

| Request | Expect |
| --- | --- |
| `GET {{base}}/api/health` | 200 |
| `GET {{base}}/api/wrap/<real wallet>` | 200, `cached: false` |
| same request again | 200, `cached: true` |
| `GET {{base}}/api/wrap/not-a-wallet` | 400 `{ "error": "Invalid Solana wallet address" }` |
| `GET {{base}}/api/wrap/<wallet with no 2026 trades>` | 200, `empty: true` |
| 21 wrap requests within 10 min | 429 |

Set `base` to `http://localhost:3000` locally, or your Render URL.

## Deploying on Render

Web Service, build `npm install`, start `npm start`, and set the env vars above.
