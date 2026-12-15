# SLOP FACTORY

> Small-batch, machine-made time sinks. Hand-crafted by something with no hands.

A tiny arcade of browser games generated end to end by a language model, plus one
page to hold them. No build step, no dependencies, no bundler, no tracking, no
accounts. Every game is a plain HTML trio in `games/` that keeps its styles and
scripts beside it as `<name>.css` / `<name>.js`. The hub keeps its scripts in
`hub/`: `index.html` loads them as an ordered stack of small `hub-*.js` files —
core, catalogue, preview engine, one preview per can, shelf and UI.

**[Live shelf →](https://demerest.github.io/single-page-slop/)** _(update after enabling Pages)_

---

## Play

Open `index.html` in any browser. That's it — it works from `file://` too.

| Can              | File                      | What it is                                                                                                                                                                                                                             |
| ---------------- | ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **SKYWARD**      | `games/skyward.html`      | One-tap isometric tower stacker. Perfect chains widen the tower back, six biomes, prism rush, endless altitude.                                                                                                                        |
| **INKFALL**      | `games/inkfall.html`      | Risograph bullet-hell. 12 waves, 3 bosses, 11 upgrades, graze-to-bomb, and it exports your finished run as a PNG.                                                                                                                      |
| **UNDERCROFT**   | `games/undercroft.html`   | Medieval procedural-labyrinth roguelite. Your torch is both lantern and hourglass, every depth is dug anew, relics hide in the dead ends — and something down there counts your steps.                                                 |
| **VIA DOLOROSA** | `games/via-dolorosa.html` | Precision platformer. Twelve chambers of iron teeth, dash and wall-jumps, death in a third of a second — and every death stays painted on the stone.                                                                                   |
| **CHEZ WOBBLE**  | `games/chez-wobble.html`  | Balance-physics service sim. One tray, eight courses, a live goose. Walk fast and it wobbles; crawl and the soup gets cold.                                                                                                            |
| **TRACEWORK**    | `games/tracework.html`    | Seeded layout puzzle. A fabricated tray of copper tiles where every touching edge must match — route the nets, clear the tray, then blame the seed.                                                                                    |
| **REEL SLOP**    | `games/reel-slop.html`    | One-button tension fishing inside the vat. Charge the cast into one of three depth bands, set the hook the instant it bites, then hold-and-release through the fish's runs — and haul in one of 34 things that should not bite.        |
| **HEXWRIGHT**    | `games/hexwright.html`    | Occult draw-to-banish. The dead crawl out of the dark toward your candle circle, each wearing its true name — trace the sigil seal to seal in one unbroken stroke to unmake it, or the name resists and the candles go out one by one. |
| **COLD FRONT**   | `games/coldfront.html`    | Isometric knockback brawl on a cracking ice lake. Dash-shove rivals off the edge for triple points while each front cracks the rim and the water swallows whoever lingers.                                                             |
| **FORGEHEART**   | `games/forgeheart.html`   | Four-lane rhythm forge. The music is generated live and the falling billets are the melody — hammer every port on the beat, feed the heartfire, and miss enough and the smithing goes dark.                                            |
| **AQUEDUCT**     | `games/aqueduct.html`     | Dig-and-guide fluid puzzle. Carve channels through destructible strata and a cell-simulated flood finds the low path into the collection vat — fill each quota before the clock runs dry; lava sets to obsidian where you drown it.    |
| **ATTA-BOY OS**  | `games/attaboy.html`      | Sarcastic achievement farmer. A smug OS awards trophies for clicking, keying, moving and waiting — harvest trivial actions and clear the mandatory tasks to keep the CLAPPER meter alive, or get rated UNREMARKABLE.                   |
| **GLOWFIN**      | `games/glowfin.html`      | Momentum swimming through a bioluminescent trench. Stroke against the drag, ride the living currents, snag air pockets before your breath runs out — and the jellyfish do not share.                                                   |
| **SLIPSTREAM**   | `games/slipstream.html`   | Top-down rain-slick circuit racer. A freshly paved wet track every run, three laps against four AI rivals on identical physics — hold to drive, momentum carries you wide, handbrake to plant it into the hairpin.                     |

Every game keeps a personal best (per difficulty where the game has tiers) and
a mute preference in `localStorage`.

### Controls

|                        | ATTA-BOY OS                                               | SKYWARD                       | INKFALL                                                                  | UNDERCROFT                        | VIA DOLOROSA                | CHEZ WOBBLE           | TRACEWORK                              | REEL SLOP                                                   | HEXWRIGHT                                                                                   | COLD FRONT                                      | FORGEHEART                            | AQUEDUCT                                                         | GLOWFIN                                            | SLIPSTREAM                                                         |
| ---------------------- | --------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------ | --------------------------------- | --------------------------- | --------------------- | -------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------ |
| Move / act             | everything counts — click · tap · keys · motion · waiting | `Space` / click / tap to drop | mouse, drag, or `WASD` / arrows                                          | `WASD` / arrows / tap a lit stone | `A` `D` move · `Space` jump | `A` `D` shuffle       | `1` `2` `3` pick tile · click to place | hold to charge · release to cast · tap the instant it bites | drag the slate from the glowing seal, seal to seal in one stroke · tap a visitor to mark it | `WASD` / arrows to skate                        | `D` `F` `J` `K` / arrows · tap a lane | `drag` to carve channels · `Space` start                         | hold / drag to swim · `WASD` / arrows · tap = kick | hold anywhere to drive toward it · drag to steer · release = coast |
| Special                | complete TASK MANAGER demands before the bar empties      | —                             | auto-fire · `Space` / right-click = splatter bomb · hold `Shift` = focus | hold `Space` = raise torch        | `Shift` = dash              | hold `Space` = steady | `R` rotate · `X` salvage               | hold to reel · release to rest — let go when it RUNS        | —                                                                                           | `CLICK` / tap = dash-shove — ring-outs score ×3 | strike on the beat to feed the fire   | the flood routes itself — cut the low path, keep it off the lava | `Space` / tap = fin-kick burst — costs breath      | `A` button / `Space` = handbrake — instant stop                    |
| Board / upgrades       | —                                                         | —                             | `1` `2` `3` pick upgrade                                                 | —                                 | —                           | —                     | drag = pan · wheel = zoom              | —                                                           | —                                                                                           | —                                               | —                                     | `1` `2` `3` pick shift (menu)                                    | —                                                  | —                                                                  |
| Pause / restart / mute | `P` / `R` / `M`                                           | `P` / `R` / `M`               | `P` / `R` / `M`                                                          | `P` / `R` / `M`                   | `P` / `R` / `M`             | `P` / `R` / `M`       | `P` / `N`, `R` / `M`                   | `P` / `R` / `M`                                             | `P` / `R` / `M`                                                                             | `P` / `R` / `M`                                 | `P` / `R` / `M`                       | `P` / `R` / `M`                                                  | `P` / `R` / `M`                                    | `P` / `R` / `M`                                                    |

**Hub shortcuts:** `R` random game · digits `0`–`9` launch a can · `M` mute UI sound · `Esc` close menu

---

## Files

```
index.html            the shelf (hub page)
README.md             you are here
GAME-GUIDE.md         AI brief for making a new can

hub/
  styles.css          hub styles
  hub-core.js         hub scripts: shared helpers + interface sound
  hub-catalog.js      hub scripts: game catalogue, FAQ
  hub-preview-engine.js  hub scripts: preview registry + scene loop
  hub-preview-*.js       hub scripts: one live tile preview per can
  hub-shelf.js        hub scripts: shelf rendering + SLOP API
  hub-ui.js           hub scripts: main loop, interactions, boot

tools/                dev-only, never loaded by the site
  new-game.js         scaffolds a new can (trio + preview + wiring)
  check.js            verifier: syntax, wiring audit, headless-Chrome smoke

templates/            dev-only skeletons used by tools/new-game.js
  game.html/.css/.js  minimal working trio (plumbing pre-wired)
  preview.js          minimal live tile preview

games/
  skyward.html/.css/.js      game 01
  inkfall.html/.css/.js      game 02
  undercroft.html/.css/.js   game 03
  via-dolorosa.html/.css/.js game 04
  chez-wobble.html/.css/.js  game 05
  tracework.html/.css/.js    game 06
  reel-slop.html/.css/.js    game 07
  hexwright.html/.css/.js    game 08
  coldfront.html/.css/.js    game 09
  forgeheart.html/.css/.js   game 10
  aqueduct.html/.css/.js     game 11
  attaboy.html/.css/.js      game 12
  glowfin.html/.css/.js      game 13
  slipstream.html/.css/.js   game 14
```

---

## Adding the next batch

> Full step-by-step brief — design bar, differentiation rule, preview
> contract, verification checklist: [GAME-GUIDE.md](GAME-GUIDE.md)

Dev-only helpers (no runtime dependency, not a build step):

```
node tools/new-game.js <id> --title "NAME" --acc "#hex" --line "pitch"
node tools/check.js
```

`new-game.js` generates the trio + preview from `templates/`, patches the
`<script>` tag into `index.html` and appends the catalogue entry; `check.js`
syntax-checks everything, audits the wiring and smoke-loads every page in
headless Chrome. Run `check.js` before committing.

The hub is data-driven. Drop the new trio into `games/`, then push one
object onto the `GAMES` array near the top of `hub/hub-catalog.js`:

```js
GAMES.push({
  id: "snake-oil",
  title: "SNAKE OIL",
  href: "games/snake-oil.html",
  preview: "none", // a registered preview id, or "none" → fallback label
  key: "z", // keyboard shortcut on the hub (digits 0–9 taken)
  acc: "#a3b061", // muted tile accent (hover border + PLAY link)
  line: "One sentence that sells the whole thing.",
});
```

The tile, footer link, product counter, keyboard shortcut and random dispenser all
update from that one array. For a live tile preview, add `hub/hub-preview-<id>.js`
(`registerPreview("<id>", { init, draw })` — same contract as the other
tiles) plus its `<script>` tag in `index.html`. The `FAQ` array lives in
`hub/hub-catalog.js` too.

FAQ entries live in the `FAQ` array (`{q, a}`); answers accept inline HTML.

---

## What's stored locally

No cookies, no accounts, no analytics — just `localStorage` on your own
machine. Clear your site data and it is all gone.

| Key                                                                                  | Written by              | Contents                                                                                           |
| ------------------------------------------------------------------------------------ | ----------------------- | -------------------------------------------------------------------------------------------------- |
| `slop.muted`                                                                         | the hub (`hub-core.js`) | UI mute preference                                                                                 |
| `skyward.diff` · `skyward.best` · `skyward.muted`                                    | `skyward.js`            | difficulty · per-difficulty bests · mute                                                           |
| `inkfall.diff` · `inkfall.best` · `inkfall.muted` · `inkfall.last` · `inkfall.runno` | `inkfall.js`            | difficulty · per-difficulty bests · mute · last finished run · run counter (PNG report number)     |
| `undercroft.diff` · `undercroft.best` · `undercroft.muted`                           | `undercroft.js`         | difficulty · per-difficulty bests · mute                                                           |
| `via.diff` · `via.rec` · `via.unlocked` · `via.bestRun` · `via.muted`                | `via-dolorosa.js`       | difficulty · per-station bests (time, deaths) · unlocked stations · best run per difficulty · mute |
| `wobble.diff` · `wobble.best` · `wobble.muted`                                       | `chez-wobble.js`        | difficulty · best service · mute                                                                   |
| `trace.diff` · `trace.best` · `trace.muted`                                          | `tracework.js`          | difficulty · best boards (score + seed) · mute                                                     |
| `reelslop.diff` · `reelslop.best` · `reelslop.muted`                                 | `reel-slop.js`          | difficulty · per-difficulty bests · mute                                                           |
| `hexwright.diff` · `hexwright.best` · `hexwright.muted`                              | `hexwright.js`          | difficulty · per-difficulty bests · mute                                                           |
| `coldfront.diff` · `coldfront.best` · `coldfront.muted`                              | `coldfront.js`          | difficulty · per-difficulty bests · mute                                                           |
| `forgeheart.diff` · `forgeheart.best` · `forgeheart.muted`                           | `forgeheart.js`         | difficulty · per-difficulty bests · mute                                                           |
| `aqueduct.diff` · `aqueduct.best` · `aqueduct.muted`                                 | `aqueduct.js`           | difficulty · per-difficulty bests · mute                                                           |
| `attaboy.diff` · `attaboy.best` · `attaboy.muted`                                    | `attaboy.js`            | difficulty · per-difficulty bests · mute                                                           |
| `glowfin.diff` · `glowfin.best` · `glowfin.muted`                                    | `glowfin.js`            | difficulty · per-difficulty bests · mute                                                           |
| `slipstream.best` · `slipstream.muted`                                               | `slipstream.js`         | fastest race time · mute                                                                           |
