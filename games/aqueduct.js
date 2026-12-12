/* SLOP FACTORY — AQUEDUCT: dig channels through wet strata and guide a
   cell-simulated flood into the collection vat before the clock runs dry.
   Plumbing contract: P pause · R restart · M mute · best-per-difficulty +
   mute in localStorage · procedural WebAudio only · works from file://. */
"use strict";

/* ================= storage ================= */
var PREFIX = "aqueduct";
function store(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
}
function load(k, d) {
  try {
    var v = localStorage.getItem(k);
    return v === null ? d : JSON.parse(v);
  } catch (e) {
    return d;
  }
}

var DIFFS = {
  drizzle: { quota: 0.75, time: 1.3, drip: 0.9 },
  downpour: { quota: 1, time: 1, drip: 1 },
  cloudburst: { quota: 1.35, time: 0.78, drip: 1.15 },
};

var diff = load(PREFIX + ".diff", "downpour");
if (!DIFFS[diff]) diff = "downpour";
var bests = load(PREFIX + ".best", {});
if (!bests || typeof bests !== "object") bests = {};
var muted = load(PREFIX + ".muted", false) === true;

function bestNow() {
  return bests[diff] || 0;
}
function saveBest(score) {
  if (score > (bests[diff] || 0)) {
    bests[diff] = score;
    store(PREFIX + ".best", bests);
    return true;
  }
  return false;
}

/* ================= sound (procedural only — no audio files) ================= */
var Snd = {
  ctx: null,
  master: null,
  noise: null,
  bedGain: null,
  last: {},
  init: function () {
    if (this.ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch (e) {
      return;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = muted ? 0 : 0.85;
    this.master.connect(this.ctx.destination);
    var len = Math.floor(this.ctx.sampleRate);
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    var d = this.noise.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    /* running-water bed: noise through a lowpass + a bandpass sheen,
       gain driven by how much water is actually moving */
    this.bedGain = this.ctx.createGain();
    this.bedGain.gain.value = 0.0001;
    this.bedGain.connect(this.master);
    var n = this.ctx.createBufferSource();
    n.buffer = this.noise;
    n.loop = true;
    var lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    var g1 = this.ctx.createGain();
    g1.gain.value = 1;
    n.connect(lp);
    lp.connect(g1);
    g1.connect(this.bedGain);
    var bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1600;
    bp.Q.value = 0.5;
    var g2 = this.ctx.createGain();
    g2.gain.value = 0.3;
    n.connect(bp);
    bp.connect(g2);
    g2.connect(this.bedGain);
    n.start();
  },
  unlock: function () {
    this.init();
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  },
  setMuted: function (m) {
    muted = m;
    store(PREFIX + ".muted", m);
    if (this.master)
      this.master.gain.setTargetAtTime(
        m ? 0 : 0.85,
        this.ctx.currentTime,
        0.03,
      );
  },
  setBed: function (level) {
    if (!this.ctx) return;
    this.bedGain.gain.setTargetAtTime(
      Math.max(0.0001, level),
      this.ctx.currentTime,
      0.25,
    );
  },
  ok: function (key, ms) {
    var n = performance.now();
    if (n - (this.last[key] || 0) < ms) return false;
    this.last[key] = n;
    return true;
  },
  tone: function (f, f2, dur, vol, type, delay) {
    if (!this.ctx || muted) return;
    var c = this.ctx,
      t = c.currentTime + (delay || 0);
    var o = c.createOscillator(),
      g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(24, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  },
  nz: function (dur, vol, f0, f1, type, q, delay) {
    if (!this.ctx || muted || !this.noise) return;
    var c = this.ctx,
      t = c.currentTime + (delay || 0);
    var s = c.createBufferSource();
    s.buffer = this.noise;
    var f = c.createBiquadFilter();
    f.type = type || "bandpass";
    f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(50, f1), t + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t);
    s.stop(t + dur + 0.05);
  },
  plip: function () {
    if (!this.ok("plip", 55)) return;
    this.tone(850 + Math.random() * 650, 260, 0.07, 0.026, "sine");
    this.nz(0.035, 0.012, 3200, 1400, "highpass", 0.6);
  },
  glug: function () {
    if (!this.ok("glug", 110)) return;
    this.tone(430 + Math.random() * 130, 150, 0.09, 0.05, "triangle");
    this.tone(300 + Math.random() * 90, 110, 0.1, 0.038, "triangle", 0.055);
  },
  dig: function () {
    if (!this.ok("dig", 85)) return;
    this.nz(0.1, 0.1, 420 + Math.random() * 260, 160, "lowpass", 0.8);
    this.tone(90 + Math.random() * 30, 60, 0.09, 0.06, "sine");
  },
  quench: function () {
    if (!this.ok("quench", 110)) return;
    this.nz(0.55, 0.16, 2400, 480, "bandpass", 0.7);
    this.nz(0.8, 0.07, 6000, 1500, "highpass", 0.5, 0.03);
    this.tone(72, 44, 0.3, 0.08, "sine");
  },
  levelStart: function () {
    this.tone(150, 84, 0.35, 0.05, "square");
    this.nz(0.45, 0.08, 1000, 260, "lowpass", 0.7, 0.04);
  },
  clearJingle: function () {
    var notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (var i = 0; i < notes.length; i++)
      this.tone(notes[i], notes[i], 0.22, 0.07, "triangle", i * 0.075);
    this.nz(0.5, 0.14, 1500, 300, "lowpass", 0.7);
    this.tone(130, 65, 0.4, 0.08, "sine");
  },
  failSound: function () {
    this.tone(240, 52, 0.8, 0.1, "sawtooth");
    this.nz(0.7, 0.1, 320, 70, "lowpass", 0.8);
    this.nz(0.05, 0.06, 900, 500, "bandpass", 1.4, 0.15);
    this.nz(0.05, 0.05, 800, 420, "bandpass", 1.4, 0.3);
    this.nz(0.06, 0.05, 700, 360, "bandpass", 1.4, 0.45);
  },
  tick: function () {
    this.tone(1180, 1180, 0.045, 0.05, "square");
  },
};

/* ================= grid + world ================= */
var GW = 84,
  GH = 52;
var AIR = 0,
  SOIL = 1,
  STONE = 2,
  LAVA = 3,
  ROCK = 4,
  OBSID = 5;
var LITRE = 0.1; /* litres billed per fully-absorbed cell */
var STEP = 1 / 60;

var mat = new Uint8Array(GW * GH);
var wat = new Float32Array(GW * GH);
var tint = new Uint8Array(GW * GH);
var vatMask = new Uint8Array(GW * GH);
var surfH = new Array(GW);

var BANDS = [
  [122, 86, 54],
  [138, 98, 64],
  [107, 74, 47],
  [93, 63, 40],
  [126, 92, 58],
  [84, 58, 38],
];
var WPAL = [];
for (var wk = 0; wk < 16; wk++)
  WPAL.push("rgba(42,158,214," + (0.42 + 0.58 * (wk / 15)).toFixed(3) + ")");

var tcan = document.createElement("canvas");
tcan.width = GW;
tcan.height = GH;
var tctx = tcan.getContext("2d");

function redrawTerrain() {
  tctx.clearRect(0, 0, GW, GH);
  for (var y = 0; y < GH; y++) {
    var band = BANDS[((y / 9) | 0) % BANDS.length];
    for (var x = 0; x < GW; x++) {
      var i = y * GW + x;
      var m = mat[i];
      if (m === AIR) continue;
      var j = (tint[i] % 17) - 8;
      var r, g, b;
      if (m === SOIL) {
        r = band[0] + j;
        g = band[1] + j;
        b = band[2] + j;
      } else if (m === STONE) {
        r = 74 + j * 0.6;
        g = 69 + j * 0.6;
        b = 62 + j * 0.6;
      } else if (m === ROCK) {
        r = 48 + j * 0.5;
        g = 42 + j * 0.5;
        b = 34 + j * 0.5;
      } else {
        /* OBSID — quenched lava: dark glass, rare ember speck */
        if (tint[i] % 7 === 0) {
          r = 120;
          g = 52;
          b = 22;
        } else {
          r = 38 + j * 0.4;
          g = 30 + j * 0.4;
          b = 36 + j * 0.4;
        }
      }
      tctx.fillStyle = "rgb(" + (r | 0) + "," + (g | 0) + "," + (b | 0) + ")";
      tctx.fillRect(x, y, 1, 1);
    }
  }
}

function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}

function blob(cx, cy, r, from, to) {
  for (var y = Math.max(1, cy - r); y <= Math.min(GH - 3, cy + r); y++) {
    for (var x = Math.max(1, cx - r); x <= Math.min(GW - 2, cx + r); x++) {
      var dx = x - cx,
        dy = y - cy;
      if (dx * dx + dy * dy > r * r) continue;
      var i = y * GW + x;
      if (mat[i] === from) mat[i] = to;
    }
  }
}

function genLevel(n) {
  var d = DIFFS[diff] || DIFFS.downpour;
  var x, y, i;
  mat.fill(AIR);
  wat.fill(0);
  vatMask.fill(0);
  for (i = 0; i < tint.length; i++) tint[i] = (Math.random() * 256) | 0;

  /* bedrock floor + side walls */
  for (x = 0; x < GW; x++) {
    mat[(GH - 1) * GW + x] = ROCK;
    mat[(GH - 2) * GW + x] = ROCK;
  }
  for (y = 2; y < GH; y++) {
    mat[y * GW] = ROCK;
    mat[y * GW + GW - 1] = ROCK;
  }
  /* soil surface: gentle random-walk terrain */
  var h = 9 + ((Math.random() * 4) | 0);
  for (x = 1; x < GW - 1; x++) {
    if (Math.random() < 0.18) h += Math.random() < 0.5 ? -1 : 1;
    h = clamp(h, 6, 15);
    surfH[x] = h;
    for (y = h; y < GH - 2; y++) mat[y * GW + x] = SOIL;
  }
  surfH[0] = 0;
  surfH[GW - 1] = 0;

  /* the collection vat: open-topped brass basin sunk into the bedrock */
  var vw = 8 + ((Math.random() * 3) | 0);
  var vx = 4 + ((Math.random() * (GW - 10 - vw)) | 0);
  var vy0 = GH - 7;
  run.vat = { x0: vx, x1: vx + vw - 1, y0: vy0, y1: GH - 3 };
  for (x = vx - 1; x <= vx + vw; x++) {
    for (y = vy0; y < GH - 1; y++) {
      mat[y * GW + x] = ROCK;
    }
  }
  for (x = vx; x < vx + vw; x++) {
    for (y = vy0; y < GH - 2; y++) {
      i = y * GW + x;
      mat[i] = AIR;
      vatMask[i] = 1;
    }
  }

  /* stone nodules — never near the vat mouth, so the basin is always openable */
  var stones = Math.min(5 + n * 2, 22);
  for (var k = 0; k < stones; k++) {
    var sx = 3 + ((Math.random() * (GW - 6)) | 0);
    var sy = clamp(
      surfH[sx] + 3 + ((Math.random() * (GH - surfH[sx] - 8)) | 0),
      surfH[sx] + 2,
      GH - 5,
    );
    if (sx > vx - 6 && sx < vx + vw + 5 && sy > vy0 - 6) continue;
    blob(sx, sy, 2 + ((Math.random() * 3) | 0), SOIL, STONE);
  }

  /* lava pockets from stratum 3 — quenched to obsidian where the flood drowns them */
  if (n >= 3) {
    var lavas = Math.min(2 + (((n - 3) / 2) | 0), 8);
    for (k = 0; k < lavas; k++) {
      var lx = 4 + ((Math.random() * (GW - 8)) | 0);
      var ly = ((GH * 0.55) | 0) + ((Math.random() * (GH * 0.3)) | 0);
      if (lx > vx - 7 && lx < vx + vw + 6 && ly > vy0 - 7) continue;
      blob(lx, ly, 1 + ((Math.random() * 3) | 0), SOIL, LAVA);
    }
  }

  /* spout: copper pipe up top, drips into open air; never above the vat */
  var spx = 6 + ((Math.random() * (GW - 12)) | 0);
  if (spx > vx - 8 && spx < vx + vw + 7)
    spx = vx - 9 > 4 ? vx - 9 : vx + vw + 8;
  run.spouts = [{ x: clamp(spx, 3, GW - 4), y: 2, acc: 0 }];

  run.quota = Math.round((9 + n * 3) * d.quota);
  run.timeLimit = Math.round(clamp(30 + n * 2.5, 30, 66) * d.time);
  run.time = run.timeLimit;
  run.drip = (6.5 + n * 0.2) * d.drip;
  run.lvlDelivered = 0;
  run.parts.length = 0;
  run.dirtDirty = true;
}

/* ================= run state ================= */
var run;
function newRun() {
  return {
    level: 1,
    delivered: 0 /* litres billed this run */,
    lvlDelivered: 0 /* litres toward the current quota */,
    bonus: 0,
    score: 0,
    record: false,
    quota: 0,
    time: 0,
    timeLimit: 1,
    drip: 0,
    acc: 0,
    cleart: 0,
    lastBonus: 0,
    spouts: [],
    vat: null,
    parts: [],
    shake: 0,
    flash: 0,
    flow: 0,
    vatFlash: 0,
    dirtDirty: true,
    lastTick: -1,
    attractT: 0,
    bubT: 0,
    embT: 0,
  };
}
run = newRun();
genLevel(1);

/* ================= particles + fx ================= */
function spawnPart(p) {
  if (run.parts.length < 340) run.parts.push(p);
}
function crumbs(x, y, n) {
  for (var i = 0; i < n; i++)
    spawnPart({
      t: "crumb",
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 60,
      vy: -Math.random() * 70,
      g: 340,
      life: 0.5 + Math.random() * 0.3,
      age: 0,
      r: 1 + Math.random() * 1.6,
    });
}
function steam(x, y, n) {
  for (var i = 0; i < n; i++)
    spawnPart({
      t: "steam",
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 4,
      vx: (Math.random() - 0.5) * 16,
      vy: -24 - Math.random() * 30,
      g: 0,
      life: 0.9 + Math.random() * 0.7,
      age: 0,
      r: 3 + Math.random() * 4,
    });
}
function drops(x, y, n, col) {
  for (var i = 0; i < n; i++)
    spawnPart({
      t: "drop",
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 90,
      vy: -40 - Math.random() * 90,
      g: 420,
      life: 0.4 + Math.random() * 0.3,
      age: 0,
      r: 1 + Math.random() * 1.4,
      col: col || "#7fdcf5",
    });
}
function bubble(x, y) {
  spawnPart({
    t: "bub",
    x: x,
    y: y,
    vx: 0,
    vy: -14 - Math.random() * 12,
    g: 0,
    life: 0.8 + Math.random() * 0.6,
    age: 0,
    r: 0.8 + Math.random() * 1.4,
  });
}
function ember(x, y) {
  spawnPart({
    t: "emb",
    x: x,
    y: y,
    vx: (Math.random() - 0.5) * 12,
    vy: -18 - Math.random() * 20,
    g: 0,
    life: 0.7 + Math.random() * 0.5,
    age: 0,
    r: 0.8 + Math.random(),
  });
}

function updateParts(dt) {
  for (var i = run.parts.length - 1; i >= 0; i--) {
    var p = run.parts[i];
    p.age += dt;
    if (p.age >= p.life) {
      run.parts.splice(i, 1);
      continue;
    }
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  run.shake = Math.max(0, run.shake - dt * (2 + run.shake * 7));
  run.flash = Math.max(0, run.flash - dt * 2.1);
  run.vatFlash = Math.max(0, run.vatFlash - dt * 3);
}

/* ================= fluid sim ================= */
var stepParity = 0;
function collect(i) {
  var v = run.vat;
  var litres = wat[i] * LITRE;
  run.delivered += litres;
  run.lvlDelivered += litres;
  wat[i] = 0;
  run.vatFlash = 1;
  Snd.glug();
  if (Snd.ok("vsplash", 90) && v)
    drops((v.x0 + (v.x1 - v.x0) / 2 + 0.5) * cell, (v.y0 + 1) * cell, 2);
}

function quench(lavaI, waterI) {
  mat[lavaI] = OBSID;
  run.dirtDirty = true;
  wat[waterI] = Math.max(0, wat[waterI] - 0.4);
  var lx = ((lavaI % GW) + 0.5) * cell,
    ly = (((lavaI / GW) | 0) + 0.5) * cell;
  steam(lx, ly, 9);
  drops(lx, ly, 3, "#cfd8da");
  run.shake = Math.min(6, run.shake + 3.2);
  run.flash = Math.max(run.flash, 0.12);
  Snd.quench();
}

function doSimStep() {
  stepParity ^= 1;
  var flow = 0;
  var s, i, x, y;

  /* spouts release the flood */
  for (s = 0; s < run.spouts.length; s++) {
    var sp = run.spouts[s];
    sp.acc += run.drip * STEP;
    if (sp.acc > 3) sp.acc = 3;
    while (sp.acc >= 1) {
      i = sp.y * GW + sp.x;
      if (mat[i] !== AIR || wat[i] > 0.4) break;
      sp.acc -= 1;
      wat[i] = Math.min(1, wat[i] + 1);
      Snd.plip();
    }
  }

  /* cellular flow: bottom-up, scan direction alternates to cancel bias */
  for (y = GH - 2; y >= 1; y--) {
    var ltr = ((y + stepParity) & 1) === 0;
    for (var xi = 0; xi < GW; xi++) {
      x = ltr ? xi : GW - 1 - xi;
      i = y * GW + x;
      var w = wat[i];
      if (w <= 0.003) continue;
      if (vatMask[i]) {
        collect(i);
        continue;
      }
      var below = i + GW;
      var mb = mat[below];
      if (mb === LAVA) {
        if (w > 0.12) {
          quench(below, i);
          w = wat[i];
          if (w <= 0.003) continue;
        } else continue;
      }
      if (mb === AIR) {
        var wb = wat[below];
        if (wb < 0.999) {
          var mv = w * 0.5;
          var cap = 1 - wb;
          if (mv > cap) mv = cap;
          if (mv > 0.002) {
            wat[i] = w - mv;
            wat[below] = wb + mv;
            flow += mv;
            continue;
          }
        }
      }
      /* spread sideways toward lower neighbours */
      var moved = false;
      if (x > 0) {
        var j = i - 1;
        if (mat[j] === AIR) {
          var d = wat[i] - wat[j];
          if (d > 0.02) {
            var mj = Math.min(d * 0.3, wat[i] * 0.45, 1 - wat[j]);
            if (mj > 0.002) {
              wat[i] -= mj;
              wat[j] += mj;
              flow += mj;
              moved = true;
            }
          }
        }
      }
      if (!moved && x < GW - 1) {
        var j2 = i + 1;
        if (mat[j2] === AIR) {
          var d2 = wat[i] - wat[j2];
          if (d2 > 0.02) {
            var mj2 = Math.min(d2 * 0.3, wat[i] * 0.45, 1 - wat[j2]);
            if (mj2 > 0.002) {
              wat[i] -= mj2;
              wat[j2] += mj2;
              flow += mj2;
              moved = true;
            }
          }
        }
      }
      /* exposed water slowly steams away — standing pools are lost litres */
      if (!moved && mat[i - GW] === AIR && wat[i] > 0.05) wat[i] *= 0.9993;
    }
  }
  run.flow = flow;

  /* ambient fx driven by the water itself */
  run.bubT -= STEP;
  if (run.bubT <= 0 && flow > 1) {
    run.bubT = 0.16;
    for (var tries = 0; tries < 6; tries++) {
      var bi = (Math.random() * mat.length) | 0;
      if (wat[bi] > 0.75 && mat[bi] === AIR) {
        bubble(((bi % GW) + 0.5) * cell, (((bi / GW) | 0) + 0.8) * cell);
        break;
      }
    }
  }
  run.embT -= STEP;
  if (run.embT <= 0) {
    run.embT = 0.22;
    for (var t2 = 0; t2 < 8; t2++) {
      var li = (Math.random() * mat.length) | 0;
      if (mat[li] === LAVA) {
        ember(((li % GW) + 0.5) * cell, ((li / GW) | 0) * cell);
        break;
      }
    }
  }
}

/* ================= digging ================= */
var DIG_R = 2.0;
function digAt(gx, gy) {
  var x0 = Math.max(1, Math.floor(gx - DIG_R));
  var x1 = Math.min(GW - 2, Math.ceil(gx + DIG_R));
  var y0 = Math.max(0, Math.floor(gy - DIG_R));
  var y1 = Math.min(GH - 3, Math.ceil(gy + DIG_R));
  var dug = 0;
  for (var y = y0; y <= y1; y++) {
    for (var x = x0; x <= x1; x++) {
      var dx = x + 0.5 - gx,
        dy = y + 0.5 - gy;
      if (dx * dx + dy * dy > DIG_R * DIG_R) continue;
      var i = y * GW + x;
      if (mat[i] !== SOIL) continue;
      mat[i] = AIR;
      dug++;
      if (dug < 6 && Math.random() < 0.4)
        crumbs((x + 0.5) * cell, (y + 0.5) * cell, 1);
    }
  }
  if (dug) {
    run.dirtDirty = true;
    Snd.dig();
  }
}
function carveSeg(g0, g1) {
  var dist = Math.sqrt(
    (g1.x - g0.x) * (g1.x - g0.x) + (g1.y - g0.y) * (g1.y - g0.y),
  );
  var steps = Math.max(1, Math.ceil(dist / 0.6));
  for (var s = 1; s <= steps; s++) {
    digAt(
      g0.x + ((g1.x - g0.x) * s) / steps,
      g0.y + ((g1.y - g0.y) * s) / steps,
    );
  }
}

/* ================= dom + state machine ================= */
function $(id) {
  return document.getElementById(id);
}
var cv = $("game"),
  ctx = cv.getContext("2d");
var state = "menu"; // menu | playing | paused | dead
var cw = 300,
  ch = 300,
  cell = 8,
  ox = 0,
  oy = 0;

function setState(s) {
  state = s;
  document.body.setAttribute("data-state", s);
  syncHud();
}

function syncHud() {
  $("scoreVal").textContent = String(run.score | 0);
  $("bestVal").textContent = String(bestNow());
  $("levelVal").textContent = String(run.level);
  $("dScore").textContent = String(run.score | 0);
  $("rScore").textContent = String(run.score | 0);
  $("rRecord").hidden = !run.record;
  if (state === "menu") {
    $("timerVal").textContent = "--";
    $("timerFill").style.width = "0%";
    $("quotaVal").textContent = run.quota + " L";
    $("quotaFill").style.width = "0%";
    return;
  }
  var t = Math.max(0, Math.ceil(run.time));
  $("timerVal").textContent = String(t);
  $("timerFill").style.width =
    (clamp(run.time / run.timeLimit, 0, 1) * 100).toFixed(1) + "%";
  $("timerFill").className = run.time < 10 ? "low" : "";
  $("quotaVal").textContent =
    Math.floor(run.lvlDelivered) + "/" + run.quota + " L";
  $("quotaFill").style.width =
    (clamp(run.lvlDelivered / run.quota, 0, 1) * 100).toFixed(1) + "%";
}

function syncDiffButtons() {
  var bs = document.querySelectorAll("[data-diff]");
  for (var i = 0; i < bs.length; i++) {
    var on = bs[i].getAttribute("data-diff") === diff;
    bs[i].setAttribute("aria-pressed", on ? "true" : "false");
    var em = bs[i].querySelector("em");
    if (em)
      em.textContent = bests[bs[i].getAttribute("data-diff")]
        ? "best " + bests[bs[i].getAttribute("data-diff")]
        : "no log yet";
  }
}

function syncSound() {
  $("btnSound").setAttribute("data-on", muted ? "false" : "true");
  $("btnSound").setAttribute(
    "aria-label",
    muted ? "Unmute sound" : "Mute sound",
  );
}

/* ================= flow control ================= */
function startRun() {
  run = newRun();
  genLevel(1);
  setState("playing");
  Snd.unlock();
  Snd.levelStart();
}
function endRun() {
  run.record = saveBest(run.score | 0);
  run.shake = 9;
  run.flash = 0.3;
  setState("dead");
  Snd.setBed(0.0001);
  Snd.failSound();
}
function levelClear() {
  run.lastBonus = 25 + 5 * run.level;
  run.bonus += run.lastBonus;
  run.cleart = 2.1;
  run.flash = 0.55;
  run.shake = 7;
  var v = run.vat;
  if (v) {
    var mx = (v.x0 + (v.x1 - v.x0) / 2 + 0.5) * cell;
    var my = (v.y0 + 1) * cell;
    drops(mx, my, 26);
    steam(mx, my - cell, 5);
  }
  Snd.clearJingle();
}
function nextLevel() {
  run.level++;
  run.cleart = 0;
  genLevel(run.level);
  Snd.levelStart();
}
function togglePause() {
  if (state === "playing") {
    setState("paused");
    Snd.setBed(0.0001);
  } else if (state === "paused") setState("playing");
}

/* ================= input ================= */
var digging = false,
  lastG = null;
function ptToGrid(ev) {
  var r = cv.getBoundingClientRect();
  return {
    x: (ev.clientX - r.left - ox) / cell,
    y: (ev.clientY - r.top - oy) / cell,
  };
}
cv.addEventListener("contextmenu", function (ev) {
  ev.preventDefault();
});
cv.addEventListener("pointerdown", function (ev) {
  ev.preventDefault();
  Snd.unlock();
  if (state === "menu" || state === "dead") {
    startRun();
    return;
  }
  if (state !== "playing") return;
  digging = true;
  try {
    cv.setPointerCapture(ev.pointerId);
  } catch (e) {}
  lastG = ptToGrid(ev);
  digAt(lastG.x, lastG.y);
});
cv.addEventListener("pointermove", function (ev) {
  if (!digging || state !== "playing") return;
  var g = ptToGrid(ev);
  carveSeg(lastG, g);
  lastG = g;
});
function endDig() {
  digging = false;
  lastG = null;
}
cv.addEventListener("pointerup", endDig);
cv.addEventListener("pointercancel", endDig);

document.addEventListener("keydown", function (ev) {
  var k = (ev.key || "").toLowerCase();
  if (k === "p") {
    togglePause();
    return;
  }
  if (k === "r") {
    Snd.unlock();
    startRun();
    return;
  }
  if (k === "m") {
    Snd.unlock();
    Snd.setMuted(!muted);
    syncSound();
    return;
  }
  if (state === "menu" && (k === "1" || k === "2" || k === "3")) {
    diff = ["drizzle", "downpour", "cloudburst"][+k - 1];
    store(PREFIX + ".diff", diff);
    syncDiffButtons();
    return;
  }
  if (k === " ") {
    ev.preventDefault();
    Snd.unlock();
    if (state === "menu" || state === "dead") startRun();
  }
});

$("btnSound").addEventListener("click", function () {
  Snd.unlock();
  Snd.setMuted(!muted);
  syncSound();
});
$("btnPause").addEventListener("click", togglePause);
$("btnRestart").addEventListener("click", function () {
  Snd.unlock();
  startRun();
});
$("btnStart").addEventListener("click", function () {
  Snd.unlock();
  startRun();
});
$("btnResume").addEventListener("click", togglePause);
$("btnPRestart").addEventListener("click", startRun);
$("btnAgain").addEventListener("click", startRun);
var dbtns = document.querySelectorAll("[data-diff]");
for (var di = 0; di < dbtns.length; di++) {
  dbtns[di].addEventListener(
    "click",
    (function (b) {
      return function () {
        diff = b.getAttribute("data-diff");
        store(PREFIX + ".diff", diff);
        syncDiffButtons();
      };
    })(dbtns[di]),
  );
}

/* ================= update ================= */
function update(dt) {
  run.acc += dt;
  var n = 0;
  while (run.acc >= STEP && n < 3) {
    doSimStep();
    run.acc -= STEP;
    n++;
  }
  if (run.acc > STEP * 3) run.acc = 0;

  if (run.cleart > 0) {
    run.cleart -= dt;
    if (run.cleart <= 0) nextLevel();
  } else {
    run.time -= dt;
    if (run.time < 10 && run.time > 0) {
      var sec = Math.ceil(run.time);
      if (sec !== run.lastTick) {
        run.lastTick = sec;
        Snd.tick();
      }
    }
    if (run.lvlDelivered >= run.quota) levelClear();
    else if (run.time <= 0) {
      run.time = 0;
      endRun();
      return;
    }
  }
  run.score = (run.delivered + run.bonus) | 0;
  updateParts(dt);
  Snd.setBed(clamp(run.flow * 0.0016, 0.002, 0.05));
}

function menuUpdate(dt) {
  /* attract mode: the stratum runs itself behind the work order */
  run.acc += dt;
  var n = 0;
  while (run.acc >= STEP && n < 2) {
    doSimStep();
    run.acc -= STEP;
    n++;
  }
  if (run.acc > STEP * 2) run.acc = 0;
  run.attractT += dt;
  if (run.attractT > 26) {
    run.attractT = 0;
    run.level = 1 + ((Math.random() * 4) | 0);
    genLevel(run.level);
  }
  updateParts(dt);
}

/* ================= render ================= */
function render() {
  var g = ctx.createLinearGradient(0, 0, 0, ch);
  g.addColorStop(0, "#241708");
  g.addColorStop(1, "#120c06");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, cw, ch);

  var shx = (Math.random() - 0.5) * run.shake * cell * 0.6;
  var shy = (Math.random() - 0.5) * run.shake * cell * 0.6;
  ctx.save();
  ctx.translate(ox + shx, oy + shy);

  if (run.dirtDirty) {
    redrawTerrain();
    run.dirtDirty = false;
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(tcan, 0, 0, GW * cell, GH * cell);

  var x, y, i, w;
  var v = run.vat;

  /* vat interior shade */
  if (v) {
    ctx.fillStyle = "rgba(8,5,3,0.55)";
    ctx.fillRect(
      v.x0 * cell,
      v.y0 * cell,
      (v.x1 - v.x0 + 1) * cell,
      (v.y1 - v.y0 + 1) * cell,
    );
  }

  /* water body */
  for (y = 0; y < GH; y++) {
    for (x = 0; x < GW; x++) {
      i = y * GW + x;
      w = wat[i];
      if (w <= 0.02) continue;
      var kk = (w * 15) | 0;
      if (kk > 15) kk = 15;
      var fh = Math.max(1, cell * w);
      ctx.fillStyle = WPAL[kk];
      ctx.fillRect(x * cell, y * cell + cell - fh, cell + 0.5, fh);
    }
  }
  /* meniscus sheen on exposed surfaces */
  ctx.fillStyle = "rgba(174,238,255,0.7)";
  for (y = 1; y < GH; y++) {
    for (x = 1; x < GW - 1; x++) {
      i = y * GW + x;
      w = wat[i];
      if (w <= 0.3 || mat[i - GW] !== AIR) continue;
      var fh2 = Math.max(1, cell * w);
      ctx.fillRect(
        x * cell,
        y * cell + cell - fh2,
        cell,
        Math.max(1, cell * 0.14),
      );
    }
  }

  /* lava: molten cells, flicker + halo */
  var tnow = performance.now() / 1000;
  for (y = 0; y < GH; y++) {
    for (x = 0; x < GW; x++) {
      i = y * GW + x;
      if (mat[i] !== LAVA) continue;
      var fl = 0.5 + 0.5 * Math.sin(tnow * 7 + i * 1.7);
      ctx.fillStyle = "rgba(255,90,0,0.16)";
      ctx.fillRect(
        x * cell - cell * 0.4,
        y * cell - cell * 0.4,
        cell * 1.8,
        cell * 1.8,
      );
      ctx.fillStyle = "#ff7a1a";
      ctx.fillRect(x * cell, y * cell, cell + 0.5, cell + 0.5);
      ctx.fillStyle = "rgba(255,210,62," + (0.25 + 0.35 * fl).toFixed(2) + ")";
      ctx.fillRect(
        x * cell + cell * 0.18,
        y * cell + cell * 0.18,
        cell * 0.64,
        cell * 0.64,
      );
    }
  }

  /* vat brass frame + sight glass */
  if (v) {
    ctx.strokeStyle = "#c9a24b";
    ctx.lineWidth = Math.max(2, cell * 0.3);
    ctx.strokeRect(
      v.x0 * cell - ctx.lineWidth / 2,
      v.y0 * cell - ctx.lineWidth / 2,
      (v.x1 - v.x0 + 1) * cell + ctx.lineWidth,
      (v.y1 - v.y0 + 1) * cell + ctx.lineWidth,
    );
    if (run.vatFlash > 0) {
      ctx.fillStyle =
        "rgba(127,220,245," + (run.vatFlash * 0.3).toFixed(2) + ")";
      ctx.fillRect(
        v.x0 * cell,
        v.y0 * cell,
        (v.x1 - v.x0 + 1) * cell,
        (v.y1 - v.y0 + 1) * cell,
      );
    }
    var gx = (v.x1 + 1.7) * cell,
      gy = v.y0 * cell,
      gw = cell * 0.9,
      gh = (v.y1 - v.y0 + 1) * cell;
    ctx.fillStyle = "#241a10";
    ctx.fillRect(gx, gy, gw, gh);
    var fp = clamp(run.lvlDelivered / Math.max(1, run.quota), 0, 1);
    ctx.fillStyle = "#41c9e8";
    ctx.fillRect(
      gx + 1,
      gy + gh * (1 - fp) + 1,
      gw - 2,
      Math.max(0, gh * fp - 2),
    );
    ctx.strokeStyle = "#8a6a2e";
    ctx.lineWidth = 1;
    ctx.strokeRect(gx + 0.5, gy + 0.5, gw - 1, gh - 1);
  }

  /* spouts: copper pipes up top */
  for (var s = 0; s < run.spouts.length; s++) {
    var sp = run.spouts[s];
    var px = (sp.x + 0.5) * cell;
    var mouthY = (sp.y + 0.7) * cell;
    var pw = cell * 1.7;
    ctx.fillStyle = "#a86a38";
    ctx.fillRect(px - pw / 2, 0, pw, mouthY);
    ctx.fillStyle = "#d09258";
    ctx.fillRect(px - pw / 2 + pw * 0.14, 0, pw * 0.2, mouthY);
    ctx.fillStyle = "#7c4a24";
    ctx.fillRect(px - pw * 0.72, mouthY - cell * 0.5, pw * 1.44, cell * 0.5);
    ctx.fillStyle = "#160d06";
    ctx.fillRect(px - pw * 0.34, mouthY - cell * 0.14, pw * 0.68, cell * 0.2);
    /* decorative drip falling from the mouth, synced to the drip rate */
    var dph = (tnow * run.drip) % 1;
    var dy = mouthY + dph * cell * 2.2;
    ctx.fillStyle = "rgba(127,220,245,0.85)";
    ctx.beginPath();
    ctx.ellipse(px, dy, cell * 0.16, cell * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* particles */
  for (var pi = 0; pi < run.parts.length; pi++) {
    var p = run.parts[pi];
    var lr = 1 - p.age / p.life;
    if (p.t === "crumb") {
      ctx.globalAlpha = lr;
      ctx.fillStyle = "#6b4a2f";
      ctx.fillRect(p.x, p.y, p.r * 1.6, p.r * 1.6);
    } else if (p.t === "steam") {
      ctx.globalAlpha = lr * 0.5;
      ctx.fillStyle = "#dfe6e8";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (1 + p.age * 1.6), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.t === "drop") {
      ctx.globalAlpha = lr;
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.t === "bub") {
      ctx.globalAlpha = lr * 0.8;
      ctx.strokeStyle = "#bfeeff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.globalAlpha = lr;
      ctx.fillStyle = "#ffb03a";
      ctx.fillRect(p.x, p.y, p.r * 1.4, p.r * 1.4);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  /* urgency frame in the last ten seconds */
  if (state === "playing" && run.time < 10 && run.cleart <= 0) {
    var pulse = 0.25 + 0.2 * Math.sin(tnow * 9);
    ctx.strokeStyle = "rgba(224,90,58," + pulse.toFixed(2) + ")";
    ctx.lineWidth = 5;
    ctx.strokeRect(2.5, 2.5, cw - 5, ch - 5);
  }

  /* stratum-cleared banner */
  if (run.cleart > 0 && state === "playing") {
    var a = clamp(run.cleart / 0.4, 0, 1);
    ctx.fillStyle = "rgba(10,7,4," + (0.5 * a).toFixed(2) + ")";
    ctx.fillRect(0, ch * 0.36, cw, ch * 0.24);
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(65,201,232," + a.toFixed(2) + ")";
    ctx.font =
      "700 " +
      Math.round(cell * 2.6) +
      'px "Rubik Mono One", "Arial Black", sans-serif';
    ctx.fillText("STRATUM " + run.level + " CLEARED", cw / 2, ch * 0.47);
    ctx.fillStyle = "rgba(201,162,75," + a.toFixed(2) + ")";
    ctx.font =
      "700 " + Math.round(cell * 1.3) + 'px "IBM Plex Mono", monospace';
    ctx.fillText(
      "+" + run.lastBonus + " LITRE BONUS — NEXT STRATUM OPENING",
      cw / 2,
      ch * 0.55,
    );
    ctx.textAlign = "left";
  }

  /* impact flash */
  if (run.flash > 0) {
    ctx.fillStyle = "rgba(255,236,190," + (run.flash * 0.5).toFixed(2) + ")";
    ctx.fillRect(0, 0, cw, ch);
  }
}

/* ================= canvas sizing + main loop ================= */
function resize() {
  var r = cv.getBoundingClientRect();
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  cw = Math.max(1, r.width);
  ch = Math.max(1, r.height);
  cv.width = Math.round(cw * dpr);
  cv.height = Math.round(ch * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cell = Math.min(cw / GW, ch / GH);
  ox = (cw - GW * cell) / 2;
  oy = (ch - GH * cell) / 2;
}
window.addEventListener("resize", resize);

var last = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  var dt = (ts - last) / 1000;
  last = ts;
  if (!(dt > 0)) dt = 0.016;
  if (dt > 0.05) dt = 0.05;
  if (state === "playing") {
    update(dt);
    syncHud();
  } else if (state === "menu") {
    menuUpdate(dt);
    Snd.setBed(0.0001);
  }
  render();
}

resize();
syncHud();
syncDiffButtons();
syncSound();
setState("menu");
requestAnimationFrame(frame);
