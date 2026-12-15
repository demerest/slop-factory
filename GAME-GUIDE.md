# GAME GUIDE — making a new can (AI brief)

> A step-by-step brief for an AI agent: design one new game, build it as a
> self-contained trio (`<id>.html` / `.css` / `.js`), give it a live tile
> preview, and wire it into the shelf. Read this before writing any code.

The shelf today: every can listed in README.md's play table, plus one hub
page (`index.html`) that loads its scripts as an ordered stack of small
`hub/hub-*.js` files. No build step, no dependencies, no bundler, no
tracking. Everything must keep working from `file://`.

---

## 1. The differentiation rule (read this first)

**A new game must be visually AND mechanically different from every
existing can, unless the user explicitly states otherwise.**

"Visually different" and "mechanically different" are both required — a
reskinned stacker is not a new game, and a new palette on the same core verb
is not a new game. Before starting, write down in one sentence what the new
can does that none of the existing cans do, and what it looks like that none
of them look like. If you cannot answer both, pick a different direction.

### What already exists — do not repeat

| Can              | Core verb (mechanic)                                                                                                                                                  | Input                                                                       | Visual identity                                                                                                           |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **SKYWARD**      | One-tap tower stacking, perfect chains                                                                                                                                | 1 button (`Space`/click)                                                    | Neon isometric slabs, aurora sky, synth gradients                                                                         |
| **INKFALL**      | Bullet-hell dodging, graze-to-bomb, wave upgrades                                                                                                                     | Mouse + `Space`                                                             | Risograph print shop: paper grain, ink blobs, halftone                                                                    |
| **UNDERCROFT**   | Torch-lit procedural labyrinth roguelite                                                                                                                              | `WASD`/arrows/tap                                                           | Medieval dark: torch falloff, fog, candlelight, stone                                                                     |
| **VIA DOLOROSA** | Precision platformer, instant respawn, death memory                                                                                                                   | `A` `D` + `Space` jump, `Shift` dash                                        | Iron chambers, blood murals, red/lime on dark stone                                                                       |
| **CHEZ WOBBLE**  | Balance-physics service sim, tray stacking under wobble                                                                                                               | 2 keys (`A` `D`) + hold to steady                                           | Cartoon restaurant, teal/coral, slapstick physics                                                                         |
| **TRACEWORK**    | Seeded tile-laying puzzle, edge matching                                                                                                                              | Mouse: pick/place, `R` rotate                                               | Fabricated copper PCB tray, gold/cyan traces, pick-and-place head                                                         |
| **REEL SLOP**    | One-button tension fishing: charge-cast, hook-set, reel                                                                                                               | Hold to charge · release to cast · tap on bite                              | Underwater vat: depth bands, line tension, murky teal                                                                     |
| **HEXWRIGHT**    | Draw-to-banish: trace sigil seals in one stroke                                                                                                                       | Drag to trace a sigil · tap to mark visitors                                | Occult candlelit dark: sigils, true names, candle glow                                                                    |
| **COLD FRONT**   | Isometric knockback brawl, ring-outs on cracking ice                                                                                                                  | `WASD`/arrows skate · click/tap = dash-shove                                | Frozen lake, cold blue/white, cracked rim closing in                                                                      |
| **FORGEHEART**   | Four-lane rhythm striking, music generated live                                                                                                                       | `D` `F` `J` `K` / arrows · tap a lane                                       | Forge interior, molten orange/ember, billets falling on the beat                                                          |
| **AQUEDUCT**     | Dig-and-guide fluid routing: carve destructible strata, cell-CA flood finds the low path                                                                              | `drag` to carve · tap to start                                              | Warm umber strata cross-section, glossy aqua water, brass sluice chrome                                                   |
| **ATTA-BOY OS**  | Sarcastic achievement farming: harvest trivial inputs, clear timed absurd tasks, keep an approval meter alive while it decays and the OS gets snarkier                | every input counts: click · keys · mouse motion · idle · hold               | Bright retro-OS desktop: sky/hill wallpaper, Luna-blue title bars, silver dialogs, taskbar with CLAPPER meter             |
| **GLOWFIN**      | Momentum swimming: stroke against drag/inertia, ride a living current field, breath is health and timer, air pockets refill it                                        | hold/drag to swim toward pointer · tap / `Space` = fin-kick · `WASD`/arrows | Bioluminescent glow-field on petrol black: sea-green light, violet jellies, bubble bursts, whale-shark silhouettes        |
| **SLIPSTREAM**   | Top-down circuit racing: hold to drive toward a point on inertial momentum, handbrake to instant-stop, lap AI rivals on the same physics, track regenerated every run | pointer hold/drag to steer toward it · `A` button / `Space` = handbrake     | Rain-slick midnight asphalt: headlight cones, rain streaks, lightning flashes, wet ribbon circuit with checker start line |

Untouched territory includes (non-exhaustive): typing, card/deduction,
drawing, physics construction, tower defense, word games,
stealth, cooking-time, light/pen-and-paper… (rhythm, fishing, fluid-routing,
achievement-farming, momentum-swimming and rain-circuit-racing are taken —
see the table.) The point is not the list — it is that the new can must
occupy a cell of the design space the existing cans do not cover.

### Practical differentiation checklist

- **Core verb** differs (not "stacking/dodging/walking/matching" again).
- **Input scheme** differs where plausible (not another one-tap or mouse-only
  game without a reason).
- **Visual language + palette** differ: new renderer style, new color family.
  Do not reuse another can's maths, palette, or preview renderer code.
- **Run structure** differs: different pacing, scoring, failure mode, or
  progression shape than the nearest existing can.
- **Scaffold chrome is not a design:** `templates/` ships a default header,
  card overlays and one `tone()` oscillator helper so the plumbing runs out
  of the box. A shipped can must re-skin its UI language (layout, type,
  overlay style) and build its own sound character — re-tinting the template
  chrome or shipping the bare tone helper as the whole soundtrack fails the
  visual and thematic rules above.

---

## 2. Hard constraints

1. **One game = three files** inside `games/`, exact lowercase names:
   `games/<id>.html`, `games/<id>.css`, `games/<id>.js`. No per-game
   subfolders, no assets directory unless the user asks for one.
2. **Classic scripts only.** No ES modules (`file://` blocks them), no
   bundler, no npm dependencies, no build step. `"use strict";` at the top of
   every JS file.
3. **No network calls** except the font CDN. The game must run fully offline
   and from `file://`. Reference display fonts by name with robust system
   fallbacks (e.g. `--disp: "Bungee", "Arial Black", sans-serif;` — see
   `chez-wobble.css`); the type may degrade offline, the game may not break.
4. **Canvas 2D + `requestAnimationFrame`** for the play field. Vanilla JS.
5. **Sound is procedural WebAudio only** — oscillators/noise generated at
   runtime. Never reference or embed audio files. Copy the pattern from
   `tracework.js` (lazy `AudioContext`, master gain, mute flag). The
   single-oscillator `tone()` helper is a floor, not a style: each can gets
   its own sound character (noise beds, filtered bursts, layered stingers)
   per the thematic-effects rule.
6. **Persistence** via `localStorage`, keys prefixed per game
   (`<prefix>.best`, `<prefix>.muted`), wrapped in try/catch like the hub's
   `store`/`load` in `hub-core.js`. Personal best + a mute preference.
   **Difficulty levels are not a requirement** — one global best is fine;
   add tiers (and a `<prefix>.diff` key) only when the user explicitly asks
   for them. The scaffold ships a three-difficulty row: strip it from the
   menu/JS when a game doesn't use tiers.
7. **Standard hub-facing keys:** `P` pause · `R` restart · `M` mute (plus
   whatever game-specific keys you add, and document them — the README keeps
   a controls table).
8. **Touch-friendly:** the hub is opened on phones; every action must be
   reachable by tap/click, and drags should be short and continuous.

### Design bar (user expectations — non-negotiable)

- **Input ergonomics:** continuous hold-to-aim/sweep keys, not single
  presses for continuous actions; short drags; no key clusters that require
  two hands on a phone.
- **Thematic, varied effects:** every named effect must read as _its_ theme
  (ink splatters for inkfall, sparks for metal…) and vary between events.
  No generic particle confetti.
- **Impactful game feel:** key events (land, die, clear, perfect) need loud,
  punchy feedback — screen shake, flash, audio stinger, hit-stop. Subtle
  micro-feedback is rejected; when in doubt, overshoot.

### Process rules

- Format before committing: `npx --yes prettier@3.10.2 --write <files>`
  (plain `npx prettier` hangs on the install prompt — always pass `--yes`).
- Verify, don't assume: run `node tools/check.js` — it syntax-checks every
  JS file, audits the catalogue/wiring (ids, keys, hrefs, preview ids,
  script-tag order, noscript coverage) and smoke-loads `index.html` plus
  every game page in headless Chrome, failing on uncaught errors. It exits
  non-zero; make it pass before committing.
- `tools/` and `templates/` are dev-only scaffolding — the shipped site still
  has no build step, no dependencies and no bundler. Never reference them
  from `index.html` or a game page.

---

## 3. Steps

### Step 1 — Design decision (write it down first)

One paragraph covering: genre + core verb, input scheme, run structure
(length, difficulty, scoring, failure), art direction + palette, and the
one-sentence pitch that will become the catalogue `line`. Check it against
§1 — mechanically and visually distinct from every existing can.

### Step 2 — Build the game trio

Fast path: `node tools/new-game.js <id> --title "NAME" --acc "#hex"
--line "pitch"` generates the trio plus the live preview from
`templates/`, patches the `<script>` tag into `index.html` and appends the
`GAMES.push(...)` catalogue entry (picking an unused shortcut key), and
prints the remaining manual steps. Then replace the STUB gameplay in the
generated files — the template already wires storage, procedural audio,
`P`/`R`/`M`, the state machine and the rAF loop, so you only write the game.
Hand-rolling is still fine:

The three files live in `games/` and reference each other relatively
(`games/<id>.html` → `games/<id>.css` / `games/<id>.js`), so the skeleton
below is unchanged from the root-level era. `<id>.html` skeleton (mirrors
`games/tracework.html`):

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta
      name="viewport"
      content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"
    />
    <title>GAME NAME — one-line descriptor</title>
    <link rel="stylesheet" href="<id>.css" />
  </head>
  <body>
    <!-- HUD, overlays, <canvas id="..."> -->
    <script src="<id>.js"></script>
  </body>
</html>
```

- `<id>.css`: all styles, CSS variables for the palette, responsive.
- `<id>.js`: the whole game — state machine (menu/playing/paused/dead),
  input (keyboard + pointer + touch), `requestAnimationFrame` loop with
  delta time, procedural sound, `localStorage` bests/mute, `P`/`R`/`M` keys.
- Keep the file self-contained: the game must not import anything from the
  hub or other games.

### Step 3 — Live tile preview (optional but expected)

Create `hub/hub-preview-<id>.js` (hub scripts live in `hub/`):

```js
/* ADDICTIVE AI SLOP — hub: live tile preview for <ID>.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

registerPreview("<id>", {
  init: function (s) {
    // Runs on create AND on every resize. s.state is wiped before each
    // init, so rebuild everything the preview needs here.
    s.state = { t: 0 }; // s.ctx, s.w, s.h are ready
  },
  draw: function (s, dt) {
    // One frame; only called while the tile is on screen.
    // s.t is a continuously advancing clock in seconds.
    s.ctx.fillStyle = "#10160a";
    s.ctx.fillRect(0, 0, s.w, s.h);
  },
});
```

Contract notes:

- `scene` = `{ ctx, w, h, dpr, t, state }`; the engine handles DPR scaling
  (`ctx` is pre-transformed), so draw in CSS pixels `w`×`h`.
- `init` re-runs on every resize and **wipes `s.state`** — never rely on
  state surviving a resize.
- `draw` only runs while the tile is visible (IntersectionObserver), so it is
  free to be expensive-ish, but keep it cheap: previews share one animation
  loop with every other tile.
- The preview is a _miniature of the game's own renderer style_ — same
  maths/aesthetic language, small. It is not a screenshot.

Then add its `<script>` tag in `index.html` **after the other
`hub/hub-preview-*.js` tags and before `hub/hub-shelf.js`**:

```html
<script src="hub/hub-preview-<id>.js"></script>
```

Order matters: previews must exist before the shelf renders them.

### Step 4 — Add the catalogue entry

In `hub/hub-catalog.js`, push one object onto `GAMES` (or append it to the
literal):

```js
{
  id: "snake-oil",              // unique slug; matches href and preview id
  title: "SNAKE OIL",           // display name, uppercase
  href: "games/snake-oil.html", // exact lowercase filename inside games/
  preview: "snake-oil",         // registered preview id, or "none"
  key: "z",                     // hub shortcut — any unused key (digits 0–9 taken)
  acc: "#a3b061",               // muted tile accent (hover border + PLAY link)
  line: "One sentence that sells the whole thing.",
}
```

Everything else is automatic: the tile, footer links, product counter
(`NN PRODUCTS IN STOCK`), keyboard shortcut (`hub-ui.js` matches
`ev.key === GAMES[i].key`) and the random dispenser all read from this array.

**Not automatic — static text you must update by hand:**

- `index.html`: the `<noscript>` link list, and the hardcoded counts in the
  hero copy / meta description ("Ten playable cans…", "10 PLAYABLE").
- `hub/hub-catalog.js`: the `FAQ` entry "How do I add a game" ends with a
  "Registered ids" list — add the new id.
- `README.md`: all four tables (Step 5).

`node tools/check.js` warns about a missing `<noscript>` link and verifies
the rest.

### Step 5 — Update the README

Four places, keep the tables honest:

1. **Play table** — add a row: `| **NAME** | \`name.html\` | one-liner |`.
2. **Controls table** — add a column with move/act, special, pause/restart/mute.
3. **Files section** — add the three game files under `games/` (and
   `hub/hub-preview-<id>.js` among the hub scripts if you added one).
4. **Storage table** — add the new `localStorage` keys and what they hold.

### Step 6 — Verify

- `node tools/check.js` — covers `node --check` on every JS file, the
  catalogue/wiring audit, and the headless-Chrome smoke load of `index.html`
  (tile count must equal the catalogue length) plus every `games/*.html`
  (no uncaught errors). Fix warnings too (noscript coverage).
- Play-test `games/<id>.html` by hand: menu → play → die/restart → pause →
  mute → reload (best persisted). Headless Chrome proves it loads, not that
  it is fun.

### Step 7 — Format, commit, push

`npx --yes prettier@3.10.2 --write` the new/changed files, then commit with
a message in the repo's style (e.g. "Add SNAKE OIL: game trio, hub preview,
catalogue entry; README updated") and push.

---

## 4. Checklist

- [ ] Mechanically distinct from every existing can (different core verb)
- [ ] Visually distinct from every existing can (different palette + renderer style)
- [ ] Unless the user explicitly waived §1
- [ ] `games/<id>.html` / `.css` / `.js`, lowercase, no deps
- [ ] Works from `file://` and offline; no ES modules
- [ ] Procedural WebAudio only; `M` mutes; mute persisted
- [ ] `P` / `R` / `M` work; personal best + mute persisted (difficulty tiers only if asked)
- [ ] Input is ergonomic (hold-to-sweep, short drags, touch-reachable)
- [ ] Effects are thematic and varied; key events feel impactful
- [ ] `hub/hub-preview-<id>.js` registered + `<script>` tag before `hub/hub-shelf.js`
- [ ] `GAMES` entry in `hub/hub-catalog.js` with an unused shortcut `key`
- [ ] README: play table, controls table, files, storage table updated
- [ ] `index.html`: noscript link list + hardcoded counts/copy updated
- [ ] `hub-catalog.js` FAQ "Registered ids" list updated
- [ ] `node tools/check.js` passes (exit 0, no warnings)
- [ ] Prettier-formatted; committed and pushed
