# The Lantern Keeper's Room

[![make.fun competition](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![make.fun rank](https://make.fun/badge/best-escape-room-game-20261221-1600/m1651/makefun-best-escape-room-game/rank.svg)](https://make.fun/leaderboard)
[![make.fun reward](https://make.fun/badge/best-escape-room-game-20261221-1600/m1651/makefun-best-escape-room-game/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

An original point-and-click escape room in a single frame. The relief keeper
is late, the rain is up, and someone has locked you in the lighthouse
keeper's room with the lamp, the logbooks, and four locks that each remember
something.

Everything you need is already in the room, hiding in plain sight: one room,
a rug, a desk drawer, a stopped clock, a sea chest with three dials, a
crooked painting, a bookshelf, and a door guarded by a four-digit keypad
**and** an iron lock. The inventory bar along the bottom holds what you have
found.

## How to play

Serve the game folder and open it in a desktop browser:

```sh
node serve.ts        # then open http://localhost:8080
```

- **Click** anything that looks like it keeps a secret. Hovering names it.
- Click an **inventory** item to look at it (the note can be re-read).
- **H** asks for a hint — hints escalate one step at a time, and the hint
  button only starts to glow once the room has stalled.
- **R** restarts, **Esc** steps back from a close-up, and the keypad takes
  typed digits, Enter, and Backspace.
- A timer and move counter keep score; escaping shows your time, moves,
  and hints used.

## The puzzle chain

1. The rug's curled corner hides a **brass key**.
2. The brass key opens the **desk drawer**: a torn note and a **crank handle**.
3. The crank winds the stopped **wall clock**; its hands settle at **7:42**,
   the minute the lamp last died.
4. The **sea chest's three dials** take that time — 7, 4, 2. Inside, on folded
   oilcloth, is the **iron door key**.
5. The **painting** leans toward the truth: tilt it and chalk behind it says
   *bright spines, left to right*. The four coloured books on the shelf carry
   gilt digits — the **keypad code**.
6. Numbers first, then iron: enter the code to draw the bolt, then turn the
   iron key and walk out into the dawn.

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`.
- `game/src/main.js` — boot, render loop, mouse and keyboard.
- `game/src/room.js` — drawing the room, HUD, and inventory bar.
- `game/src/puzzles.js` — state, the clue chain, locks, and hints.
- `game/src/overlays.js` — keypad, dial, note, and chalk close-ups; title
  and escape screens.
- `game/src/audio.js` — all sound synthesized with WebAudio; no assets.
- `game/src/shots.js` — deterministic `?shot=` staging for screenshots.
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` with the vendored make.fun library.
- `serve.ts` — a tiny local static server for play-testing.

No build step, no network requests, no external assets: plain HTML, CSS, and
ES modules on a canvas. MIT licensed.
