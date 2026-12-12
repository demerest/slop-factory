#!/usr/bin/env node
/* SLOP FACTORY — dev-only verifier (no runtime dependency, not a build step).
 * Usage: node tools/check.js [--no-browser]
 *
 * 1. node --check every hub/, games/ and tools/ JS file.
 * 2. Wiring audit: catalogue ids/keys unique, hrefs exist, preview ids
 *    registered, preview script tags present and ordered before hub-shelf.js,
 *    every game html referenced by the catalogue, noscript coverage.
 * 3. Headless Chrome smoke: dump index.html + every games/*.html with
 *    --enable-logging=stderr; fail on uncaught JS errors; assert the shelf
 *    tile count equals the catalogue length.
 * Exit code 0 = pass. */
"use strict";

var fs = require("fs");
var path = require("path");
var cp = require("child_process");
var os = require("os");

var ROOT = path.join(__dirname, "..");
var NO_BROWSER = process.argv.indexOf("--no-browser") >= 0;

var failures = [];
var warnings = [];
function fail(msg) {
  failures.push(msg);
  console.log("FAIL  " + msg);
}
function warn(msg) {
  warnings.push(msg);
  console.log("WARN  " + msg);
}
function ok(msg) {
  console.log("ok    " + msg);
}

function listJs(dir) {
  return fs
    .readdirSync(path.join(ROOT, dir))
    .filter(function (f) {
      return f.endsWith(".js");
    })
    .map(function (f) {
      return path.join(ROOT, dir, f);
    });
}

/* ---------- 1. syntax ---------- */
var jsFiles = [].concat(
  listJs("hub"),
  listJs("games"),
  listJs("tools"),
  listJs("templates"),
);
var syntaxBad = 0;
for (var i = 0; i < jsFiles.length; i++) {
  try {
    cp.execFileSync(process.execPath, ["--check", jsFiles[i]], {
      stdio: "pipe",
    });
  } catch (e) {
    syntaxBad++;
    fail(
      "node --check " +
        path.relative(ROOT, jsFiles[i]) +
        ": " +
        String(e.stderr || e.message).split("\n")[0],
    );
  }
}
if (!syntaxBad) ok("node --check clean on " + jsFiles.length + " files");

/* ---------- 2. wiring audit ---------- */
var catalogSrc = fs.readFileSync(
  path.join(ROOT, "hub", "hub-catalog.js"),
  "utf8",
);
var GAMES, FAQ;
try {
  var parsed = new Function(
    catalogSrc + "; return { GAMES: GAMES, FAQ: FAQ };",
  )();
  GAMES = parsed.GAMES;
  FAQ = parsed.FAQ;
} catch (e) {
  fail("hub-catalog.js does not evaluate: " + e.message);
}

var indexSrc = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
var hubFiles = fs.readdirSync(path.join(ROOT, "hub")).filter(function (f) {
  return f.endsWith(".js");
});
var registered = { none: 1 };
hubFiles.forEach(function (f) {
  var src = fs.readFileSync(path.join(ROOT, "hub", f), "utf8");
  var m = src.match(/registerPreview\(\s*"([^"]+)"/g) || [];
  m.forEach(function (hit) {
    registered[hit.match(/"([^"]+)"/)[1]] = 1;
  });
});

var seenIds = {},
  seenKeys = {},
  seenHref = {};
(GAMES || []).forEach(function (g) {
  var tag = g.id || g.href;
  if (seenIds[g.id]) fail("duplicate catalogue id: " + g.id);
  seenIds[g.id] = 1;
  if (seenKeys[g.key])
    fail(
      "duplicate hub shortcut key '" +
        g.key +
        "' (" +
        g.id +
        " / " +
        seenKeys[g.key] +
        ")",
    );
  seenKeys[g.key] = g.id;
  if (seenHref[g.href]) fail("duplicate href: " + g.href);
  seenHref[g.href] = 1;
  if (!/^[a-z0-9-]+$/.test(g.id))
    fail("catalogue id not a lowercase slug: " + g.id);
  if (!fs.existsSync(path.join(ROOT, g.href)))
    fail(g.id + ": href " + g.href + " does not exist");
  if (!registered[g.preview])
    fail(
      g.id +
        ': preview id "' +
        g.preview +
        '" is not registered (add hub/hub-preview-' +
        g.id +
        '.js or set preview:"none")',
    );
  var html = fs.readFileSync(path.join(ROOT, g.href), "utf8");
  if (html.indexOf('src="' + g.id + '.js"') < 0)
    fail(g.id + ": " + g.href + " does not load " + g.id + ".js");
  if (html.indexOf('href="' + g.id + '.css"') < 0)
    fail(g.id + ": " + g.href + " does not load " + g.id + ".css");
});

/* every game html on disk is in the catalogue */
fs.readdirSync(path.join(ROOT, "games"))
  .filter(function (f) {
    return f.endsWith(".html");
  })
  .forEach(function (f) {
    var href = "games/" + f;
    if (!seenHref[href]) fail(href + " exists but has no catalogue entry");
  });

/* preview script tags: present, before hub-shelf.js */
var shelfAt = indexSrc.indexOf('<script src="hub/hub-shelf.js"></script>');
if (shelfAt < 0) fail("index.html: hub-shelf.js script tag missing");
hubFiles
  .filter(function (f) {
    return f.startsWith("hub-preview-") && f !== "hub-preview-engine.js";
  })
  .forEach(function (f) {
    var at = indexSrc.indexOf('<script src="hub/' + f + '"></script>');
    if (at < 0) fail("index.html: missing script tag for hub/" + f);
    else if (shelfAt >= 0 && at > shelfAt)
      fail(
        "index.html: hub/" + f + " loads after hub-shelf.js (order matters)",
      );
  });

/* every registered non-none preview has a script tag source file */
Object.keys(registered).forEach(function (id) {
  if (id === "none") return;
  var f = "hub/hub-preview-" + id + ".js";
  if (
    !fs.existsSync(path.join(ROOT, f)) &&
    catalogSrc.indexOf('"' + id + '"') < 0
  )
    warn('preview id "' + id + '" registered somewhere but no ' + f);
});

/* noscript coverage (manual list in index.html) */
(GAMES || []).forEach(function (g) {
  if (indexSrc.indexOf(g.href) < 0)
    warn("index.html: " + g.href + " missing from <noscript> list / links");
});

if (!failures.length)
  ok("catalogue wiring audit clean (" + (GAMES || []).length + " cans)");

/* ---------- 3. headless chrome smoke ---------- */
function findChrome() {
  var cands = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    path.join(
      process.env.LOCALAPPDATA || "",
      "Google\\Chrome\\Application\\chrome.exe",
    ),
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  for (var i = 0; i < cands.length; i++)
    if (cands[i] && fs.existsSync(cands[i])) return cands[i];
  return null;
}

function smoke(url, expect) {
  var chrome = findChrome();
  if (!chrome) return null;
  var profile = fs.mkdtempSync(path.join(os.tmpdir(), "slop-check-"));
  var args = [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--user-data-dir=" + profile,
    "--enable-logging=stderr",
    "--virtual-time-budget=4000",
    "--dump-dom",
    url,
  ];
  var out;
  try {
    out = cp.spawnSync(chrome, args, {
      timeout: 60000,
      encoding: "utf8",
      windowsHide: true,
    });
  } catch (e) {
    fail("chrome launch failed for " + url + ": " + e.message);
    return null;
  }
  try {
    fs.rmSync(profile, { recursive: true, force: true });
  } catch (e) {}
  var log = (out.stderr || "") + "\n" + (out.stdout || "");
  var bad = log.split("\n").filter(function (l) {
    return (
      /Uncaught|SyntaxError|ReferenceError|TypeError|RangeError/.test(l) &&
      !/font|jsdelivr|net::ERR/i.test(l)
    );
  });
  bad.forEach(function (l) {
    fail(path.basename(url) + ": " + l.trim().slice(0, 200));
  });
  if (expect) {
    var n = (out.stdout || "").match(/data-preview="/g);
    if (n && n.length !== expect)
      fail(
        "index.html: " +
          n.length +
          " preview canvases rendered, catalogue has " +
          expect,
      );
    else if (n) ok("index.html: " + n.length + " tiles rendered");
  }
  if (!bad.length) ok("no JS errors: " + path.basename(url));
  return out;
}

if (NO_BROWSER) {
  warn("--no-browser: skipped headless Chrome smoke");
} else if (!findChrome()) {
  warn(
    "no Chrome/Edge found — skipped headless smoke (set CHROME_PATH or re-run with --no-browser)",
  );
} else {
  var fileUrl = function (rel) {
    return "file:///" + path.join(ROOT, rel).replace(/\\/g, "/");
  };
  smoke(fileUrl("index.html"), (GAMES || []).length);
  fs.readdirSync(path.join(ROOT, "games"))
    .filter(function (f) {
      return f.endsWith(".html");
    })
    .forEach(function (f) {
      smoke(fileUrl("games/" + f));
    });
}

/* ---------- summary ---------- */
console.log("");
if (warnings.length) console.log(warnings.length + " warning(s)");
if (failures.length) {
  console.log(failures.length + " FAILURE(S)");
  process.exit(1);
}
console.log("ALL CHECKS PASSED");
