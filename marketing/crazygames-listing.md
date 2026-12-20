# CrazyGames submission – Pairadise

Everything needed for the submission form in the CrazyGames Developer Portal.
Upload files are produced by `npm run build:crazygames:basic` (game) and
`npm run store-assets` (covers and videos).

## Game files

| Phase | Build command | Upload |
|---|---|---|
| Basic Launch (ads are off) | `npm run build:crazygames:basic` | Zip the **contents** of `dist-crazygames/` (with `index.html` at the top level) |
| Full Launch (after the invitation) | `npm run build:crazygames` | Same, as an update. This build also offers optional rewarded ads for hints and "+15 seconds". |

## Form fields

**Title:** Pairadise

**Short description**
> A calm matching game: turn over two cards, find the pairs and collect stars across 48 themed levels, a new Daily Challenge every day and a relaxed race against the clock.

**Description**
> Pairadise is a relaxing pairs game for quiet moments. Turn over two cards at a time, remember where everything is and match all the pairs.
>
> **Levels:** 48 hand-tuned levels in 8 themed chapters, from fruit and friendly animals to the deep blue sea and music. Boards grow from 4 to 30 cards. No timer: take your time and earn up to 3 stars for remembering well.
>
> **Daily Challenge:** one new board every day, the same for every player. Compare your moves with friends and build a streak.
>
> **Timed Challenge:** prefer a little pressure? Clear growing boards against the clock, chain matches for a combo bonus and turn leftover seconds into points.
>
> Stuck? A hint briefly shows one pair, for a small move penalty. Your progress is saved automatically. Light and dark mode included.

**Controls**
> Mouse: click a card to turn it over.
> Touch: tap a card.
> Keyboard: move between cards with the arrow keys, and turn a card over with Enter or Space.

**Category:** Puzzle
**Suggested tags** (pick from the portal's own list): Puzzle, Casual, Relaxing, Brain, Cards, Matching, 1 Player, Mouse, Mobile. If the portal offers its genre tag "Memory", selecting it is a category choice, not our branding; never use the word in the title or description (Ravensburger trademark).

## Technical settings

| Setting | Value |
|---|---|
| Engine / type | HTML5 |
| Mobile support | Yes (phones and tablets) |
| Orientation | Both: the layout adapts to portrait and landscape |
| Languages | English |
| Progress save | **On** (the game uses the Data module) |
| In-game purchases | None |
| Multiplayer | None |
| Initial download | ~0.1 MB compressed (far below the 20 MB mobile homepage limit) |
| Data collected beyond the SDK | None (no own analytics, no accounts, no external requests) |

## Covers and videos

| Asset | File |
|---|---|
| Landscape cover 1920×1080 | `marketing/covers/landscape-1920x1080.png` |
| Portrait cover 800×1200 | `marketing/covers/portrait-800x1200.png` |
| Square cover 800×800 | `marketing/covers/square-800x800.png` |
| Landscape video 1920×1080, ~17 s, silent | `marketing/out/preview-landscape-1920x1080.mp4` |
| Portrait video 1080×1620, ~17 s, silent | `marketing/out/preview-portrait-1080x1620.mp4` |

The covers only contain the game title (no "Play now", icons, logos or borders),
and each video opens on the static cover, as CrazyGames requires. Card faces are
emoji from Noto Color Emoji (SIL Open Font License); the title font is Fredoka
(SIL Open Font License).

## Before you press submit

- [ ] A free trademark search for "Pairadise" on [TMview](https://www.tmdn.org/tmview/) shows no conflict in classes 9, 28 and 41
- [ ] Payout and tax details are ready for Full Launch (not needed for Basic Launch)
- [ ] You have played the uploaded build once in the portal's preview
