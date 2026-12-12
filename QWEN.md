# QWEN.md — SLOP FACTORY

Read and follow [AGENTS.md](AGENTS.md) and [GAME-GUIDE.md](GAME-GUIDE.md)
before touching this repo. Critical points:

- No build step, no dependencies, no ES modules; every game is a
  self-contained `games/<id>.html/.css/.js` trio that works from `file://`.
- Adding a game: `node tools/new-game.js <id> …`, then the manual steps it
  prints (README tables, noscript, counts), then `node tools/check.js`
  must pass before committing.
- Format with `npx --yes prettier@3.10.2 --write <files>`.
