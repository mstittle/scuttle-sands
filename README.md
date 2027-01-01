# Scuttle Sands

An original retro pixel-art arcade game. A black and white tuxedo cat hops across busy sand roads, then rides logs, tumbleweeds and sand-skimmers over quicksand to reach five burrows. Fill all five to clear the level. The levels never end and get faster each time.

Written in TypeScript and built with [Bun](https://bun.sh) into one self-contained HTML file. No images, sound files or libraries are needed: all sprites, text and audio are made in code.

## Quick start

```sh
bun install        # installs TypeScript (only needed for type checking)
bun run dev        # dev server at http://localhost:5173, rebuilds on every refresh
bun run build      # writes dist/index.html
bun run typecheck  # strict TypeScript check
```

Open `dist/index.html` in any modern browser to play. It works offline and straight from disk.

## How to play

| Key | Action |
|---|---|
| Arrow keys / WASD | Hop one tile |
| Enter / Space | Start game |
| ← / → on the title screen or while paused | Change game speed |
| P / Esc | Pause and resume |
| M | Mute and unmute |

Click the game first so it gets your key presses. Sound starts on your first key press.

### Rules

- You start with **3 lives** and get an extra life every **10,000 points** (up to 6).
- Each crossing has a **30-second timer**. The bar flashes red for the last 5 seconds.
- **You lose a life if you:**
  - get hit by a vehicle
  - sink in the quicksand
  - get carried off-screen by a platform
  - hop into a filled burrow or the cliff between burrows
  - run out of time

### Scoring

| Event | Points |
|---|---|
| Each new row reached on a crossing | 10 |
| Filling a burrow | 50 + 10 for each second left |
| Clearing a level (all 5 burrows) | 1,000 |

The top 10 scores are saved in your browser. If you make the list, you type your initials.

### Game speed

| Setting | Traffic and platform speed |
|---|---|
| Normal | 100% |
| Relaxed | 75% |
| Slow | 50% |

The timer and your hops always run at full speed. The game remembers your setting.

### Difficulty

Each level:
- speeds up traffic and platforms by 12%, up to 2.3× the starting speed
- adds a vehicle to each road lane every 2 levels, up to 2 more
- shortens river platforms every 3 levels

## Layout of the playfield

```
 row 0      cliff with 5 burrows (the goal)
 rows 1–5   quicksand: logs, tumbleweeds, sand-skimmers
 row 6      safe strip (cacti)
 rows 7–11  road: boulders, trucks, camel caravans, sand-bikes, dune buggies
 row 12     start
```

The screen is 240×256 game pixels, a grid of 15×13 tiles of 16 pixels each. It scales up to fill the window.

## Project structure

```
build.ts        bundles src/ with Bun.build and inlines it into dist/index.html
serve.ts        dev server that rebuilds on each request
index.html      page template (the cabinet frame); the bundle replaces <!-- BUNDLE -->
src/
  main.ts       entry point: canvas sizing, game loop, keeps state across reloads
  config.ts     grid geometry, timings, scoring, colors, speed options
  types.ts      shared types (GameState, Lane, Player, …)
  game.ts       rules, screen changes, scoring, extra lives, key handling
  lanes.ts      lane definitions, difficulty curve, movement and wraparound
  player.ts     hopping, buffered input, riding platforms, hop animation
  collision.ts  vehicle hits, platform support, screen edges, burrow checks
  render.ts     background, quicksand ripples, entities, death effects, HUD
  screens.ts    title, pause, level clear, game over, initials entry
  sprites.ts    pixel-art sprites drawn in code and cached on offscreen canvases
  font.ts       3×5 bitmap font
  audio.ts      Web Audio sound effects and an original chiptune loop
  input.ts      keyboard queue
  scores.ts     high-score table (localStorage, with a fallback to memory)
  settings.ts   saved game-speed setting
  utils.ts      small helpers (seeded random, canvas, pixel rectangles)
```

### Design notes

- **Game phases.** `GameState.phase` moves through `title → playing → burrowed / dying / levelClear → gameOver → enterInitials → title`. `game.ts` owns every change between phases. Rendering only reads the state.
- **Lanes wrap around.** Each lane is a loop at least `screen width + entity width` long, so entities leave the screen fully before they come back. Positions come from `offset + shift` and are never stored per entity.
- **Game speed** scales only the time step for lanes and platforms (`worldDt`). The timer and hop animation use real time.
- **Saved data.** localStorage keys are `scuttle-sands-highscores` and `scuttle-sands-speed`. If storage isn't available, the game still runs.

## Tweaking

Most tuning lives in two places:

- `src/config.ts`: lives, timer, scoring, colors and speed presets.
- `LANE_DEFS` and `difficulty()` in `src/lanes.ts`: what's in each lane, how fast it moves, how many there are, and how levels ramp up.

Run `bun run typecheck && bun run build` after changes.
