# Cook or Cope: Solana Wrapped 2026

Paste a Solana wallet, or connect Phantom, and get your year of meme-coin trading as a story: what you traded, what you made or lost, what fees cost you, your best calls, Solana's coin of the year, and a verdict card to share. Written for people new to crypto: plain words, no jargon.

- Live: https://cook-or-cope-frontend.vercel.app
- Try it without a wallet: [a wallet that cooked](https://cook-or-cope-frontend.vercel.app/?w=demo-cook) · [one that coped](https://cook-or-cope-frontend.vercel.app/?w=demo)

## What's in here

| Folder | What it is | Runs on |
| --- | --- | --- |
| [`frontend/`](frontend) | Vite, React 19, TypeScript, GSAP. The story, the verdict card, Connect Phantom. | Vercel |
| [`backend/`](backend) | Express. Calls the CoinGecko Pro API and Solana RPC, computes the wrap, caches it in Postgres (Neon). | Render |

The API key stays on the backend; the browser never sees it.

## Run it locally

Needs Node 20+. Two terminals:

```bash
cd backend && npm install && cp .env.example .env && npm run dev    # http://localhost:3000
```

```bash
cd frontend && npm install && cp .env.example .env && npm run dev   # http://localhost:5173
```

Fill in `backend/.env` first (see [backend/README.md](backend/README.md)). The sample wallets work with the frontend alone.

## Where the data comes from

| What you see | Source |
| --- | --- |
| Every trade of the year, profit and loss per coin | CoinGecko `/onchain/networks/solana/wallets/{wallet}/trades`, `/onchain/wallets/{wallet}/pnl` |
| Today's price of coins you sold or still hold | CoinGecko `/onchain/simple/networks/solana/token_price/{addresses}` |
| Coin logos | CoinGecko `/onchain/networks/solana/tokens/multi/{addresses}` |
| Solana's coin of the year | CoinGecko `/coins/markets?category=solana-meme-coins`, `/coins/{id}/market_chart`, `/coins/{id}` |
| Network fees you paid | Solana JSON-RPC `getTransaction`, on a sample of your transactions |
| "73 in 100 made money" | CoinGecko Research, pump.fun wallets, April 2026 |

## Deploying

- **Vercel:** import this repo, set **Root Directory** to `frontend`, framework Vite, env `VITE_API_URL` = the backend URL.
- **Render:** web service from this repo, **Root Directory** `backend`, build `npm install`, start `npm start`, env vars as in [backend/README.md](backend/README.md).

Data by CoinGecko API.
