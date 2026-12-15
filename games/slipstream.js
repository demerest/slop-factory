/* SLOP FACTORY — SLIPSTREAM: midnight rain circuit racer.
   Replace-the-stub build: hold-to-drive momentum racing on a freshly
   generated circuit, 4 AI rivals on the same physics, handbrake instant
   stop, rain/headlight renderer, rain-bed + engine-noise sound character.
   Plumbing contract intact: P pause · R restart · M mute · best + mute in
   localStorage · procedural WebAudio only · works from file://. */
"use strict";

/* ================= storage ================= */
var PREFIX = "slipstream";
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

var best = load(PREFIX + ".best", null); /* fastest full-race time, seconds */
var muted = load(PREFIX + ".muted", false) === true;

/* ================= tuning ================= */
var LAPS = 3,
  RIVALS = 4,
  M = 256 /* centre-line nodes (uniform arc length) */,
  HW = 52; /* track half-width */
var ACC = 640,
  VMAX = 365;
var DRAG_HOLD = 0.5,
  DRAG_COAST = 1.3,
  DRAG_OFF = 2.3;
var RIVAL_COLS = ["#5ad1e6", "#ffb454", "#9dff6a", "#b78cff"];
var PLAYER_COL = "#ff5f8f";

/* ================= sound (procedural only — no audio files) ================= */
var Snd = {
  ctx: null,
  master: null,
  noise: null,
  eO1: null,
  eO2: null,
  eLp: null,
  eG: null,
  unlock: function () {
    if (this.ctx) {
      if (this.ctx.state === "suspended") this.ctx.resume();
      return;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch (e) {
      return;
    }
    this.master = this.ctx.createGain();
    this.master.gain.value = muted ? 0 : 0.55;
    this.master.connect(this.ctx.destination);
    /* shared 2s white-noise buffer for rain, spray, crashes, thunder */
    var len = Math.floor(this.ctx.sampleRate * 2);
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    var d = this.noise.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.rainBed();
    this.engineSetup();
  },
  /* steady rain hiss: looping noise, highpassed and softened, slow gusts */
  rainBed: function () {
    var c = this.ctx,
      t = c.currentTime;
    var s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    var hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 460;
    var lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 5200;
    var g = c.createGain();
    g.gain.value = 0.05;
    var lfo = c.createOscillator();
    lfo.frequency.value = 0.09;
    var lg = c.createGain();
    lg.gain.value = 0.018;
    lfo.connect(lg);
    lg.connect(g.gain);
    s.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    s.start(t);
    lfo.start(t);
  },
  /* player engine: two detuned saws through a speed-tracking lowpass */
  engineSetup: function () {
    var c = this.ctx,
      t = c.currentTime;
    this.eO1 = c.createOscillator();
    this.eO1.type = "sawtooth";
    this.eO1.frequency.value = 56;
    this.eO2 = c.createOscillator();
    this.eO2.type = "square";
    this.eO2.frequency.value = 58;
    this.eLp = c.createBiquadFilter();
    this.eLp.type = "lowpass";
    this.eLp.frequency.value = 240;
    this.eLp.Q.value = 1.4;
    this.eG = c.createGain();
    this.eG.gain.value = 0;
    this.eO1.connect(this.eLp);
    this.eO2.connect(this.eLp);
    this.eLp.connect(this.eG);
    this.eG.connect(this.master);
    this.eO1.start(t);
    this.eO2.start(t);
  },
  engine: function (spN, on) {
    if (!this.ctx || !this.eG) return;
    var t = this.ctx.currentTime;
    var f = 56 + spN * 152;
    this.eO1.frequency.setTargetAtTime(f, t, 0.06);
    this.eO2.frequency.setTargetAtTime(f * 1.02 + 2, t, 0.06);
    this.eLp.frequency.setTargetAtTime(240 + spN * 1400, t, 0.08);
    this.eG.gain.setTargetAtTime(on ? 0.028 + spN * 0.05 : 0, t, 0.09);
  },
  setMuted: function (m) {
    muted = m;
    store(PREFIX + ".muted", m);
    if (this.master)
      this.master.gain.setTargetAtTime(
        m ? 0 : 0.55,
        this.ctx.currentTime,
        0.03,
      );
  },
  tone: function (f, f2, dur, vol, type, when) {
    if (!this.ctx || muted) return;
    var c = this.ctx,
      t = c.currentTime + (when || 0);
    var o = c.createOscillator(),
      g = c.createGain();
    o.type = type || "square";
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.03);
  },
  nz: function (dur, vol, f0, f1, q, type, when) {
    if (!this.ctx || muted || !this.noise) return;
    var c = this.ctx,
      t = c.currentTime + (when || 0);
    var s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    s.playbackRate.value = 0.85 + Math.random() * 0.3;
    var f = c.createBiquadFilter();
    f.type = type || "lowpass";
    f.Q.value = q || 0.8;
    f.frequency.setValueAtTime(f0, t);
    if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.master);
    s.start(t, Math.random());
    s.stop(t + dur + 0.05);
  },
  beep: function () {
    this.tone(430, 430, 0.09, 0.07, "square");
  },
  go: function () {
    this.tone(880, 1290, 0.32, 0.09, "square");
    this.nz(0.22, 0.18, 900, 300, 0.8);
  },
  lap: function () {
    this.tone(660, 990, 0.12, 0.06, "triangle");
    this.tone(990, 1320, 0.14, 0.05, "triangle", 0.1);
  },
  blip: function () {
    this.tone(1180, 1180, 0.05, 0.03, "sine");
  },
  skid: function () {
    this.nz(0.3, 0.22, 2600, 650, 1.6, "bandpass");
    this.tone(1750, 880, 0.24, 0.03, "sawtooth");
  },
  crash: function () {
    this.nz(0.28, 0.45, 480, 110, 0.8);
    this.tone(92, 44, 0.3, 0.22, "sawtooth");
    this.tone(180, 120, 0.1, 0.06, "square");
  },
  thunder: function (when) {
    this.nz(1.8, 0.4, 260, 55, 0.7, "lowpass", when);
    this.tone(58, 30, 1.6, 0.2, "sine", when);
  },
  finish: function (won) {
    if (won) {
      var ns = [523, 659, 784, 1046];
      for (var i = 0; i < ns.length; i++)
        this.tone(ns[i], ns[i], 0.2, 0.07, "triangle", i * 0.09);
      this.nz(0.5, 0.14, 1200, 300, 0.8, "lowpass", 0.36);
    } else {
      this.tone(440, 330, 0.22, 0.06, "triangle");
      this.tone(330, 262, 0.3, 0.06, "triangle", 0.18);
    }
  },
};

/* ================= helpers ================= */
function $(id) {
  return document.getElementById(id);
}
function clamp(v, a, b) {
  return v < a ? a : v > b ? b : v;
}
function mod(i, m) {
  return ((i % m) + m) % m;
}
function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}
function fmt(t) {
  if (t === null || t === undefined) return "–";
  var m = Math.floor(t / 60),
    s = Math.floor(t % 60),
    d = Math.floor((t * 10) % 10);
  return m + ":" + (s < 10 ? "0" : "") + s + "." + d;
}
function ord(n) {
  return n === 1 ? "1ST" : n === 2 ? "2ND" : n === 3 ? "3RD" : n + "TH";
}
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/* ================= track generation ================= */
var track = null; /* {pts,tan,nrm,perim,spacing,bbox} */

function genTrack() {
  var n = 10 + ((Math.random() * 4) | 0);
  var R0 = 700 + Math.random() * 150;
  var cp = [];
  for (var i = 0; i < n; i++) {
    var a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * (Math.PI / n) * 0.7;
    var r = R0 * (0.62 + Math.random() * 0.44);
    cp.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  /* closed Catmull-Rom through the control points */
  var dense = [],
    SEG = 26;
  for (i = 0; i < n; i++) {
    var p0 = cp[(i - 1 + n) % n],
      p1 = cp[i],
      p2 = cp[(i + 1) % n],
      p3 = cp[(i + 2) % n];
    for (var j = 0; j < SEG; j++) {
      var t = j / SEG,
        t2 = t * t,
        t3 = t2 * t;
      dense.push({
        x:
          0.5 *
          (2 * p1.x +
            (-p0.x + p2.x) * t +
            (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
            (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y:
          0.5 *
          (2 * p1.y +
            (-p0.y + p2.y) * t +
            (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
            (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  /* resample to M points of equal arc length */
  var tot = 0,
    lens = [0];
  for (i = 0; i < dense.length; i++) {
    var q = dense[(i + 1) % dense.length];
    tot += Math.hypot(q.x - dense[i].x, q.y - dense[i].y);
    lens.push(tot);
  }
  var pts = [],
    li = 0;
  for (i = 0; i < M; i++) {
    var target = (i / M) * tot;
    while (li + 1 < lens.length - 1 && lens[li + 1] < target) li++;
    var segLen = lens[li + 1] - lens[li] || 1;
    var f = (target - lens[li]) / segLen;
    var a2 = dense[li],
      b2 = dense[(li + 1) % dense.length];
    pts.push({ x: a2.x + (b2.x - a2.x) * f, y: a2.y + (b2.y - a2.y) * f });
  }
  var tan = [],
    nrm = [];
  for (i = 0; i < M; i++) {
    var p = pts[mod(i + 1, M)],
      o = pts[mod(i - 1, M)];
    var dx = p.x - o.x,
      dy = p.y - o.y,
      l = Math.hypot(dx, dy) || 1;
    tan.push({ x: dx / l, y: dy / l });
    nrm.push({ x: -dy / l, y: dx / l });
  }
  var minx = 1e9,
    miny = 1e9,
    maxx = -1e9,
    maxy = -1e9;
  for (i = 0; i < M; i++) {
    minx = Math.min(minx, pts[i].x);
    maxx = Math.max(maxx, pts[i].x);
    miny = Math.min(miny, pts[i].y);
    maxy = Math.max(maxy, pts[i].y);
  }
  track = {
    pts: pts,
    tan: tan,
    nrm: nrm,
    perim: tot,
    spacing: tot / M,
    bbox: { minx: minx, miny: miny, maxx: maxx, maxy: maxy },
  };
  buildScenery();
}

function pointAt(i) {
  return track.pts[mod(i, M)];
}
function nearestNode(x, y, hint) {
  var bestI = 0,
    bestD = 1e18;
  var lo, hi;
  if (hint === null || hint === undefined) {
    lo = 0;
    hi = M - 1;
  } else {
    lo = hint - 16;
    hi = hint + 16;
  }
  for (var i = lo; i <= hi; i++) {
    var p = pointAt(i);
    var d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < bestD) {
      bestD = d;
      bestI = mod(i, M);
    }
  }
  return bestI;
}

/* scenery: ground speckles + puddles, regenerated with every circuit */
var speckles = [],
  puddles = [];
function buildScenery() {
  speckles = [];
  puddles = [];
  var b = track.bbox,
    pad = 300;
  for (var i = 0; i < 260; i++) {
    speckles.push({
      x: b.minx - pad + Math.random() * (b.maxx - b.minx + pad * 2),
      y: b.miny - pad + Math.random() * (b.maxy - b.miny + pad * 2),
      r: 1 + Math.random() * 2.4,
      a: 0.02 + Math.random() * 0.04,
    });
  }
  for (i = 0; i < 40; i++) {
    var ni = (Math.random() * M) | 0;
    var p = pointAt(ni),
      nr = track.nrm[ni];
    var lat = (Math.random() * 2 - 1) * HW * 1.7;
    puddles.push({
      x: p.x + nr.x * lat,
      y: p.y + nr.y * lat,
      rx: 12 + Math.random() * 30,
      ry: 4 + Math.random() * 9,
      rot: Math.random() * Math.PI,
    });
  }
}

/* ================= cars + race state ================= */
var cars = [],
  parts = [],
  skids = [],
  rain = [];
var run = null;
var cam = { x: 0, y: 0 };
var zoom = 1;

function makeCar(isPlayer, col) {
  return {
    isPlayer: isPlayer,
    col: col,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    ang: 0,
    node: 0,
    lapDist: 0,
    lapDone: 0,
    halfDone: 0,
    off: false,
    finished: false,
    finishTime: 0,
    skill: 1,
    skillBase: 1,
    vmax: VMAX,
    hold: false,
    tx: 0,
    ty: 0,
    stuck: 0,
    ai: { t: 0, aim: 0, bias: 0 },
  };
}

function startRun() {
  genTrack();
  cars = [];
  parts = [];
  skids = [];
  for (var i = 0; i < RIVALS; i++) {
    var c = makeCar(false, RIVAL_COLS[i]);
    c.vmax = 332 + Math.random() * 28;
    c.skillBase = 0.93 + Math.random() * 0.11;
    c.ai.bias = (8 + Math.random() * 20) * (Math.random() < 0.5 ? -1 : 1);
    cars.push(c);
  }
  cars.push(makeCar(true, PLAYER_COL));
  cars[RIVALS].vmax = VMAX;
  /* grid: staggered behind the start line, player last */
  for (i = 0; i < cars.length; i++) {
    var car = cars[i];
    var back = (i + 1) * 46;
    var idx = mod(-Math.round(back / track.spacing), M);
    var p = pointAt(idx);
    var side = i % 2 === 0 ? 1 : -1;
    car.x = p.x + track.nrm[idx].x * 20 * side;
    car.y = p.y + track.nrm[idx].y * 20 * side;
    car.ang = Math.atan2(track.tan[idx].y, track.tan[idx].x);
    car.node = idx;
    car.lapDist = -back;
  }
  cam.x = cars[RIVALS].x;
  cam.y = cars[RIVALS].y;
  run = {
    count: 3.0,
    goT: 0,
    time: 0,
    shake: 0,
    freeze: 0,
    brakeCd: 0,
    crashCd: 0,
    flash: 0,
    flashNext: 4 + Math.random() * 6,
    splashAcc: 0,
    record: false,
    t: 0,
  };
  placeRain();
  setState("playing");
  syncHud();
}

function placeRain() {
  rain = [];
  for (var i = 0; i < 120; i++)
    rain.push({
      x: Math.random() * cw,
      y: Math.random() * ch,
      l: 8 + Math.random() * 12,
      s: 700 + Math.random() * 420,
      w: -90 - Math.random() * 90,
    });
}

/* ================= physics ================= */
function stepCar(c, dt) {
  var vmax = c.vmax * c.skill * (c.off ? 0.5 : 1);
  var drag = (c.hold ? DRAG_HOLD : DRAG_COAST) + (c.off ? DRAG_OFF : 0);
  if (c.finished) drag += 3;
  if (c.hold && !c.finished) {
    var dx = c.tx - c.x,
      dy = c.ty - c.y;
    var d = Math.hypot(dx, dy);
    if (d > 4) {
      var a = ACC * c.skill * Math.min(1, d / 90);
      c.vx += (dx / d) * a * dt;
      c.vy += (dy / d) * a * dt;
    }
  }
  var f = Math.max(0, 1 - drag * dt);
  c.vx *= f;
  c.vy *= f;
  var sp = Math.hypot(c.vx, c.vy);
  if (sp > vmax) {
    c.vx *= vmax / sp;
    c.vy *= vmax / sp;
    sp = vmax;
  }
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  if (sp > 26) {
    var want = Math.atan2(c.vy, c.vx);
    c.ang += wrapAngle(want - c.ang) * (1 - Math.exp(-9 * dt));
  }
  return sp;
}

function updateProgress(c) {
  var ni = nearestNode(c.x, c.y, c.node);
  var d = ni - c.node;
  if (d > M / 2) d -= M;
  if (d < -M / 2) d += M;
  c.node = ni;
  c.lapDist += d * track.spacing;
  var p = pointAt(ni),
    nr = track.nrm[ni];
  c.off = Math.abs((c.x - p.x) * nr.x + (c.y - p.y) * nr.y) > HW + 4;
}

function aiThink(c, dt) {
  var sp = Math.hypot(c.vx, c.vy);
  c.ai.t -= dt;
  if (c.ai.t <= 0) {
    c.ai.t = 0.1 + Math.random() * 0.12;
    if (c.stuck > 1.6) {
      /* shaken loose: aim straight down the track ahead */
      c.stuck = 0;
      c.ai.aim = c.node + 3;
    } else {
      var look = Math.round(clamp(4 + sp / 42, 4, 15));
      c.ai.aim = c.node + look;
    }
    var ai = mod(c.ai.aim, M);
    var p = pointAt(c.ai.aim);
    c.tx = p.x + track.nrm[ai].x * c.ai.bias;
    c.ty = p.y + track.nrm[ai].y * c.ai.bias;
    /* gentle rubber-band so the pack stays a race, not a procession */
    var gap = cars[RIVALS].lapDist - c.lapDist;
    c.skill = c.skillBase + (gap > 800 ? 0.06 : gap < -800 ? -0.05 : 0);
  }
  if (sp < 22 && run.count <= 0 && !c.finished) c.stuck += dt;
  else c.stuck = 0;
  /* same controls as the player: release to scrub speed into corners */
  c.hold = true;
  if (sp > 60) {
    var diff = Math.abs(
      wrapAngle(Math.atan2(c.vy, c.vx) - Math.atan2(c.ty - c.y, c.tx - c.x)),
    );
    if (diff > 1.05 && sp > c.vmax * c.skill * 0.45) c.hold = false;
  }
}

function collide() {
  for (var i = 0; i < cars.length; i++)
    for (var j = i + 1; j < cars.length; j++) {
      var a = cars[i],
        b = cars[j];
      var dx = b.x - a.x,
        dy = b.y - a.y;
      var d = Math.hypot(dx, dy);
      if (d <= 0 || d >= 27) continue;
      var nx = dx / d,
        ny = dy / d,
        push = (27 - d) / 2;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;
      var rvn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (rvn < 0) {
        var imp = -rvn * 0.55;
        a.vx -= nx * imp;
        a.vy -= ny * imp;
        b.vx += nx * imp;
        b.vy += ny * imp;
        if (-rvn > 130 && run.crashCd <= 0) {
          run.crashCd = 0.25;
          run.shake = Math.max(run.shake, 8);
          Snd.crash();
          for (var k = 0; k < 7; k++)
            spawnPart(
              (a.x + b.x) / 2,
              (a.y + b.y) / 2,
              "spark",
              [255, 210, 120],
              (Math.random() - 0.5) * 320,
              (Math.random() - 0.5) * 320,
              0.3,
            );
        }
      }
    }
}

function handbrake() {
  if (
    state !== "playing" ||
    !run ||
    run.count > 0 ||
    run.freeze > 0 ||
    run.brakeCd > 0
  )
    return;
  var c = cars[RIVALS];
  var sp = Math.hypot(c.vx, c.vy);
  if (sp < 40) return;
  c.vx = 0;
  c.vy = 0;
  run.brakeCd = 0.4;
  run.freeze = 0.07;
  run.shake = Math.max(run.shake, 6);
  Snd.skid();
  var bx = c.x - Math.cos(c.ang) * 10,
    by = c.y - Math.sin(c.ang) * 10;
  for (var i = 0; i < 9; i++)
    spawnPart(
      bx + (Math.random() - 0.5) * 14,
      by + (Math.random() - 0.5) * 14,
      "smoke",
      [170, 185, 205],
      (Math.random() - 0.5) * 60,
      (Math.random() - 0.5) * 60,
      0.5 + Math.random() * 0.3,
    );
  addSkid(bx, by, c.ang, 0.8);
}

/* ================= particles + skids ================= */
function spawnPart(x, y, kind, col, vx, vy, life) {
  if (parts.length > 450) return;
  parts.push({
    x: x,
    y: y,
    kind: kind,
    col: col,
    vx: vx,
    vy: vy,
    r: kind === "smoke" ? 4 + Math.random() * 4 : 1.4 + Math.random() * 1.8,
    life: life,
    max: life,
  });
}
function addSkid(x, y, a, al) {
  if (skids.length > 560) skids.splice(0, 40);
  skids.push({ x: x, y: y, a: a, al: al });
}
function updateParts(dt) {
  for (var i = parts.length - 1; i >= 0; i--) {
    var p = parts[i];
    p.life -= dt;
    if (p.life <= 0) {
      parts.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === "smoke") {
      p.r += 26 * dt;
      p.vx *= 1 - 2 * dt;
      p.vy *= 1 - 2 * dt;
    } else if (p.kind === "spark") {
      p.vy += 240 * dt;
    }
  }
  for (i = skids.length - 1; i >= 0; i--) {
    skids[i].al -= dt * 0.22;
    if (skids[i].al <= 0) skids.splice(i, 1);
  }
}

/* ================= race flow ================= */
function carPosition(c) {
  var pos = 1;
  for (var i = 0; i < cars.length; i++)
    if (i !== RIVALS && cars[i].lapDist > c.lapDist) pos++;
  return pos;
}

function endRun() {
  var c = cars[RIVALS];
  c.finished = true;
  c.finishTime = run.time;
  var pos = carPosition(c);
  run.record = false;
  if (best === null || run.time < best) {
    best = run.time;
    store(PREFIX + ".best", best);
    run.record = true;
  }
  $("rHead").textContent = pos === 1 ? "RACE WON" : "FINISHED · " + ord(pos);
  $("rTime").textContent = fmt(run.time);
  $("rBest").textContent = fmt(best);
  $("rRecord").hidden = !run.record;
  setState("dead");
  Snd.finish(pos === 1);
  run.shake = Math.max(run.shake, pos === 1 ? 10 : 5);
}

function update(dt) {
  run.t += dt;
  if (run.freeze > 0) {
    run.freeze -= dt;
    return;
  }
  if (run.count > 0) {
    var prev = Math.ceil(run.count);
    run.count -= dt;
    if (Math.ceil(run.count) !== prev && run.count > 0) Snd.beep();
    if (run.count <= 0) {
      run.count = 0;
      run.goT = 0.8;
      Snd.go();
    }
  } else run.time += dt;
  if (run.goT > 0) run.goT -= dt;
  run.brakeCd -= dt;
  run.crashCd -= dt;
  run.shake *= Math.exp(-6 * dt);
  run.flashNext -= dt;
  if (run.flashNext <= 0) {
    run.flash = 0.34;
    run.flashNext = 5 + Math.random() * 10;
    Snd.thunder(0.35 + Math.random() * 1.1);
  }
  run.flash = Math.max(0, run.flash - dt * 1.5);

  var locked = run.count > 0;
  for (var i = 0; i < cars.length; i++) {
    var c = cars[i];
    if (c.isPlayer) {
      c.hold = pointerDown && !locked;
      c.tx = steerWX;
      c.ty = steerWY;
    } else if (!c.finished) {
      aiThink(c, dt);
      if (locked) c.hold = false; /* nobody jumps the gun on the grid */
    } else c.hold = false;
    var sp = stepCar(c, dt);
    updateProgress(c);
    /* tyre feedback: spray on the wet, mud off it, skids when sideways */
    if (!locked && sp > 190 && !c.off && Math.random() < dt * 26) {
      var bx = c.x - Math.cos(c.ang) * 13,
        by = c.y - Math.sin(c.ang) * 13;
      spawnPart(
        bx + (Math.random() - 0.5) * 12,
        by + (Math.random() - 0.5) * 12,
        "dot",
        [190, 215, 240],
        -Math.cos(c.ang) * (50 + Math.random() * 70) +
          (Math.random() - 0.5) * 40,
        -Math.sin(c.ang) * (50 + Math.random() * 70) +
          (Math.random() - 0.5) * 40,
        0.35 + Math.random() * 0.2,
      );
    }
    if (!locked && c.off && sp > 110 && Math.random() < dt * 20) {
      spawnPart(
        c.x + (Math.random() - 0.5) * 16,
        c.y + (Math.random() - 0.5) * 16,
        "dot",
        [96, 82, 58],
        (Math.random() - 0.5) * 90,
        (Math.random() - 0.5) * 90,
        0.4,
      );
    }
    if (
      !locked &&
      sp > 160 &&
      Math.abs(wrapAngle(Math.atan2(c.vy, c.vx) - c.ang)) > 0.45
    )
      addSkid(c.x, c.y, c.ang, 0.5);
    /* laps + finish */
    var done = Math.floor(Math.max(0, c.lapDist) / track.perim);
    if (done > c.lapDone) {
      c.lapDone = done;
      if (c.isPlayer) {
        if (done >= LAPS) endRun();
        else Snd.lap();
      } else if (done >= LAPS && !c.finished) {
        c.finished = true;
        c.finishTime = run.time;
      }
    }
    if (
      c.isPlayer &&
      !c.finished &&
      c.lapDist > (c.halfDone + 0.5) * track.perim
    ) {
      c.halfDone++;
      Snd.blip();
    }
  }
  collide();
  updateParts(dt);

  /* rain splashes on the ground around the camera */
  run.splashAcc += dt * 22;
  while (run.splashAcc >= 1) {
    run.splashAcc -= 1;
    var hw = cw / (2 * zoom) + 40,
      hh = ch / (2 * zoom) + 40;
    spawnPart(
      cam.x + (Math.random() * 2 - 1) * hw,
      cam.y + (Math.random() * 2 - 1) * hh,
      "ring",
      [170, 200, 235],
      0,
      0,
      0.28,
    );
  }

  /* camera: follow with a little lead into the direction of travel */
  var pc = cars[RIVALS];
  var k = 1 - Math.exp(-4.5 * dt);
  cam.x += (pc.x + pc.vx * 0.3 - cam.x) * k;
  cam.y += (pc.y + pc.vy * 0.3 - cam.y) * k;

  var spN = clamp(Math.hypot(pc.vx, pc.vy) / pc.vmax, 0, 1);
  if (locked) spN = 0.3 + 0.22 * Math.sin(run.t * 22); /* revving on the grid */
  Snd.engine(spN, state === "playing");
  syncHud();
}

/* ================= dom + state machine ================= */
var state = "menu";
var cw = 300,
  ch = 300;
var cv = $("game"),
  ctx = cv.getContext("2d");

function setState(s) {
  state = s;
  document.body.setAttribute("data-state", s);
  if (s === "paused") {
    $("dLap").textContent = lapLabel();
    $("dTime").textContent = fmt(run ? run.time : 0);
  }
  if (s !== "playing" && Snd.eG) Snd.engine(0, false);
}

function lapLabel() {
  if (!run || !track) return "–";
  var done = Math.floor(Math.max(0, cars[RIVALS].lapDist) / track.perim);
  return Math.min(done + 1, LAPS) + "/" + LAPS;
}

function syncHud() {
  if (!run || !track) return;
  $("lapVal").textContent = lapLabel();
  $("posVal").textContent = ord(carPosition(cars[RIVALS]));
  $("timeVal").textContent = fmt(run.time);
  $("bestVal").textContent = fmt(best);
}

function syncSound() {
  $("btnSound").setAttribute("data-on", muted ? "false" : "true");
  $("btnSound").setAttribute(
    "aria-label",
    muted ? "Unmute sound" : "Mute sound",
  );
}

function togglePause() {
  if (state === "playing") setState("paused");
  else if (state === "paused") setState("playing");
}

/* ================= input ================= */
var pointerDown = false,
  steerId = null,
  steerWX = 0,
  steerWY = 0;

function screenToWorld(sx, sy) {
  return { x: (sx - cw / 2) / zoom + cam.x, y: (sy - ch / 2) / zoom + cam.y };
}
function updateSteer(ev) {
  var r = cv.getBoundingClientRect();
  var w = screenToWorld(ev.clientX - r.left, ev.clientY - r.top);
  steerWX = w.x;
  steerWY = w.y;
}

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
  if (k === " ") {
    ev.preventDefault();
    Snd.unlock();
    if (state === "playing") handbrake();
    else if (state === "menu" || state === "dead") startRun();
  }
});

cv.addEventListener("pointerdown", function (ev) {
  ev.preventDefault();
  Snd.unlock();
  if (state === "menu" || state === "dead") {
    startRun();
    return;
  }
  if (steerId !== null) return;
  steerId = ev.pointerId;
  pointerDown = true;
  try {
    cv.setPointerCapture(ev.pointerId);
  } catch (e) {}
  updateSteer(ev);
});
window.addEventListener("pointermove", function (ev) {
  if (!pointerDown || ev.pointerId !== steerId) return;
  updateSteer(ev);
});
function endSteer(ev) {
  if (ev.pointerId === steerId) {
    pointerDown = false;
    steerId = null;
  }
}
window.addEventListener("pointerup", endSteer);
window.addEventListener("pointercancel", endSteer);
cv.addEventListener("contextmenu", function (ev) {
  ev.preventDefault();
});

$("btnBrake").addEventListener("pointerdown", function (ev) {
  ev.preventDefault();
  ev.stopPropagation();
  Snd.unlock();
  handbrake();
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
$("btnPRestart").addEventListener("click", function () {
  Snd.unlock();
  startRun();
});
$("btnAgain").addEventListener("click", function () {
  Snd.unlock();
  startRun();
});
document.addEventListener("visibilitychange", function () {
  if (document.hidden && state === "playing") setState("paused");
});

/* ================= rendering ================= */
function tracePath() {
  ctx.beginPath();
  ctx.moveTo(track.pts[0].x, track.pts[0].y);
  for (var i = 1; i < M; i++) ctx.lineTo(track.pts[i].x, track.pts[i].y);
  ctx.closePath();
}

function inView(x, y, pad) {
  var hw = cw / (2 * zoom) + pad,
    hh = ch / (2 * zoom) + pad;
  return Math.abs(x - cam.x) < hw && Math.abs(y - cam.y) < hh;
}

function drawWorld() {
  /* ground */
  ctx.fillStyle = "#0a0d13";
  var b = track.bbox;
  ctx.fillRect(
    b.minx - 400,
    b.miny - 400,
    b.maxx - b.minx + 800,
    b.maxy - b.miny + 800,
  );
  var i;
  for (i = 0; i < speckles.length; i++) {
    var s = speckles[i];
    if (!inView(s.x, s.y, 20)) continue;
    ctx.fillStyle = "rgba(190,210,235," + s.a + ")";
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  /* puddles */
  for (i = 0; i < puddles.length; i++) {
    var p = puddles[i];
    if (!inView(p.x, p.y, 60)) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = "rgba(105,140,190,.07)";
    ctx.beginPath();
    ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(160,195,235,.06)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
  /* track ribbon */
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  tracePath();
  ctx.strokeStyle = "#232d3b";
  ctx.lineWidth = HW * 2 + 16;
  ctx.stroke();
  tracePath();
  ctx.strokeStyle = "#151b24";
  ctx.lineWidth = HW * 2;
  ctx.stroke();
  tracePath();
  ctx.strokeStyle = "rgba(120,160,210,.05)";
  ctx.lineWidth = HW * 1.1;
  ctx.stroke();
  tracePath();
  ctx.setLineDash([24, 30]);
  ctx.strokeStyle = "rgba(214,228,244,.14)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
  /* start/finish: checker across the road at node 0 */
  var sp0 = pointAt(0),
    tn = track.tan[0];
  ctx.save();
  ctx.translate(sp0.x, sp0.y);
  ctx.rotate(Math.atan2(tn.y, tn.x));
  for (i = 0; i < 8; i++)
    for (var row = 0; row < 2; row++) {
      ctx.fillStyle = (i + row) % 2 === 0 ? "#dce6f2" : "#141a26";
      ctx.fillRect(-7 + row * 7, -HW + (i * HW * 2) / 8, 7, (HW * 2) / 8);
    }
  ctx.restore();
  /* skid marks */
  ctx.lineWidth = 5;
  for (i = 0; i < skids.length; i++) {
    var sk = skids[i];
    if (!inView(sk.x, sk.y, 30)) continue;
    ctx.strokeStyle = "rgba(8,10,14," + sk.al * 0.55 + ")";
    ctx.beginPath();
    ctx.moveTo(sk.x - Math.cos(sk.a) * 7, sk.y - Math.sin(sk.a) * 7);
    ctx.lineTo(sk.x + Math.cos(sk.a) * 7, sk.y + Math.sin(sk.a) * 7);
    ctx.stroke();
  }
  /* particles */
  for (i = 0; i < parts.length; i++) {
    var pt = parts[i];
    if (!inView(pt.x, pt.y, 30)) continue;
    var a = pt.life / pt.max;
    if (pt.kind === "ring") {
      ctx.strokeStyle = "rgba(" + pt.col.join(",") + "," + a * 0.35 + ")";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, (1 - a) * 5 + 1, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pt.kind === "smoke") {
      ctx.fillStyle = "rgba(" + pt.col.join(",") + "," + a * 0.16 + ")";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === "spark") {
      ctx.strokeStyle = "rgba(" + pt.col.join(",") + "," + a + ")";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x - pt.vx * 0.03, pt.y - pt.vy * 0.03);
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(" + pt.col.join(",") + "," + a * 0.6 + ")";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  /* cars */
  for (i = 0; i < cars.length; i++) drawCar(cars[i]);
}

function drawCar(c) {
  var sp = Math.hypot(c.vx, c.vy);
  ctx.save();
  ctx.translate(c.x, c.y);
  /* headlight cone (additive warm wedge) */
  ctx.save();
  ctx.rotate(c.ang);
  ctx.globalCompositeOperation = "lighter";
  var g = ctx.createLinearGradient(10, 0, 175, 0);
  g.addColorStop(0, "rgba(255,231,190,.15)");
  g.addColorStop(1, "rgba(255,231,190,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(10, -6);
  ctx.lineTo(175, -42);
  ctx.lineTo(175, 42);
  ctx.lineTo(10, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  /* shadow */
  ctx.fillStyle = "rgba(0,0,0,.4)";
  ctx.beginPath();
  ctx.ellipse(2, 4, 15, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  /* player marker ring */
  if (c.isPlayer) {
    ctx.strokeStyle =
      "rgba(255,95,143," + (0.22 + 0.1 * Math.sin(run.t * 5)) + ")";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 21 + Math.sin(run.t * 5) * 1.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.rotate(c.ang);
  /* body */
  rr(-14, -7.5, 28, 15, 5);
  ctx.fillStyle = c.col;
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.4)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  /* cabin */
  rr(-3, -5.5, 10, 11, 2.5);
  ctx.fillStyle = "rgba(14,20,30,.9)";
  ctx.fill();
  /* head + tail lights */
  ctx.fillStyle = "#ffe9c4";
  ctx.fillRect(12, -6.5, 2.6, 3);
  ctx.fillRect(12, 3.5, 2.6, 3);
  if (!c.hold && sp > 8) {
    ctx.fillStyle = "rgba(255,70,70,.85)";
    ctx.fillRect(-14.6, -6, 2.2, 3);
    ctx.fillRect(-14.6, 3, 2.2, 3);
  }
  ctx.restore();
}

function drawRainAndFlash(dt) {
  /* screen-space rain */
  var boost = run && run.flash > 0 ? 0.22 : 0;
  ctx.strokeStyle = "rgba(175,205,238," + (0.16 + boost) + ")";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (var i = 0; i < rain.length; i++) {
    var r = rain[i];
    r.x += r.w * dt;
    r.y += r.s * dt;
    if (r.y > ch + 20) {
      r.y = -20;
      r.x = Math.random() * (cw + 200);
    }
    if (r.x < -30) r.x += cw + 60;
    ctx.moveTo(r.x, r.y);
    ctx.lineTo(r.x - r.w * 0.016, r.y - r.l);
  }
  ctx.stroke();
  /* lightning flash */
  if (run && run.flash > 0) {
    ctx.fillStyle =
      "rgba(210,225,245," + Math.sin((run.flash / 0.34) * Math.PI) * 0.28 + ")";
    ctx.fillRect(0, 0, cw, ch);
  }
}

function drawMinimap() {
  var size = clamp(Math.min(cw, ch) * 0.22, 92, 138),
    mx = 12,
    my = ch - size - 12;
  var b = track.bbox;
  var sc = (size - 18) / Math.max(b.maxx - b.minx, b.maxy - b.miny);
  var ox = mx + size / 2 - ((b.minx + b.maxx) / 2) * sc,
    oy = my + size / 2 - ((b.miny + b.maxy) / 2) * sc;
  ctx.fillStyle = "rgba(8,11,16,.62)";
  rr(mx, my, size, size, 8);
  ctx.fill();
  ctx.strokeStyle = "rgba(150,175,205,.22)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  for (var i = 0; i <= M; i += 4) {
    var p = pointAt(i);
    var x = ox + p.x * sc,
      y = oy + p.y * sc;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = "rgba(150,175,205,.5)";
  ctx.lineWidth = 2;
  ctx.stroke();
  var s0 = pointAt(0);
  ctx.fillStyle = "#dce6f2";
  ctx.fillRect(ox + s0.x * sc - 1.5, oy + s0.y * sc - 1.5, 3, 3);
  for (i = 0; i < cars.length; i++) {
    var c = cars[i];
    ctx.fillStyle = c.col;
    ctx.beginPath();
    ctx.arc(
      ox + c.x * sc,
      oy + c.y * sc,
      c.isPlayer ? 3.4 : 2.2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

function drawCountdown() {
  if (!run) return;
  var txt = null,
    col = "#e8a53f";
  if (run.count > 0) txt = String(Math.ceil(run.count));
  else if (run.goT > 0) {
    txt = "GO!";
    col = "#ff5f8f";
  }
  if (!txt) return;
  var pop = run.count > 0 ? 1 + (run.count % 1) * 0.12 : 1 + run.goT * 0.2;
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = Math.round(84 * pop) + "px Bungee, 'Arial Black', sans-serif";
  ctx.lineWidth = 8;
  ctx.strokeStyle = "rgba(6,9,14,.8)";
  ctx.strokeText(txt, cw / 2, ch / 2 - ch * 0.08);
  ctx.fillStyle = col;
  ctx.fillText(txt, cw / 2, ch / 2 - ch * 0.08);
  ctx.restore();
}

function render(dt) {
  ctx.fillStyle = "#0a0d13";
  ctx.fillRect(0, 0, cw, ch);
  if (!track) return;
  var shx = run ? (Math.random() - 0.5) * run.shake : 0,
    shy = run ? (Math.random() - 0.5) * run.shake : 0;
  ctx.save();
  ctx.translate(cw / 2 + shx, ch / 2 + shy);
  ctx.scale(zoom, zoom);
  ctx.translate(-cam.x, -cam.y);
  drawWorld();
  ctx.restore();
  drawRainAndFlash(dt);
  if (state === "playing" || state === "paused") drawMinimap();
  if (state === "playing") drawCountdown();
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
  zoom = clamp(Math.min(cw, ch) / 820, 0.55, 1);
}
window.addEventListener("resize", resize);

var last = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  var dt = (ts - last) / 1000;
  last = ts;
  if (!(dt > 0)) dt = 0.016;
  if (dt > 0.05) dt = 0.05;
  if (state === "playing" && run) update(dt);
  render(state === "playing" ? dt : 0.016);
}

/* ================= boot ================= */
resize();
genTrack();
startRun();
setState("menu");
run.count = 999; /* park the grid scene behind the menu overlay */
syncHud();
syncSound();
requestAnimationFrame(frame);
