# AGENTS.md — SLOP FACTORY

A no-build browser arcade: a hub page (`index.html`) of small self-contained
HTML/CSS/JS games in `games/`. Everything must keep working from `file://`,
offline, with zero dependencies and no bundler.

**Read [GAME-GUIDE.md](GAME-GUIDE.md) before writing any code.** It is the
full brief: differentiation rule, hard constraints, preview contract, steps,
checklist. This file is the short form.

## Hard rules

- One game = `games/<id>.html` + `<id>.css` + `<id>.js`, lowercase slug,
  self-contained (no imports from the hub or other games, no assets unless
  asked).
- Classic scripts only — no ES modules, no npm deps, no build step.
  `"use strict";` at the top of every JS file.
- Canvas 2D + `requestAnimationFrame` with delta time. Procedural WebAudio
  only — never reference or embed audio files.
- `localStorage` best + mute, prefixed per game, in try/catch. Difficulty
  tiers are NOT a requirement — add them only when asked. Hub keys:
  `P` pause · `R` restart · `M` mute.
- Touch-friendly and ergonomic: every action tap-reachable, continuous
  hold-to-sweep input (never OS key-repeat), short drags.
- Effects match their theme and vary; key events get loud, punchy feedback.
- A new game must be visually AND mechanically distinct from every existing
  can (GAME-GUIDE §1 table — keep it current when you add one).
- Format before committing: `npx --yes prettier@3.10.2 --write <files>`.

## Adding a game

1. `node tools/new-game.js <id> --title "NAME" --acc "#hex" --line "pitch"`
   — scaffolds the trio + preview from `templates/`, patches `index.html`
   and `hub/hub-catalog.js`, prints the manual follow-ups.
2. Replace the STUB gameplay; give it its own palette/renderer language.
3. Manual: README tables (play, controls, files, storage), `index.html`
   `<noscript>` list + hardcoded counts, FAQ "Registered ids" in
   `hub/hub-catalog.js`.
4. `node tools/check.js` — must exit 0 with no warnings.
5. Prettier, commit, push.

`tools/` and `templates/` are dev-only; the site never loads them.
