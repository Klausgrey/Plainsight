<p><img src="frontend/public/plainsight.svg" width="56" height="56" alt="Plainsight logo: lines of text, one highlighted in yellow"></p>

# Plainsight

Solana meme coins, in plain words. Built for dyslexic readers and people new to crypto.

Plainsight tells you what Solana meme coins did today in short sentences, with each coin's real price before and after. You pick the font, size, spacing and colours you can read. Cook or Cope is the Wrapped part of Plainsight: paste any Solana wallet and it tells that wallet's 2026 as a short story, with a card to share.

| Page | Open it |
| --- | --- |
| Dashboard | [plainsight-eta.vercel.app](https://plainsight-eta.vercel.app/) |
| Look up a token | [plainsight-eta.vercel.app/#token](https://plainsight-eta.vercel.app/#token) |
| Your watchlist | [plainsight-eta.vercel.app/#watch](https://plainsight-eta.vercel.app/#watch) |
| Cook or Cope | [plainsight-eta.vercel.app/wrapped](https://plainsight-eta.vercel.app/wrapped/) |
| Sample wallet that did well | [/wrapped/?w=demo-cook](https://plainsight-eta.vercel.app/wrapped/?w=demo-cook) |
| Sample wallet that did badly | [/wrapped/?w=demo](https://plainsight-eta.vercel.app/wrapped/?w=demo) |

You don't need to sign in or connect a wallet, and nothing on the site asks you to buy or sell.

**Demo video** (2 minutes 19 seconds): made in Clueso from a screen recording of the live site, with an AI voiceover and captions in Lexend. Every shot lasts 5 seconds or less. [How it was made](#demo-video).

## The problem

The tools people use to follow meme coins are made for full-time traders. If you read differently, or you're new, you get a wall of numbers.

DEX Screener is a good example. A DEX (decentralised exchange) is where these coins are traded, and DEX Screener lists the trading on each one. Its Solana page is a table with twelve columns: token, price, age, transactions, volume, traders, four price changes, liquidity and market cap. Here is one row from 5 December 2026, without the coin's name:

```text
$0.0003014   1d   70,548   $3.4M   7,964   1.03%   -13.04%   -40.09%   -55.58%   $41K   $301K
```

Reading that row means knowing what the headers stand for (TXNS, 5M, 1H, 6H, 24H, MCAP) and keeping eleven numbers in order. The coin rose 1% in the last five minutes and fell 56% over the day. A minus sign and a colour, green or red, are the only clues to which is which, and the numbers keep updating while you read.

## Who gets left out

Three groups struggle with screens like this, and they overlap:

- About 1 in 10 people are dyslexic, according to the British Dyslexia Association. Dyslexia affects reading fluency, verbal memory and processing speed (Rose report, 2009), and a row of eleven numbers needs all three.
- About 1 in 12 men and 1 in 200 women have a colour vision deficiency (Colour Blind Awareness). The most common kind makes red and green hard to tell apart.
- People new to crypto haven't learned the codes yet. In that one row, "M" means minutes in 5M and millions in $3.4M.

## A case study: the founder

I'm dyslexic, and I started Plainsight because of these screens. I can see every number on a DEX screener, but I find it hard to work out what the numbers are telling me.

The data is public, and anyone can buy these coins. What shuts me out is the way the screen shows them. So I built the tool I wanted, one that says what happened in a sentence and lets me set up the page so I can read it.

## Why we treat this as an access issue

We argue for readable market data the way disability groups argue for ramps and captions.

Those groups use the social model of disability. It says barriers in the world around a person disable them, like stairs with no ramp or a video with no captions, and removing the barrier lets the person take part. The UN Convention on the Rights of Persons with Disabilities puts this in a treaty. Article 9 requires the countries that ratified it to take steps so disabled people can use information and communication technology on an equal basis with others.

Crypto says it's open to anyone, and anyone can make a wallet and buy a coin. Finding out what then happened to that coin takes fast reading, the jargon and good colour vision. We want that part to be open too.

Fixes like this help more people than they were made for. Kerb cuts were made for wheelchair users, and parents with prams and travellers with suitcases use them every day (Blackwell, "The Curb-Cut Effect", 2017). A sentence a dyslexic reader can follow is also faster for a newcomer, or for a trader who wants the short version.

The disability movement's motto is "Nothing about us without us." Plainsight was started by a dyslexic founder, and each reading feature follows published research on what helps dyslexic readers.

## What Plainsight does about it

Plainsight takes the same kind of market data, from CoinGecko, and writes it out as sentences. The numbers are still there for anyone who wants them.

| On a trading screen | On Plainsight |
| --- | --- |
| `BONK  $0.000001724  -15.2%` | Bonk costs $0.0₅172 now. Yesterday it cost $0.0₅203. ↓ Down 15%. |
| Four price changes in one row | Today's change, in words. Movers lets you switch to the last hour, this week or this month. |
| A minus sign, and red or green | An arrow and the word "Up" or "Down", with a blue and orange option |
| Codes such as MCAP and TXNS | Plain words, and "What this means" next to anything new |
| One font and one size | Eight fonts, bigger text, and the spacing and background you choose |

Tiny prices use a small number for the zeros. `$0.0₅172` means `$0.00000172`, with five zeros after the point. Trading sites use the same short form for tiny prices, and it saves you counting zeros.

We'll call it working when someone who has never traded can open the dashboard and tell a friend, in their own words, what the market did.

## What's inside

Plainsight is one site: the dashboard at `/` and Cook or Cope at `/wrapped/`.

### Dashboard (`/`)

The dashboard opens straight onto the market, laid out like CoinGecko's home page. A sidebar lists every page, so nothing hides off the edge of the screen. (Old `/app/` links still work.)

| Page | What it shows |
| --- | --- |
| All meme coins | Today in three sentences, with Read it to me, then four key numbers, three highlight cards (the whole market, busiest right now, risen the most), and every coin in one table you can narrow by category |
| A coin's own page (`#coin/<id>`) | Its price an hour, a day, a week and a month ago, a 7-day chart, what its makers say it is, whether it graduated from pump.fun, how many wallets hold it, where it trades and its address |
| Coin of the day | The coin people traded the most, on the same page layout |
| Look up a token (`#token`) | Paste any Solana token address, listed on CoinGecko or not. You get a three-line summary you can have read aloud, a price chart, graduation, holders and its markets. Search takes a pasted address too |
| Your watchlist (`#watch`) | The coins you starred, each with its price yesterday → now and the word Up or Down. Press the star next to any coin in the table, on a coin's page, or on a looked-up token. The list is kept in your browser: no account, no wallet, nothing sent to our server |
| Categories | Coins grouped by theme (dogs, cats, AI, politics and more) and by where they were launched, and how each group did |
| Movers | The coins that rose and fell the most in the last hour, today, this week or this month |
| Biggest coins | The top 25 by total value, and how much of the market the top 5 hold |
| New coins | Coins made in the last few minutes, and coins that recently "graduated" from pump.fun |

### Cook or Cope Wrapped (`/wrapped/`)

Paste a Solana wallet address, or let Phantom fill it in. Cook or Cope reads the wallet's 2026 trades and tells the year as a story:

1. Your year in numbers: trades, coins, and a month-by-month chart.
2. Profit and loss in plain words, and how you compare with other pump.fun traders.
3. The network fees you paid, read from the Solana blockchain.
4. Your best calls, your worst coin, and the "paper hands" coin you sold too early.
5. Solana's coin of the year, and whether you caught it.
6. A verdict card, Cook or Cope, to save or share. Then you can duel a friend's wallet.

Any story slide can be saved as a picture with **Save slide** at the top right. From the first slide on, a **Plainsight** button sits next to it, so you can go back to the dashboard from any point in the story.

Cook or Cope is read only. It never asks for keys or signatures. If you paste a private key by mistake, it refuses it with a warning and doesn't send it anywhere.

## Built for dyslexic readers

We added each feature below because research says it helps dyslexic readers. Everyone else gets them too.

| Feature | What it does | Why |
| --- | --- | --- |
| Reading settings | Font (Verdana by default, plus Lexend, Atkinson Hyperlegible, OpenDyslexic, Comic Neue, Andika, Geist or your device's font), text size, letter and word spacing, line spacing, line length, background, text colour, up and down colours, reading band, and moving effects. You set them once, and every page uses them. | No one font suits every reader. Verdana read well in an eye-tracking study of 48 dyslexic readers (Rello and Baeza-Yates, 2013). |
| Real prices | "Price then → price now", plus the change in words | You don't have to work out what a percent means. |
| Read it to me | Reads any summary out loud, and stops the moment you press Stop | Text-to-speech helped reading comprehension across 22 studies (Wood et al., 2018). |
| Break it down | Turns a page into one main point, the questions a newcomer would ask, and a one-sentence answer to each. The evidence shows only when you tap. | Graphic organisers help readers with learning disabilities understand text (American Speech-Language-Hearing Association evidence map). |
| Search that forgives spelling | "bonkk" and "dgos" still find Bonk and Dogs | Strict spelling in search held dyslexic users back (Berget and Sandnes, 2015). |
| What this means | A plain-language note under every chart and list, with jargon explained where it appears | Explain words in place, not in a separate glossary (W3C cognitive accessibility guidance). |
| Up and down in words | An arrow and "Up" or "Down" every time, plus a blue and orange option for colour-blind readers | A reader can miss a colour clue on its own (British Dyslexia Association style guide). |
| Clear numbers | Figures use Lexend, which has open, wide digits and a plain zero | Digits that are hard to mix up. Lexend was designed to improve reading proficiency. |
| No surprises | The page never refreshes by itself. When new numbers are ready, a quiet notice offers to show them. Motion is calm, and it turns off with your device's reduced-motion setting. | No time pressure, and nothing moves under the reader. |

The design notes for Break it down and Search, with sources, are in [frontend/docs/BREAK-IT-DOWN.md](frontend/docs/BREAK-IT-DOWN.md).

It also works for keyboard and screen-reader users:

- Every control can be reached with the keyboard.
- Page changes are announced, and focus moves to the new heading.
- Panels keep focus inside them and close with Escape.
- Arrows are read as "to", and tiny prices are read as full numbers.

## Try it in three minutes

These steps go through the whole site in order:

1. Open the [dashboard](https://plainsight-eta.vercel.app/). Press **Aa Reading settings** and pick a font and a background. The whole page changes at once.
2. Press any coin in the table to open its own page.
3. Open **Look up a token** in the sidebar and press one of the example tokens.
4. Press the star next to a few coins, then open **Your watchlist** in the sidebar.
5. On **Movers**, switch between last hour, today, this week and this month.
6. Press **Break it down** on any page, then tap a question to see the evidence.
7. Press the search button and type a coin name with a typo, such as `bonkk`.
8. Press **Wrapped**. Open a sample wallet or paste your own, then press **Dig in**. Tap **Next** or use the arrow keys. Press **Save slide** to keep a slide, and **Plainsight** to go back.

## Demo video

The demo is a 2 minute 19 second video, made in [Clueso](https://www.clueso.io/) from one screen recording of the live site.

- **Opening test.** A trading row with bare percentages and a 5-second countdown. The answer: the coin is up 1% in five minutes and down 56% over the day.
- **Why.** Most crypto apps expect fast reading, jargon and good colour vision, and about one in ten people is dyslexic.
- **The site, in short shots.** The three sentences read aloud, reading settings, prices then → now, a coin's page, a token lookup, and a quick run through Cook or Cope.
- **Ending.** The same market in one sentence, the not-financial-advice line, and the link.

The video follows the same rules as the site. Every shot lasts 5 seconds or less, so no screen sits still. Captions run throughout, in Lexend on a dark box. The voiceover is an AI voice (ElevenLabs "Bradford", through Clueso).

## How it works

The three pages are static files on Vercel. They get their data from one Express backend on Render.

```mermaid
flowchart LR
  subgraph Site["One site on Vercel"]
    A["Dashboard<br/>at /"]
    W["Cook or Cope<br/>at /wrapped/"]
  end
  subgraph API["Backend on Render"]
    S["GET /api/snapshot<br/>today's market, cached 5 min"]
    R["GET /api/wrap/:address<br/>a wallet's 2026 story"]
  end
  CG[("CoinGecko API")]
  RPC[("Solana RPC")]
  DB[("Postgres on Neon<br/>wrap cache")]
  A --> S
  W --> R
  S --> CG
  R --> CG
  R --> RPC
  R --> DB
```

- The CoinGecko API key lives only on the backend, so the browser never sees it.
- Today's market takes about 22 CoinGecko calls, so the backend caches it. It fetches a new copy only when someone asks and the saved one is over 5 minutes old.
- A wallet's story is cached in Postgres for 12 hours. The database is only a cache, so the app still works if it's down.
- If the backend is asleep, the dashboard shows the last numbers saved into the page, then offers the live ones when they arrive.

## Where the data comes from

Market and wallet data comes from the CoinGecko API (Pro). Network fees come from the Solana blockchain, through its RPC (remote procedure call) interface.

| What you see | Source |
| --- | --- |
| Solana meme coins: price, changes, total value, 7-day line | CoinGecko `/coins/markets?category=solana-meme-coins` |
| The whole meme coin market, and Solana's price | CoinGecko `/coins/categories`, `/simple/price` |
| Theme groups and launchpads | CoinGecko `/coins/markets?category=…` for each group |
| New coins, graduated coins, busiest right now | CoinGecko on-chain `/onchain/networks/solana/new_pools`, `/onchain/pools/megafilter`, `/onchain/networks/solana/trending_pools` |
| A wallet's trades, and profit and loss | CoinGecko on-chain `/onchain/networks/solana/wallets/{wallet}/trades`, `/onchain/wallets/{wallet}/pnl` |
| Today's price of coins sold or still held | CoinGecko on-chain `/onchain/simple/networks/solana/token_price/{addresses}` |
| Coin logos in Wrapped | CoinGecko on-chain `/onchain/networks/solana/tokens/multi/{addresses}` |
| Solana's coin of the year | CoinGecko `/coins/markets`, `/coins/{id}/market_chart`, `/coins/{id}` |
| Network fees you paid | Solana JSON-RPC `getTransaction`, on a sample of your transactions |
| "73 in 100 made money" | CoinGecko Research, pump.fun wallets, April 2026 |

## Project structure

The site and the backend live in one repository:

```text
plainsight/
├── frontend/                  One Vite site, three pages
│   ├── index.html             Plainsight dashboard (plain HTML and JS)
│   ├── app/index.html         Sends old /app/ links to /
│   ├── wrapped/index.html     Cook or Cope entry page
│   ├── src/                   Cook or Cope (React 19, TypeScript, GSAP)
│   ├── public/                Logo and tab icons
│   └── docs/                  Design notes
└── backend/                   Express 5 API
    ├── src/routes/            /api/wrap
    ├── src/services/          CoinGecko, Solana RPC, wrap maths, market snapshot
    ├── src/db/                Postgres (Neon) cache
    ├── schema.sql             Run once to create the cache table
    └── docs/API.md            Full API reference
```

The dashboard is plain HTML and JavaScript on purpose. They load fast, and every reading setting is a CSS variable. Cook or Cope is a React app because it's an animated, swipeable story. The dashboard keeps your reading settings in one saved setting, `plainsight-reading`, in the browser's local storage.

## Run it locally

You need Node 20 or newer, and a CoinGecko Pro API key for live data.

Clone the repository first:

```bash
git clone https://github.com/Klausgrey/plainsight.git && cd plainsight
```

Start the backend in one terminal. Fill in `backend/.env` before the first run.

```bash
cd backend && npm install && cp .env.example .env && npm run dev
```

It runs at `http://localhost:3000`. Start the site in a second terminal:

```bash
cd frontend && npm install && npm run dev
```

Then open one of these:

- `http://localhost:5173` for the dashboard
- `http://localhost:5173/wrapped/` for Cook or Cope

Without the backend, the two Wrapped sample wallets still work, and the dashboard shows the last numbers saved into the page.

### Environment variables

Set these before you run or deploy:

| Where | Name | What it is |
| --- | --- | --- |
| backend | `COINGECKO_API_KEY` | CoinGecko Pro API key. Server only, never logged or sent to the browser. |
| backend | `DATABASE_URL` | Neon Postgres connection string. It's only a cache: the app works without it, but repeat wallets load slower. |
| backend | `FRONTEND_URL` | Sites allowed to call the API, comma-separated. For example `https://plainsight-eta.vercel.app,http://localhost:5173` |
| backend | `PORT` | Port to listen on. Render sets it. |
| backend | `SOLANA_RPC_URL` | Optional. A Solana RPC endpoint for reading fees. Without it, the backend uses the public endpoint with a smaller sample. |
| frontend | `VITE_API_URL` | The backend's address. Leave it unset locally, and it uses `http://localhost:3000`. On Vercel, set it to the Render URL. |

More detail is in the [backend README](backend/README.md).

## Deploy

The site goes on Vercel and the backend on Render.

### Frontend on Vercel

- Set the root directory to `frontend` and the framework to Vite. The build command is `npm run build` and the output is `dist`.
- Set `VITE_API_URL` to the backend's Render URL.
- The build stops itself if `VITE_API_URL` points at localhost, so a broken site can't go live by accident.

### Backend on Render

- Make a web service with the root directory `backend`. The build command is `npm install` and the start command is `npm start`.
- Set the backend environment variables above. `FRONTEND_URL` must include your Vercel address.
- Set the health check path to `/api/health`. It doesn't depend on the database.
- Run `backend/schema.sql` once on the Neon database.

## API

The backend answers five requests:

| Request | What it returns |
| --- | --- |
| `GET /api/health` | `{ "status": "ok" }` |
| `GET /api/health/db` | Whether Postgres is reachable |
| `GET /api/snapshot` | Today's Solana meme coin market, for the dashboard |
| `GET /api/coin/:id` | One CoinGecko coin in detail: description, groups, links, holders, graduation, markets, price line. Cached 10 minutes. |
| `GET /api/token/:address` | The same facts for any Solana token address. 404 if CoinGecko doesn't know it. |
| `GET /api/wrap/:address` | A wallet's 2026 Wrapped story. 20 requests per 10 minutes per visitor. |
| `POST /api/font-request` | "Can't find your font?" requests from the reading settings |

The full reference is in the [backend README](backend/README.md) and [backend/docs/API.md](backend/docs/API.md).

## Security and privacy

Plainsight only reads public data. These rules protect you and the service:

- The app never asks for a private key, a seed phrase or a signature.
- The CoinGecko API key stays on the server. It's never logged or sent to the browser.
- Wallet addresses are checked before they're used.
- A pasted private key is refused with a warning and never sent anywhere.
- The API has rate limits, a cap on how many Wrapped stories build at once, and a cap on trades per wallet, so one busy wallet can't use up the data budget.
- Coin names from outside sources are cleaned before they're shown.
- Your watchlist stays in your browser's local storage. It is never sent to our server.

## Not financial advice

Plainsight explains what happened and never tells you to buy or sell. Most new meme coins lose most of their value, and prices change all the time.

## Credits

Plainsight is built on these:

- Market and wallet data from the [CoinGecko API](https://www.coingecko.com/en/api).
- Fonts: Verdana, Lexend, Outfit, Atkinson Hyperlegible, OpenDyslexic, Comic Neue, Andika, Geist, Gabarito and Bagel Fat One.
- The research behind the reading features is listed in [frontend/docs/BREAK-IT-DOWN.md](frontend/docs/BREAK-IT-DOWN.md).
