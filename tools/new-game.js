#!/usr/bin/env node
/* SLOP FACTORY — dev-only scaffolder (no runtime dependency, not a build step).
 * Usage: node tools/new-game.js <id> [--title "NAME"] [--acc "#hex"]
 *        [--line "pitch"] [--key z] [--no-preview]
 *
 * Creates games/<id>.html/.css/.js + hub/hub-preview-<id>.js from templates/,
 * inserts the preview <script> tag into index.html (before hub-shelf.js) and
 * appends a GAMES.push(...) entry to hub/hub-catalog.js.
 * Prints the remaining MANUAL steps (README tables, noscript, counts).
 * Read GAME-GUIDE.md before filling in the generated gameplay. */
"use strict";

var fs = require("fs");
var path = require("path");

var ROOT = path.join(__dirname, "..");

function fail(msg) {
  console.error("new-game: " + msg);
  process.exit(1);
}

/* ---------- args ---------- */
var argv = process.argv.slice(2);
var id = null;
var opts = { title: null, acc: null, line: null, key: null, noPreview: false };
for (var i = 0; i < argv.length; i++) {
  var a = argv[i];
  if (a === "--title") opts.title = argv[++i];
  else if (a === "--acc") opts.acc = argv[++i];
  else if (a === "--line") opts.line = argv[++i];
  else if (a === "--key") opts.key = argv[++i];
  else if (a === "--no-preview") opts.noPreview = true;
  else if (a[0] === "-") fail("unknown flag " + a);
  else if (!id) id = a;
  else fail("unexpected argument " + a);
}
if (!id)
  fail(
    'usage: node tools/new-game.js <id> [--title "NAME"] [--acc "#hex"] [--line "pitch"] [--key z] [--no-preview]',
  );
if (!/^[a-z][a-z0-9-]*$/.test(id))
  fail("id must be a lowercase slug (a-z, 0-9, dashes), got: " + id);

var title = opts.title || id.toUpperCase();
var acc = opts.acc || "#a3b061";
var line = opts.line || "TODO — one sentence that sells the whole thing.";
var desc = line.toLowerCase().replace(/\.$/, "").slice(0, 60);

/* ---------- collisions ---------- */
if (fs.existsSync(path.join(ROOT, "games", id + ".html")))
  fail("games/" + id + ".html already exists");
var catalogSrc = fs.readFileSync(
  path.join(ROOT, "hub", "hub-catalog.js"),
  "utf8",
);
if (new RegExp('id:\\s*"' + id + '"').test(catalogSrc))
  fail('catalogue already has id "' + id + '"');

/* ---------- key: first unused letter/digit ---------- */
var usedKeys = {};
var km = catalogSrc.match(/key:\s*"(.")"/g) || [];
for (var k = 0; k < km.length; k++) usedKeys[km[k].match(/"(.")"/)[1]] = 1;
var key = opts.key;
if (!key) {
  var pool = "abcdefghijklmnopqrstuvwxyz0123456789";
  for (var p = 0; p < pool.length; p++)
    if (!usedKeys[pool[p]]) {
      key = pool[p];
      break;
    }
}
if (!key || usedKeys[key])
  fail("key '" + key + "' is already taken on the hub");
if (opts.key && usedKeys[opts.key])
  fail("--key '" + opts.key + "' is already taken");

/* ---------- render templates ---------- */
function render(tpl, out) {
  var src = fs.readFileSync(path.join(ROOT, "templates", tpl), "utf8");
  src = src
    .split("__ID__")
    .join(id)
    .split("__TITLE__")
    .join(title)
    .split("__ACC__")
    .join(acc)
    .split("__DESC__")
    .join(desc);
  fs.writeFileSync(out, src);
  console.log("  wrote " + path.relative(ROOT, out).replace(/\\/g, "/"));
}

console.log("scaffolding " + title + " (" + id + ")");
render("game.html", path.join(ROOT, "games", id + ".html"));
render("game.css", path.join(ROOT, "games", id + ".css"));
render("game.js", path.join(ROOT, "games", id + ".js"));
if (!opts.noPreview)
  render("preview.js", path.join(ROOT, "hub", "hub-preview-" + id + ".js"));

/* ---------- patch index.html: preview script tag before hub-shelf.js ---------- */
if (!opts.noPreview) {
  var indexPath = path.join(ROOT, "index.html");
  var idx = fs.readFileSync(indexPath, "utf8");
  var marker = '<script src="hub/hub-shelf.js"></script>';
  var at = idx.indexOf(marker);
  if (at < 0) fail("hub-shelf.js script tag not found in index.html");
  var tag = '<script src="hub/hub-preview-' + id + '.js"></script>\n    ';
  idx = idx.slice(0, at) + tag + idx.slice(at);
  fs.writeFileSync(indexPath, idx);
  console.log("  patched index.html (preview tag before hub-shelf.js)");
}

/* ---------- patch hub-catalog.js: GAMES.push before var FAQ ---------- */
var faqAt = catalogSrc.indexOf("var FAQ");
if (faqAt < 0) fail("var FAQ not found in hub-catalog.js");
var entry =
  "\nGAMES.push({\n" +
  '  id: "' +
  id +
  '",\n' +
  '  title: "' +
  title +
  '",\n' +
  '  href: "games/' +
  id +
  '.html",\n' +
  '  preview: "' +
  (opts.noPreview ? "none" : id) +
  '",\n' +
  '  key: "' +
  key +
  '",\n' +
  '  acc: "' +
  acc +
  '",\n' +
  '  line: "' +
  line.replace(/"/g, '\\"') +
  '",\n' +
  "});\n\n";
fs.writeFileSync(
  path.join(ROOT, "hub", "hub-catalog.js"),
  catalogSrc.slice(0, faqAt) + entry + catalogSrc.slice(faqAt),
);
console.log("  patched hub/hub-catalog.js (GAMES.push, key '" + key + "')");

/* ---------- manual follow-ups ---------- */
console.log(`
Remaining MANUAL steps (tools cannot do these safely):
  1. Replace the STUB gameplay in games/${id}.js (+ palette/typography in .css,
     favicon in .html, miniature renderer in hub/hub-preview-${id}.js).
     Check GAME-GUIDE.md §1 — mechanically AND visually distinct?
  2. README.md: play table row, controls table column, files tree, storage table.
  3. index.html: add games/${id}.html to the <noscript> link list and update the
     hardcoded counts/copy ("Ten playable cans", meta description, hero text).
  4. hub/hub-catalog.js FAQ: add "${id}" to the "Registered ids" list in the
     "How do I add a game" entry.
  5. Verify:  node tools/check.js
  6. Format:  npx --yes prettier@3.10.2 --write <changed files>
`);
