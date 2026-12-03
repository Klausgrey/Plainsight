# Cook or Cope API: frontend guide

The backend has two endpoints. The one you'll use is `GET /api/wrap/:address`, which returns a wallet's whole 2026 wrap in one JSON response. This guide covers how to call it, every field in the response, and **what to show when a field is missing**.

- **Base URL:** `http://localhost:3000` locally. In production, the Render URL.
- **CORS:** only the origin set in the backend's `FRONTEND_URL` env var can call the API. If you get CORS errors, check that value.

---

## 1. Calling the wrap

```js
const res = await fetch(`${API_BASE}/api/wrap/${address}`);
const body = await res.json();
if (!res.ok) showError(body.error); // every error response is { error: string }
```

### How long it takes

| Case | Time |
| --- | --- |
| First request for a wallet | **5 to 30+ seconds**, longer for very active wallets. Show a proper loading screen. |
| Same wallet again within 12 hours | Under a second. `cached: true` in the response. |

If two people open the same wallet at the same moment, the backend builds the wrap only once, so the second request just waits for the first. Don't retry while a request is still pending.

### Status codes

| Status | Meaning | What to show |
| --- | --- | --- |
| `200` | The wrap. Check `empty` first (see section 3). | The wrap |
| `400` | Not a valid Solana address (base58, 32 to 44 characters). | "That doesn't look like a Solana wallet address." You can check this before calling, with the same regex: `/^[1-9A-HJ-NP-Za-km-z]{32,44}$/` |
| `429` | More than 20 wrap requests from this IP in 10 minutes. | "Too many lookups, try again in a few minutes." The `RateLimit` response header says when the limit resets. |
| `502` | CoinGecko failed. | "Couldn't load wallet data right now. Try again." |
| `503` | CoinGecko is rate limiting us. | "Busy right now, try again in a minute." |
| `500` | Something broke on our side. | Generic error and retry button |

`GET /api/health` returns `200 { "status": "ok", "db": "ok" }` when everything is up. You don't need to call it from the app.

---

## 2. Response shape

Every amount is in **US dollars**, every time is **UTC** (ISO 8601), and every number is already rounded for display unless a field says otherwise.

```jsonc
{
  "wallet": "DS2WdDkFjZL1qqoAMp211KsnYyNGpzuNAw8vzmCVXDBu",
  "year": 2026,
  "generatedAt": "2026-12-03T19:14:42.739Z", // when this wrap was built
  "cached": false,                            // true = served from the 12 hour cache
  "dataUntil": "2026-12-02T19:14:00.000Z",    // trades after this are not included (see below)
  "empty": false,                             // true = no trades in 2026, everything below is null
  "attribution": "Data by CoinGecko API",     // MUST be shown on screen, see section 5

  "numbers": {
    "tradeCount": 34,
    "buyCount": 19,
    "sellCount": 15,
    "tokensTouched": 7,          // distinct tokens traded (SOL, USDC, USDT not counted)
    "volumeUsd": 562.6,
    "monthly": [0,0,0,0,0,0,0,0,0,0,0,34], // trades per month, Jan to Dec
    "busiestMonth": "Dec",       // short month name
    "favouriteHourUtc": 18,      // 0 to 23, UTC. Convert to local time if you want
    "nightTrades": 0             // trades between 00:00 and 04:59 UTC
  },

  "pnl": {
    "realizedUsd": 5.96,         // profit/loss locked in by selling
    "unrealizedUsd": 1.21,       // paper profit/loss on tokens still held (bought in 2026)
    "totalUsd": 7.17
  },

  "ladder": {
    "bucket": "Made $1 to $500", // see the bucket list below
    "crowdPct": 65.1             // % of pump.fun wallets in this bucket
  },

  "topCalls": [                  // best trades by % gain, up to 5, best first
    {
      "symbol": "HireMe",
      "address": "7DGCdfemU636E6spRxqXncRV9d2rmsMfntCABEWDpump",
      "gainPct": 21.4,           // average sell price vs average buy price
      "profitUsd": 23.96,
      "daysHeld": 0              // can be a fraction, e.g. 0.1 = about 2.4 hours
    }
  ],

  "mostTraded": {                // token with the most 2026 volume, win or lose
    "symbol": "HireMe",
    "address": "7DGCdfemU636E6spRxqXncRV9d2rmsMfntCABEWDpump",
    "volumeUsd": 248.04,
    "tradeCount": 6,
    "pnlUsd": 23.96              // realized + unrealized on this token
  },

  "worstToken": {                // token that lost the most dollars
    "symbol": "bc1z",
    "address": "H5VkdwL2L3R3mkCNnFt9rPpod17GYj69wgfS1FJppump",
    "lossPct": 26.8,             // POSITIVE number: "lost 26.8%"
    "lossUsd": 9.71,             // POSITIVE number: "lost $9.71"
    "daysHeld": 0,
    "firstBuyAt": "2026-12-03T18:43:48.000Z"
  },

  "holdScore": {
    "score": 73,                 // 0 to 100: high = held winners longer than losers (good)
    "status": "ok",              // "ok" | "no_sells" | "only_winners" | "only_losers"
    "avgWinnerHoldDays": 0,
    "avgLoserHoldDays": 0
  },

  "paperHands": {                // a token they sold that pumped afterwards
    "symbol": "WIF",
    "address": "...",
    "soldAt": 0.0000048600426,   // average sell price in USD. NOT rounded (memecoin prices are tiny)
    "multiple": 3.2,             // price now / price they sold at
    "leftOnTableUsd": 412.5      // what the sold tokens would be worth now, minus what they got
  },

  "traderType": "Vibes Trader",
  "verdict": "COOK"              // "COOK" (total PnL above 0) or "COPE" (0 or below)
}
```

### What the data covers

- **2026 only**: every number covers trades from 1 January 2026 (UTC) up to `dataUntil`.
- **24 hour delay:** trades from the last 24 hours are left out so CoinGecko's data has settled, and `dataUntil` tells you the exact cutoff. Show it somewhere small, e.g. *"Trades up to 2 Dec, 19:14"*. That way someone who traded today knows why it isn't there yet.
- **SOL, USDC and USDT** are what people trade *with*. They count in trade numbers and volume, but never appear as a token in top calls, worst token, most traded or paper hands.

### Fixed values

**`ladder.bucket`** is one of these strings:

| `bucket` | `crowdPct` |
| --- | --- |
| `"Made over $1,000"` | 5.4 |
| `"Made $500 to $1,000"` | 2.8 |
| `"Made $1 to $500"` | 65.1 |
| `"Lost $1 to $500"` | 25.2 |
| `"Lost $500 to $1,000"` | 0.7 |
| `"Lost over $1,000"` | 0.8 |
| `"flat"` | `null` (realized PnL between −$1 and $1) |

The bucket is based on `pnl.realizedUsd`. Source line to show with it: *CoinGecko Research, pump.fun wallets, April 2026*.

**`traderType`** is one of these strings, checked top to bottom (the first that fits wins):

| `traderType` | Rule |
| --- | --- |
| `"Exit Liquidity Enjoyer"` | Hold score below 35 (sold winners fast, held losers) |
| `"Degen Speedrunner"` | Average hold under 1 day and more than 500 trades |
| `"Certified Chef"` | Realized PnL above 0 and more than half of sold tokens made money |
| `"Bag Holder Supreme"` | Held the worst token more than 30 days |
| `"Vibes Trader"` | Everyone else |

---

## 3. When data is missing: what to show

### The whole wrap: `empty: true`

The wallet has no trades in 2026 before `dataUntil`. Everything except `wallet`, `year`, `generatedAt`, `cached`, `dataUntil`, `empty` and `attribution` is `null` (`topCalls` is `[]`).

**Show:** one dedicated screen instead of the normal flow, e.g. *"You didn't cook. You didn't cope. You just… didn't."* with "Try another wallet" and share buttons. Mention `dataUntil` in case they only traded in the last 24 hours.

### Field by field (when `empty` is `false`)

These are the **only** fields that can be null or empty in a non-empty wrap. Everything not listed here always has a value.

| Field | When | Suggested fallback |
| --- | --- | --- |
| `topCalls` is `[]` | No token made a profit with at least $20 bought | Show **`mostTraded`** on that screen instead (e.g. *"Your main character: HireMe, $248 traded"*), or *"No winners. Not one."* |
| `mostTraded` is `null` | Only SOL/USDC/USDT trades | Skip the screen |
| `mostTraded.pnlUsd` is `null` | Token sold in 2026 but bought before, cost unknown | Hide the PnL line |
| `worstToken` is `null` | No token lost money | *"Untouchable: not a single losing token."* |
| `worstToken.lossPct` is `null` | Average prices unavailable | Show only `lossUsd` |
| `worstToken.firstBuyAt` is `null` | Token was bought before 2026 | Hide the "first bought" line |
| `paperHands` is `null` | Nothing they sold went above 1.5× their sell price afterwards. **This is the most common case.** | *"Good exits: nothing you sold ran without you."* |
| `holdScore.score` is `null` | See `holdScore.status` below | Copy based on status |
| `holdScore.avgWinnerHoldDays` / `avgLoserHoldDays` is `null` | No winners / no losers among closed trades | Hide that line |
| `ladder.bucket` is `"flat"`, `crowdPct` is `null` | Realized PnL between −$1 and $1 | *"Broke even. Perfectly balanced."* and no crowd %|
| `symbol` is `null` (any token object) | CoinGecko has no name for it | Shortened address: `address.slice(0, 4) + "…" + address.slice(-4)` |
| `daysHeld` is `null` (any token object) | Token was bought before 2026 | Hide it, or *"held since before 2026"* |
| `busiestMonth` / `favouriteHourUtc` is `null` | Never in a non-empty wrap | (none needed) |

**`holdScore.status` copy:**

| `status` | `score` | Suggested copy |
| --- | --- | --- |
| `"ok"` | 0 to 100 | Show the score |
| `"no_sells"` | `null` | *"Never sold a thing. Diamond hands, or forgot the password?"* |
| `"only_winners"` | `null` | *"Every token you sold was a winner."* |
| `"only_losers"` | `null` | *"Every token you sold was a loser."* |

### Values that are present but need care

| Value | Why | Do this |
| --- | --- | --- |
| `daysHeld`, `avgWinnerHoldDays`, `avgLoserHoldDays` are `0` or under `1` | Bought and sold within hours | Show hours: `Math.round(days * 24)`, and "under an hour" for 0 |
| `numbers.nightTrades` is `0` | No trades after midnight UTC | *"You slept at night. Respect."* |
| `pnl.unrealizedUsd` is `0` | Nothing still held, or no current price | Fine to hide |
| `paperHands.soldAt` | Tiny numbers like `0.0000048` | Format with significant digits, e.g. `toPrecision(3)` → `$0.00000486` |
| `worstToken.lossPct`, `lossUsd` | Positive numbers | Add the minus sign or "lost" yourself |
| `pnl.*`, `mostTraded.pnlUsd` | Can be negative | Format the sign: `-$12.40` / `+$12.40` |

---

## 4. Formatting tips

- **Money:** `new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(n)`. For big round figures you can use `notation: 'compact'` ($1.2K).
- **Times:** `favouriteHourUtc` and `dataUntil` are UTC. Convert to the viewer's local time if you show them as times of day.
- **Token links:** every token object has its `address`. Link to e.g. `https://www.geckoterminal.com/solana/tokens/{address}`.

---

## 5. Attribution (required)

The data comes from the CoinGecko API, and its terms require visible attribution. Show the `attribution` string (*"Data by CoinGecko API"*) on screen, e.g. in the footer of the wrap and on share images. Link it to `https://www.coingecko.com/en/api` where it's clickable.
