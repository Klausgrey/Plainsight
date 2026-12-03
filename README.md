# Cook or Cope — backend

Solana wallet year in review (2026). Express 5 + PostgreSQL (Neon). Data by CoinGecko API.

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
| `FRONTEND_URL` | The only origin allowed by CORS, e.g. `https://cookorcope.xyz`. |
| `PORT` | Port to listen on (Render sets this itself). |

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

### `GET /api/health`
`200 { "status": "ok", "db": "ok" }`, or `503` with `"db": "down"` if Postgres is unreachable.

### `GET /api/wrap/:address`
- `400 { error }`: not a base58 Solana address (32 to 44 characters).
- `200`: the wrap. Served from cache (`cached: true`) if it was built less than 12 hours ago.
- `200` with `empty: true` (other sections null): no trades in 2026.
- `429 { error }`: more than 20 requests per IP in 10 minutes.
- `502` / `503 { error }`: CoinGecko failed or is rate limiting us.

Field notes:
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
