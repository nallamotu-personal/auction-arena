# Auction Arena: setup

The game is a static website (HTML, CSS, JavaScript). It has no build step, no server code, no SQL and no AI keys.

- **Solo / same screen** works straight away, even with no setup.
- **Online rooms** need a free Firebase Realtime Database (a NoSQL JSON store) for live bids.

## 1. Run it on your computer

ES modules need a local web server (opening `index.html` by double-clicking won't work):

```bash
cd ipl-auction
python -m http.server 8080
# then open http://localhost:8080
```

Tip: open `http://localhost:8080/?tabs=1` in two browser windows to try online rooms between windows on one computer, without Firebase.

## 2. Turn on online rooms (Firebase, free Spark plan, about 5 minutes)

1. Go to https://console.firebase.google.com and click **Create a project** (Google Analytics can stay off).
2. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable.** Players join without making accounts.
3. **Build → Realtime Database → Create database.** Pick a location near you (e.g. `asia-southeast1`) and start in **locked mode**.
4. Open the **Rules** tab, replace everything with the contents of `database.rules.json`, and click **Publish**.
5. **Project settings (gear icon) → General → Your apps → Web (`</>`)**. Register the app; you don't need Firebase Hosting. Copy the `firebaseConfig` values.
6. Paste them into `firebase-config.js`. Make sure `databaseURL` is included; it's shown on the Realtime Database page.

The config values are not secret. Firebase web configs are meant to sit in the browser, and the security rules protect the data.

**Free plan limits and the waiting room:** Firebase's free plan allows 100 simultaneous connections. Only players inside an online room hold one; the home page, its open-rooms list and the live counters use plain HTTPS reads, so browsing costs nothing. `window.ARENA_CAPACITY` in `firebase-config.js` (default 90) is the most players let into rooms at once. Anyone arriving after that goes to the waiting room: they keep their place in line by checking in every 5 seconds (no live connection), see their position, how many are playing and waiting and the total number of visitors, and walk in automatically, first come first served, when a seat opens. Players rejoining a room they were in get a few reserved places. Visitors are counted once per browser. Open `?preview=wait` to see the waiting room design with sample numbers.

## 3. Deploy to Vercel (free Hobby plan)

1. Push the `ipl-auction` folder to a GitHub repository.
2. At https://vercel.com click **Add New → Project**, import the repo, set **Framework preset: Other**, leave the build command empty, then **Deploy**.
3. Share `https://your-project.vercel.app`. Every push to GitHub redeploys automatically.
4. In Firebase **Authentication → Settings → Authorized domains**, add your `*.vercel.app` domain.

## How rooms work

- The host's browser runs the auctioneer: the clock, bid validation and the 10 AI franchises. Other players only send "bid" or "pass".
- **Public** rooms show up in "Open rooms" on the home page. **Locked** rooms are hidden and need the code (plus the password, if one was set). The host can lock or unlock a room from the lobby.
- If the host leaves mid-auction, the earliest remaining player takes over and the auction carries on.
- If a player drops out, AI runs their team until they rejoin with the same code.

## Data and sources

Eight auctions are included: 2020, 2021 (mini), 2022 (mega), 2023, 2024 (mini), 2025 (mega, with Right to Match), 2026 (mini) and 2027 (upcoming mini).

- **2026:** the official 359-player list with sets, ages and base prices (BCCI list via InsideSport); retained squads and purses from Wikipedia's IPL 2026 personnel page, cross-checked with ESPNcricinfo; all 77 sales (₹215.45 Cr) from Wikipedia and Wisden.
- **2020–2025:** sold and unsold players, base prices, prices, retained squads, purses and RTM cards from Wikipedia auction pages, CricTracker, Business Standard and Scroll. Each season's total spend matches the officially reported figure. Set order for these years is rebuilt from marquee lists and role/capped groupings.
- **2027:** the official 282-player auction list and the purses and retained squads teams carry into the 16 December 2026 auction. Its verdict is projected on IPL 2026 form.
- **Season scoring (2019–2026):** IPL batting and bowling leaderboards (CricTracker, Wikipedia season pages).
- **Lifetime T20 profiles (`js/data/career.js`):** IPL all-time run-scorers (myKhel, after IPL 2026) and top 50 wicket-takers (CricketAddictor, after IPL 2026), plus T20I careers from Wikipedia's per-country T20I cricketer lists (India, England, Australia, New Zealand, South Africa, West Indies, Sri Lanka, Afghanistan, Bangladesh, Zimbabwe, Ireland). **Complete IPL register (`js/data/iplfull.js`):** every player who has played an IPL match, 2008 to IPL 2026, with seasons, matches, runs and wickets (cricarcade.com "Every player" table), plus the all-time strike-rate, economy and bowling-average top 50s (iplhalloffame.com) and the leading run-scorers' career strike rates (ESPNcricinfo records). For older auctions, careers are rolled back to that date (later seasons subtracted where the season row is known, otherwise removed in proportion; T20I careers prorated).

## How the AI franchises bid

- `tools/fit-model.mjs` fits a price model and a sold/unsold model on every real lot from 2020–2026 (previous-season form, base price, overseas, capped, mega vs mini). The fitted numbers live in `js/model.js`.
- Every player gets a profile rating from recent IPL form, lifetime T20 record and the most a franchise has paid for him before. Each franchise values a player from the model and that profile, anchored to the real price where one exists, then adjusts for squad needs (role targets, overseas slots, quality upgrades over retained players), budget pacing, franchise personality and a little noise.
- **War-room homework (before the first lot):** each AI franchise audits its squad by role and quality, ranks its needs as must-have, should-have or nice-to-have, works out usable money (purse minus the cost of base-price fillers and a buffer), splits it across those needs, and names Plan A/B/C targets per need with a walk-away price for each. The richest team won't put most of its money on one early name; the poorest ignores stars it can't afford.
- **Live decisions:** it bids to the walk-away price for planned targets. If Plan A has gone, his budget moves down to Plan B, and the last good option in a role gets a 15% stretch. Players off the list only get a value price, a covered need only gets a fair-price upgrade, low-rated all-rounders and low-rated overseas players are marked down (Impact Player rule, precious overseas XI slots), and young Indians get a small premium.
- **Tactics:** it counts how many teams need a role and can afford it. With 3+ rivals, a Plan A team may stay quiet and make a late entry; with 4+, it may open with a statement jump bid; a cash-rich team occasionally pushes the price on a rival's obvious target (never beyond a price it could live with); and star-hungry owners stretch a little in big wars. Every AI bid shows its reason in the bid list, and each AI team's needs and budgets appear in the squad drawer.
- **Look-ahead:** before every bid, each AI team scans the rest of the auction list for the same role. If a clearly better, affordable player comes later it holds back ("Waiting"); if this is the best or last good one left, it pushes harder.
- **Owner temperament:** CSK, GT and MI are disciplined and stop at their walk-away price; RR is measured; DC and SRH sit in the middle; RCB, KKR, LSG and PBKS are emotional and chase stars in a bidding war. These are game settings, not claims about real owners.
- From 2026, an overseas buy above ₹18 Cr shows the fee cap: the player earns ₹18 Cr, the rest goes to the BCCI, and the full bid still comes out of the purse.
- Bidding is duel-style. AI teams pause near their ceiling, and only rattle through quickly when no human is still in the fight.
- In 2025, RTM works like the real rule: the previous team may match, the winning bidder gets one final raise, then the RTM team matches or lets go.

## The verdict

Squads are ranked only on player performance: that season's numbers blended with each player's lifetime IPL and T20I record: runs weighted by strike rate, wickets and economy, with superlinear points so match-winners count most. Each team's best XI (max four overseas, a keeper, five bowling options) plus an impact player, bench depth and balance make the score. Real league standings are never used.

## Adding another season

Add a file in `js/data/` using the same compact format as `a2024.js` (retained lines, `Name|Country|Role|base|price|TEAM` sold lines, unsold lines, purse string), register it in `js/data/index.js`, and add leaderboard rows for the season in `js/data/stats.js`.

## Pausing

In the lobby the host picks who can pause: **Host only**, **Everyone** or **No pausing**. A pause freezes the clock, the AI paddles and the next lot for everyone; resuming gives at least five seconds back on the clock.

## Squad Wars (card battle)

After the verdict, anyone in the room can start **Squad Wars**. The host chooses the format (3, 8 or 11 rounds) and which teams are in (2 to 10); players take a seat for their team, and empty seats are played by AI. Each player builds a lineup of batting, all-rounder and bowling cards from their auction squad. Every round, all players lay a card face down, the round's chooser picks the stat after seeing their own card, then every card flips and the best number wins (lower is better for economy, bowling average and ICC rank; a missing number always loses).

No card stat is ever blank. Matches, runs and wickets are complete lifetime IPL + T20I totals up to the auction's season, so a player who has not yet played either has a real 0. Strike rate, batting average, economy and bowling average come from published career figures (IPL all-time lists, season leaderboards, T20I records; T20I economy is worked out from balls bowled, wickets and average). Where no published figure exists, the card shows a scouting estimate marked ≈, built the same way for everyone from the player's own matches, runs and wickets, his role and his profile rating (`EST` in `js/war.js`). ICC ranks (`js/data/icc.js`) are the ICC men's T20I top-10 lists for batting, bowling and all-rounders published on 1 July 2026; anyone outside them shows NR (not ranked), which loses to any rank. The room host runs the war (`js/war.js`), just like the auction.

## Squad Wars card tables (no auction needed)

The small glowing tile on the welcome page ("Play cards with friends"), or `?cards` at the end of the address, opens card tables. Pick a season from 2020 to 2027 and every franchise plays with its real squad from that season: players kept before the auction plus players bought there (`realTeams` in `js/room.js`). Create a table and share the code, or play on one device against AI teams. Each player takes one team; the host can add AI teams. The rules are shown in the table lobby and the first time anyone opens a table. During a battle a banner always says whose turn it is, with a spinner while you wait for others and between rounds.

## Logo and contact

The emblem lives in `assets/logo.svg` (also drawn inline by `logoSVG()` in `js/app.js`), with `favicon-32.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` and `site.webmanifest`. Feedback goes to nallamotudheeraj@gmail.com (`CONTACT` in `js/app.js`), shown on the home page and the card tables.
