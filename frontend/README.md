# Cook or Cope: Solana Wrapped 2026

Paste a Solana wallet and get your year of meme-coin trading as a swipeable story: what you traded, what you made or lost, your best calls, what fees cost you, Solana's coin of the year, and a verdict card to share. Written for people new to crypto: plain words, no jargon.

Live: https://cook-or-cope-frontend.vercel.app

## Try it in 10 seconds

No wallet needed. Open either sample:

- A wallet that cooked: https://cook-or-cope-frontend.vercel.app/?w=demo-cook
- One that coped: https://cook-or-cope-frontend.vercel.app/?w=demo

Click **Dig in**, then tap **Next** or press the right arrow key to move through the story.

## Run it locally

Needs Node 20+.

```bash
npm install
cp .env.example .env   # VITE_API_URL: where the backend runs (default http://localhost:3000)
npm run dev            # http://localhost:5173
```

The two samples above work without the backend. For a real wallet, run the backend too: see [../backend](../backend/README.md).

## Where the data comes from

All market and wallet data is from the CoinGecko API (Pro), called only by the backend:

| What you see | CoinGecko endpoint |
| --- | --- |
| Every trade of the year, profit and loss per coin | `/onchain/networks/solana/wallets/{wallet}/trades`, `/onchain/wallets/{wallet}/pnl` |
| Today's price of coins you sold or still hold (paper hands, open positions) | `/onchain/simple/networks/solana/token_price/{addresses}` |
| Solana's coin of the year | `/coins/markets?category=solana-meme-coins`, `/coins/{id}/market_chart` |

Network fees are read straight from the Solana blockchain (`getTransaction` over JSON-RPC) for a sample of the wallet's transactions.

## 3-minute demo

1. **(0:00)** Open the site, paste a wallet (or use the "coped" sample). The burner heats while CoinGecko data loads.
2. **(0:20)** Your year in numbers: trades, coins, a month-by-month chart.
3. **(0:45)** Profit and loss in plain words, the coins behind it, and how you compare with other pump.fun traders.
4. **(1:20)** Fees, read from the Solana blockchain. Top calls. Your fortune cookie.
5. **(2:00)** Coin of the year: did you catch it?
6. **(2:20)** The verdict card. Share it, then duel a friend's wallet.

## Stack

Vite, React 19, TypeScript, GSAP for motion, html-to-image for the share card. Deployed on Vercel; the backend runs on Render.
