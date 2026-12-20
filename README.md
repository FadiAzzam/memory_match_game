# Pairadise – a calm matching game

> **Name status.** "Pairadise" was chosen after web searches found no existing game with that name.
> A formal trademark search (DPMA / EUIPO via TMview) and a domain check are still to do before launch.
> Never use "Memory" in the name or marketing: it is a registered Ravensburger trademark for games.
> The name is set in `src/config.ts`, `index.html` and `public/manifest.webmanifest`.

A relaxing pairs-matching game for the web: turn over two cards, find matching pairs, collect stars.
It is built web-first so the same build can run on its own website, inside web-game portals and,
later, wrapped as an Android app.

## What's in the game

| Mode | How it works |
|---|---|
| **Levels** | 48 levels in 8 themed chapters (2 → 15 pairs). No timer. 1–3 stars based on moves. Each level unlocks the next. |
| **Daily Challenge** | One 10-pair board per day, identical for every player. Shareable text result, streaks, and resume if you leave. |
| **Timed Challenge** | Growing boards against the clock. Matches in a row multiply points (up to ×5), and leftover time becomes bonus points. |

- **Hints** (Levels only): a hidden pair is shown for a moment, costing +2 moves. The first hint per
  board is free. After that, players wait for the next free hint or, on platforms with ads, watch an
  optional ad.
- **New players** start directly in level 1-1; returning players see the menu.

- **Stars** are calibrated by simulation. A careful player (one who forgets ~10% of seen cards) lands
  near the 3-star line: 3★ at ≤ 1.8 moves per pair, 2★ at ≤ 2.6 moves per pair.
- **Fits every screen**: the largest board (30 cards) fits a 320 × 568 phone without scrolling.
- **Accessible**: real buttons, screen-reader labels and announcements, arrow-key navigation, and
  reduced-motion support.
- **Light, dark or automatic** theme. Sounds are synthesised in the browser (no audio files),
  with vibration on supporting phones.
- **Private by design**: progress is stored only in the player's browser (`localStorage`). No accounts,
  no server, no tracking, no cookies.

## Getting started

Requires Node.js 22+.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script | Purpose |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run build` | Type-check and build to `dist/` (relative paths, so it works in any folder or iframe) |
| `npm run preview` | Serve the production build locally |
| `npm test` | Unit tests (Vitest) for rules, content, scoring, save data and ad pacing |
| `npm run e2e` | Browser tests (Playwright) on desktop and phone. Run `npx playwright install chromium` once first. |
| `npm run check` | Type-check, lint, unit tests and build in one go |
| `npm run build:crazygames` | CrazyGames build to `dist-crazygames/`: SDK, ads, cloud saves (Full Launch) |
| `npm run build:crazygames:basic` | Same, without rewarded-ad offers, for Basic Launch (ads are off there) |
| `npm run preview:crazygames` | Serve the CrazyGames build. On localhost the SDK runs in its test mode. |
| `npm run store-assets` | Render the store covers and record the preview videos (needs `npm run build` and ffmpeg) |
| `npm run deploy` | Build and publish `dist/` to the `gh-pages` branch (GitHub Pages) |

CI (`.github/workflows/ci.yml`) runs all of the above on every push.

## Project structure

```
src/
  game/        Pure game logic, no React: rules engine, decks, levels, scoring,
               daily seed, timed challenge, grid layout (all unit-tested)
  state/       Versioned save data in localStorage (validated on load)
  platform/    The only bridge to ads and portals: Platform interface + ad pacing rules
  audio/       Synthesised sound effects and vibration
  hooks/       React glue: game reducer, stopwatch (pauses in background tabs), sizing
  components/  Board, cards, dialogs, shared UI
  screens/     Home, level select, level, daily, timed challenge, settings
e2e/           Playwright tests, including regressions for the 2023 prototype's bugs
```

### Rules engine

`src/game/engine.ts` is a pure reducer. At most two unmatched cards are ever face up. A level is
won only when **every** card is matched. Flipping a new card immediately hides a pending mismatch,
so fast players are never blocked. The tests cover the 2023 prototype's bugs (the spam-click win,
more than two cards face up, and stale timers).

### Platforms, ads and portals

Game code never talks to an ad network or portal directly. It uses `platform` from
`src/platform/platform.ts`; the adapter is chosen at build time, so the web build contains no portal code.

| Adapter | Build | What it does |
|---|---|---|
| `web.ts` | `npm run build` | No ads; progress in `localStorage` |
| `crazygames.ts` | `npm run build:crazygames[:basic]` | CrazyGames HTML5 SDK v3 (loaded by a `<script>` in `<head>`): loading and gameplay events, midgame and rewarded ads, audio muted during ads and when the portal mutes the game, cloud saves through the Data module (with migration from `localStorage`), happytime, and completion percentage |

Ad rules live in one place:
- `naturalBreak()` runs between levels or rounds and may show a full-screen ad if `adPacing.ts` allows
  it: not in the first 3 minutes, at most every 3 minutes, and after 3 finished boards. It is never shown
  in the same break as a rewarded offer.
- `showRewardedAd()` handles optional rewards (a hint, or "+15 seconds" in the Timed Challenge). The
  reward is granted only when the ad finishes. After an `adsDisabled` error, offers are hidden for the
  rest of the session.
- While any ad is requested or playing, a modal overlay blocks all input.

Store assets and the submission texts are in `marketing/` (see `marketing/crazygames-listing.md`).

## Content notes

- Card faces are standard Unicode emoji drawn by the player's system font: no image files and no
  third-party artwork licence. Only Emoji 11 or older is used, for compatibility with older phones.
- `DAILY_EPOCH` in `src/game/daily.ts` decides which date is Daily #1. Set it to the launch date
  before going public.
- Level ids (e.g. `fruits-3`) are stored in players' save data. Don't rename existing ones.

## Not done yet (needs product decisions)

- Trademark and domain check for "Pairadise"
- Create the CrazyGames developer account and submit the Basic Launch build (see `marketing/crazygames-listing.md`)
- For an own site with ads: an ad adapter (e.g. AdSense H5 Games Ads) plus a certified consent banner
- Hosting and domain, and legal pages (Impressum, privacy policy) for an own site with ads
- Privacy-friendly analytics to measure retention and play time
