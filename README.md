# Market Foundry

A dependency-free browser prototype for a business and stock-market simulation game.

## Run

Open `index.html` directly or host the files on GitHub Pages. No install, build
step, desktop wrapper, Electron, Tauri, or executable runtime is required.

## Web-only build rules

- The playable game is plain `index.html`, `styles.css`, `game.js`, and optional
  `supabase-config.js`.
- Rendering uses responsive HTML UI plus an HTML5 canvas for the live price chart.
- The game runtime uses a `requestAnimationFrame` loop for HUD/FPS updates.
- Keyboard controls: Arrow/WASD changes selected company or quantity, Enter
  advances one day, Space places the current trade, M toggles sound.
- Touch controls: swipe the chart left/right to change company; swipe up/down to
  advance time.
- Sound effects use Web Audio synthesis, so no audio files are required.

## Public deployment

Enable GitHub Pages on this repository (Settings → Pages → Deploy from branch
`main`, root `/`) to host the game at
`https://robertmarkmagic.github.io/market-foundry/`.

A live copy also remains at `https://freezer.guru/apps/market-foundry/`. Relative
asset paths are preserved so the game stays runnable without a build step.

## Email signup and cloud saves

GitHub Pages is static, so cloud accounts and saved games need a hosted database.
This prototype is wired for Supabase Auth and a Postgres `saved_games` table.

1. Create a free Supabase project.
2. Open the Supabase SQL editor and run everything in `supabase-schema.sql`.
3. In Supabase, copy the Project URL and public anon key from Project Settings > API.
4. Paste them into `supabase-config.js`:

```js
window.MARKET_FOUNDRY_SUPABASE = {
  url: "https://your-project.supabase.co",
  anonKey: "your-public-anon-key",
  siteUrl: "https://freezer.guru/apps/market-foundry/",
  redirectTo: "https://freezer.guru/apps/market-foundry/"
};
```

Use only the public anon key in the website. Never paste the service-role key into
GitHub Pages. Row-level security in `supabase-schema.sql` limits each player to
their own saved-game row.

### Supabase email link settings

If a sign-in email opens `http://localhost:3000`, Supabase is still using a local
development redirect. Fix it in Supabase Dashboard > Authentication > URL
Configuration:

- Site URL: `https://freezer.guru/apps/market-foundry/`
- Redirect URLs: add `https://freezer.guru/apps/market-foundry/**`
- Optional exact redirect: add `https://freezer.guru/apps/market-foundry/`

Old email links cannot be changed after they are sent. After updating Supabase,
request a new save-game email link from the live game.

## Current gameplay

Core playable loop (Guided Mode):

1. Start a new game and follow the short startup guide.
2. Run **one day** at a time with **+1 day**.
3. Adjust Nova's price/production/marketing/research, Apply, then advance another day.
4. Complete Challenge 1 (survive week 1 with cash and one profitable day).
5. Open **Advanced Tools** when you want trading, factories, options, and M&A.

Also included when advanced systems are visible:

- Trade ten fictional companies using market, limit, stop, and stop-limit orders.
- See simulated Level 2 bids and asks.
- Advance time and react to company news.
- Track cash, holdings, average cost, profit/loss, and net worth.
- Stock prices respond to fundamentals, volatility, growth, and events.
- Run Nova Devices by setting product price, production, marketing, and research budgets.
- Company decisions affect demand, inventory, profit, cash, growth, and share price.
- Open short positions under a margin limit and cover them by buying shares.
- Receive quarterly dividends on long positions and owe them on short positions.
- Review open orders and account activity in the trading ledger.
- Finance Nova with bonds or new shares, repay debt, and conduct buybacks.
- Track voting ownership and retain majority control of the board.
- Bond interest reduces operating profit while share issuance dilutes fair value.
- Navigate evolving interest rates, inflation, GDP growth, confidence, and fuel costs.
- Economic conditions affect company demand, costs, profits, bond coupons, and valuations.
- Industries have different sensitivities to recessions and inflation shocks.
- Save and load campaigns locally in the browser.
- Create an email account and save/load the campaign from the cloud when Supabase is configured.
- Choose easy, normal, or hard difficulty when starting a new game.
- Complete a 10-year campaign with wealth, market-share, liquidity, and control objectives.
- Campaigns end through personal bankruptcy, corporate bankruptcy, or year-end scoring.
- Accumulate strategic stakes in rival companies and pay rising control premiums.
- Gain subsidiary earnings and industry-specific synergies at majority ownership.
- Manage separate mainstream, budget, and premium product lines.
- Build factories, stores, and supply chains in Founder Empire.
- Follow a short guided tutorial, then a persistent next-step coach in Guided Mode.
- Buy call and put options; compete with four AI funds; watch market ripples.

## Foundation

The order-book design is inspired by Dave Cliff's Bristol Stock Exchange (BSE):
https://github.com/davecliff/BristolStockExchange

BSE is licensed under the MIT License. Its original source and license are preserved in
`work/BristolStockExchange` in the project workspace. This prototype is a new JavaScript
implementation of the core educational concepts rather than a direct port of `BSE.py`.
