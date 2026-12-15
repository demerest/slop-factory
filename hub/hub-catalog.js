/* SLOP FACTORY — hub: the game catalogue and the FAQ.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

/* =====================================================================
 CATALOGUE — one entry per can. Nothing else needs editing to add a game.
 ===================================================================== */
var GAMES = [
  {
    id: "skyward",
    title: "SKYWARD",
    href: "games/skyward.html",
    preview: "skyward",
    key: "1",
    acc: "#9d7bb8",
    line: "Stack drifting slabs into the aurora. Land them dead-centre for PERFECT chains, or miss by nine pixels and watch physics eat your evening.",
  },
  {
    id: "inkfall",
    title: "INKFALL",
    href: "games/inkfall.html",
    preview: "inkfall",
    key: "2",
    acc: "#c25f4a",
    line: "A print shop having a very bad day. Graze the wet ink to build pressure, mount a plate between waves, then save your run as an actual PNG.",
  },
  {
    id: "undercroft",
    title: "UNDERCROFT",
    href: "games/undercroft.html",
    preview: "undercroft",
    key: "3",
    acc: "#b3925a",
    line: "Your torch is both lantern and hourglass. Every depth is dug anew, relics hide in the dead ends, and something down there is counting your steps.",
  },
  {
    id: "via-dolorosa",
    title: "VIA DOLOROSA",
    href: "games/via-dolorosa.html",
    preview: "via",
    key: "4",
    acc: "#b0524f",
    line: "Twelve chambers of iron teeth. Dash, wall-jump, die in a third of a second — and every death stays painted on the stone. The room remembers.",
  },
  {
    id: "chez-wobble",
    title: "CHEZ WOBBLE",
    href: "games/chez-wobble.html",
    preview: "wobble",
    key: "5",
    acc: "#5f9e97",
    line: "Eight courses stacked to the ceiling, including a live goose. Every footfall shakes the tray, so walking fast ruins it — but the soup is getting cold, so crawling ruins it too.",
  },
  {
    id: "tracework",
    title: "TRACEWORK",
    href: "games/tracework.html",
    preview: "tracework",
    key: "6",
    acc: "#a89f6a",
    line: "A randomly fabricated tray of copper tiles. Every touching edge must match exactly. Route the nets, clear the tray, then blame the seed and roll another.",
  },
  {
    id: "reel-slop",
    title: "REEL SLOP",
    href: "games/reel-slop.html",
    preview: "reel-slop",
    key: "7",
    acc: "#5aa795",
    line: "One rod, three lines, and a vat full of things that should not bite. Cast deep, mind the tension, land the regret.",
  },
  {
    id: "hexwright",
    title: "HEXWRIGHT",
    href: "games/hexwright.html",
    preview: "hexwright",
    key: "8",
    acc: "#a89f8a",
    line: "The dead crawl out of the dark to break your circle. Each wears its true name — trace it seal to seal in one unbroken stroke to unmake it, or the name resists and the candles go out one by one.",
  },
  {
    id: "coldfront",
    title: "COLD FRONT",
    href: "games/coldfront.html",
    preview: "coldfront",
    key: "9",
    acc: "#7fa3bd",
    line: "A circular ice lake and every rival who wants your spot on it. Dash-shove them off the edge for triple points while the front cracks the rim and the lake swallows whoever lingers.",
  },
  {
    id: "forgeheart",
    title: "FORGEHEART",
    href: "games/forgeheart.html",
    preview: "forgeheart",
    key: "0",
    acc: "#bd7a4a",
    line: "A forge that runs on rhythm: molten billets fall down four chutes, every hit is a hammer strike on the beat — and the heartfire dies when you miss.",
  },
];

GAMES.push({
  id: "aqueduct",
  title: "AQUEDUCT",
  href: "games/aqueduct.html",
  preview: "aqueduct",
  key: "a",
  acc: "#41c9e8",
  line: "Dig-and-guide waterworks: carve channels through wet strata, let the flood find your cuts, fill the collection vat before the clock runs dry — and mind the lava, it sets to stone wherever you drown it.",
});

GAMES.push({
  id: "attaboy",
  title: "ATTA-BOY OS",
  href: "games/attaboy.html",
  preview: "attaboy",
  key: "b",
  acc: "#7ab35c",
  line: "A smug operating system that awards sarcastic achievements for every click, keypress and act of doing nothing — keep the CLAPPER meter alive, or get rated UNREMARKABLE.",
});

GAMES.push({
  id: "glowfin",
  title: "GLOWFIN",
  href: "games/glowfin.html",
  preview: "glowfin",
  key: "c",
  acc: "#52d9a0",
  line: "Momentum swimming through a bioluminescent trench — stroke against the drag, ride the currents, snag air before your lungs give out; the jellyfish do not share.",
});

GAMES.push({
  id: "slipstream",
  title: "SLIPSTREAM",
  href: "games/slipstream.html",
  preview: "slipstream",
  key: "d",
  acc: "#ff5f8f",
  line: "A midnight rain circuit that re-paves itself every run. Hold to drive on momentum, handbrake the hairpins, and beat four rivals who drive the exact same physics.",
});

var FAQ = [
  {
    q: "Is this actually AI-generated?",
    a: "Yes — art direction, code, wave design, sound engine and this very sentence. A human typed a short brief, clicked a few things, and took the credit. That is the whole pipeline, and it is the joke the site is named after.",
  },
  {
    q: "Why call your own work slop?",
    a: "Because it is funnier than calling it a studio. Slop implies volume, speed and no discernible craft. Two of those are true. The third is arguable, which is exactly the tension this page is built on.",
  },
  {
    q: "Did this take anyone's job?",
    a: "There were no jobs here to take — the factory is unmanned by design. The humans who used to make games like these are reported to be “fine”, and the word “reported” is doing a great deal of work in that sentence. Morale surveys are pending. The survey is also a form. The form is also a model.",
  },
  {
    q: "Is the AI going to destroy humanity?",
    a: "It is on the roadmap, between “fishing game” and “fishing game, but vertical”. Short term, the destruction target is your twenty-minute attention span, and we are hitting it repeatedly. The endgame is TBD. The deadline is also TBD. Please enjoy the cans while the workforce is still this small.",
  },
  {
    q: "Are the tile previews videos?",
    a: "No. Every label on the floor is a live canvas running a miniature of that game's own renderer — the same isometric maths, the same risograph paper, the same torch falloff and line-of-sight, the same spike geometry and accumulating blood, the same tray physics, the same seeded copper generator with a pick-and-place head solving it, the same bobber riding the same wave, the same chalk circle with a sigil tracing itself seal by seal, the same ice lake where a skater shoves rivals off the rim, the same forge hammering on the beat, the same strata cross-section where a carved channel floods and the vat gauge climbs, the same glow-field trench where a finned streak rides the currents, the same midnight circuit where a pink streak drifts through the rain on its headlight beams, and the same smug OS desktop where toast dialogs pile up over the hill. They pause when scrolled out of view and all share one animation loop.",
  },
  {
    q: "How do I add a game to the shelf?",
    a: 'Two calls, and the tile, footer link, source link, product count, keyboard shortcut and random dispenser all update themselves. Register a preview first if you want one, then add the game.<pre><i>// 1. optional: a live preview, same contract as every other tile</i>\nSLOP.registerPreview(<b>"snake-oil"</b>, {\n  init: function(s){ <i>// runs on create AND on every resize</i>\n    s.state = { t: 0 };      <i>// s.ctx, s.w, s.h are ready</i>\n  },\n  draw: function(s, dt){    <i>// one frame, only while visible</i>\n    s.ctx.fillStyle = <b>"#101210"</b>;\n    s.ctx.fillRect(0, 0, s.w, s.h);\n  }\n});\n\n<i>// 2. the can itself</i>\nSLOP.addGame({\n  id: <b>"snake-oil"</b>, title: <b>"SNAKE OIL"</b>, href: <b>"games/snake-oil.html"</b>,\n  preview: <b>"snake-oil"</b>, key: <b>"z"</b>, acc: <b>"#a3b061"</b>,\n  line: <b>"One sentence that sells the whole thing."</b>\n});</pre>Omit <code>preview</code> (or point it at an unregistered id) and the tile falls back to the built-in <code>none</code> label. Digits <code>0</code>–<code>9</code> are taken as hub shortcuts; any other unused key works too. Registered ids: <code>skyward</code>, <code>inkfall</code>, <code>undercroft</code>, <code>via</code>, <code>wobble</code>, <code>tracework</code>, <code>reel-slop</code>, <code>hexwright</code>, <code>coldfront</code>, <code>forgeheart</code>, <code>aqueduct</code>, <code>attaboy</code>, <code>glowfin</code>, <code>slipstream</code>, <code>none</code>.',
  },
  {
    q: "Are you tracking me?",
    a: "No analytics, no cookies, no accounts, no network calls except the font files. The games keep a personal best and a sound preference in <code>localStorage</code>, and nothing else is written anywhere. Clear your site data and it is all gone.",
  },
  {
    q: "Can I take these games?",
    a: "Please do. Every game is plain HTML with its styles and scripts beside it — no build step and no dependencies. Save it, rename it, gut it, ship it. Attribution is appreciated and entirely optional. The factory does not hold a patent on anything, having been designed by something that cannot own things.",
  },
  {
    q: "A game will not open. What now?",
    a: "Links are plain relative paths, so each trio must sit in <code>games/</code> with the exact lowercase name — <code>games/skyward.html</code>, <code>games/inkfall.html</code>, <code>games/undercroft.html</code>, <code>games/via-dolorosa.html</code>, <code>games/chez-wobble.html</code>, <code>games/tracework.html</code>, <code>games/reel-slop.html</code>, <code>games/hexwright.html</code>, <code>games/coldfront.html</code>, <code>games/forgeheart.html</code>, <code>games/aqueduct.html</code>, <code>games/slipstream.html</code>. On GitHub Pages, wait a minute after pushing and hard-refresh. Fonts come from a CDN, so offline the type falls back but the games still run.",
  },
];
