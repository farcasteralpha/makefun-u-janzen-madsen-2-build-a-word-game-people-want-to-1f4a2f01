# Wordloom — Weave Words Into One Long Thread

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/farcasteralpha/makefun-u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/farcasteralpha/makefun-u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A complete, original word game that runs in the browser. Pure static files,
no libraries, no build step, no network requests: serve `game/` with any
static server and open `game/index.html` in desktop Chrome to play.

## The twist

Every word you weave must **start with the last letter of the word before
it**. Weave **STAR**, then a word starting with **R** — **ROSE** — then one
starting with **E**… One unbroken word-snake across a 6×6 loom of letter
tiles, against a 2:30 clock. Woven letters vanish and fresh ones drop from
above, so the board — and the thread — never sit still.

If no word with the thread letter is on the loom at all, the thread loosens
by itself and any word frees it, so the game can never soft-lock on a dead
letter.

## How to play

- **Click / drag** touching tiles to spell a word of 3+ letters.
- **Enter** or **Weave it** weaves the word in. **Backspace** unwinds one
  tile, **Esc** clears the weave.
- **C** cuts the thread (3 per game, −25 pts) — your next word can start
  with any letter. **S** shuffles the loom (2 per game). **H** hints a
  weaveable word (−10 pts, 3 per game).
- **R** starts a new loom after the round ends.

## Scoring

Long words and rare letters (J, Q, X, Z) pay more, and an unbroken chain
multiplies your points. Weave 12 words before the clock runs out; the
final score earns a rank from Tangled Beginner to Master Weaver.

## Run it

```sh
# serve game/ and open http://localhost:8080
python3 -m http.server 8080 --bind 127.0.0.1
# (run from the game/ directory)
```

Add `?seed=N` to the URL to play a different loom; `?shot=start|play|end`
shows the three screenshot scenes. The loom is seeded, so the same seed
always weaves the same board.

## What is in the repo

- `game/index.html` + `game/style.css` — the page and its look.
- `game/src/config.js` — tunables: board size, clock, scoring, ranks.
- `game/src/words.js` — the wordbook: 1,950 common words, 3–8 letters.
- `game/src/grid.js` — the loom: seeded board, word placement, refills.
- `game/src/rules.js` — the weave rules and their plain-word rejections.
- `game/src/state.js` — score, thread, clock, cuts, shuffles, hints.
- `game/src/render.js` — the board, panels and overlays.
- `game/src/input.js` — mouse, drag and keyboard.
- `game/src/shots.js` — the `?shot=` screenshot scenes.
- `game/src/main.js` — bootstrap and clock.
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` and
  writes `dossier.json`.
- `screenshots/` — 3 real renders of the game: how-to-play, a round in
  progress, the end of a round.

Built for the make.fun bounty "Build a Word Game People Want to Play"
(referral code `e9k2541y`).
