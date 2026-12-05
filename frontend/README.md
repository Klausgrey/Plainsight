# Plainsight frontend

One Vite site with three pages. The overview, the reading features and the deploy steps are in the [main README](../README.md).

| Path | File | What it is | Built with |
| --- | --- | --- | --- |
| `/` | `index.html` | Landing page | Plain HTML, CSS and JS |
| `/app/` | `app/index.html` | Plainsight dashboard | Plain HTML, CSS and JS |
| `/wrapped/` | `wrapped/index.html` + `src/` | Cook or Cope Wrapped | React 19, TypeScript, GSAP, html-to-image |

## Run it

You need Node 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173, http://localhost:5173/app/ or http://localhost:5173/wrapped/.

For live numbers and real wallets, run the backend too ([../backend](../backend/README.md)). Without it:
- the Wrapped samples work: `/wrapped/?w=demo-cook` and `/wrapped/?w=demo`
- the dashboard shows the last numbers saved into the page

## Build

```bash
npm run build     # type check, then build all three pages into dist/
npm run preview   # serve dist/ locally
```

`vite.config.ts` lists the three pages. A new page needs its own `index.html` in a folder and a line there.

## Settings

| Name | What it is |
| --- | --- |
| `VITE_API_URL` | The backend's address, such as your Render URL. Leave it unset when developing: it then uses http://localhost:3000. |

A production build stops with an error if `VITE_API_URL` points at localhost, so a deployed site can never call your own computer. To test a production build locally, use `npm run build -- --mode development`.

## How the pages fit together

- **One reading setting.** Font, size, spacing, background, colours and motion are saved once in local storage under `plainsight-reading`. The landing page and dashboard read it on load, so a choice made on one shows on the other.
- **Live numbers.** The landing page and dashboard call `GET /api/snapshot` on the backend. The dashboard also carries a saved copy of the numbers inside the page. It shows that copy if the backend is asleep, then offers the live numbers when they arrive.
- **Links.** The Wrapped buttons open `/wrapped/`. Cook or Cope's first screen has a "Plainsight" button back to the dashboard. Old share links (`/?w=…`) forward to `/wrapped/`.
- **Logo.** The mark is drawn inline in the landing page and dashboard (`#i-mark`) and saved as `public/plainsight.svg` for the browser tab. Cook or Cope keeps its flame icon (`public/favicon.svg`).

## Cook or Cope in 3 minutes

1. Open `/wrapped/` and paste a wallet, or open the "coped" sample. The burner heats while the data loads.
2. Your year in numbers: trades, coins, a month-by-month chart.
3. Profit and loss in plain words, the coins behind it, and how you compare with other pump.fun traders.
4. Fees, read from the Solana blockchain. Top calls. Your fortune cookie.
5. Coin of the year: did you catch it?
6. The verdict card. Save or share it, then duel a friend's wallet.

Tap **Next** or press the right arrow key to move on.

## Code map for Cook or Cope

| File | What it does |
| --- | --- |
| `src/App.tsx` | The story: screens, navigation, loading a wallet |
| `src/story.tsx` | Which screens show, in which order |
| `src/screens/` | Start, story, reveal and end screens |
| `src/lib/api.ts` | Calls `GET /api/wrap/:address`, and the sample wallets |
| `src/lib/normalize.ts` | Checks the backend's answer, and refuses pasted private keys |
| `src/lib/format.ts` | Money, percent and date formats |
| `src/lib/fx.ts`, `src/lib/transitions.ts` | Motion. Respects reduced motion, and stays readable by screen readers. |
| `src/lib/music.ts` | Background music. It only starts when the user turns it on. |
| `src/main.tsx` | Starts the app, with a "Start over" screen if something breaks |
