/* SLOP FACTORY — GLOWFIN: momentum swimming through a bioluminescent trench.
   Replace-the-stub build: own sound character (deep noise bed, sub-bass kicks,
   pentatonic plankton chimes, glugs), glow-field renderer, breath-as-health.
   Plumbing contract intact: P pause · R restart · M mute · best-per-difficulty
   + mute in localStorage · procedural WebAudio only · works from file://. */
"use strict";

/* ================= storage ================= */
var PREFIX = "glowfin";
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

var diff = load(PREFIX + ".diff", "normal");
var bests = load(PREFIX + ".best", {});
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

var DIFFS = {
  chill: { drain: 2.1, jelly: 0.6, cur: 0.7, gap: 1.22 },
  normal: { drain: 3.1, jelly: 1.0, cur: 1.0, gap: 1.0 },
  brutal: { drain: 4.4, jelly: 1.5, cur: 1.35, gap: 0.84 },
};
function dp() {
  return DIFFS[diff] || DIFFS.normal;
}

/* ================= sound (procedural only — no audio files) ================= */
var Snd = {
  ctx: null,
  master: null,
  noise: null,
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
    /* shared 2s white-noise buffer for every underwater effect */
    var len = Math.floor(this.ctx.sampleRate * 2);
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    var d = this.noise.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.bed();
  },
  /* deep-ocean rumble: looping noise through a lowpass with a slow swell */
  bed: function () {
    var c = this.ctx,
      t = c.currentTime;
    var s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    var lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 150;
    lp.Q.value = 0.6;
    var g = c.createGain();
    g.gain.value = 0.16;
    var lfo = c.createOscillator();
    lfo.frequency.value = 0.06;
    var lg = c.createGain();
    lg.gain.value = 55;
    lfo.connect(lg);
    lg.connect(lp.frequency);
    s.connect(lp);
    lp.connect(g);
    g.connect(this.master);
    s.start(t);
    lfo.start(t);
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
  kick: function () {
    this.tone(105, 30, 0.3, 0.5, "sine");
    this.nz(0.34, 0.3, 750, 160, 0.7);
  },
  stroke: function () {
    this.tone(300 + Math.random() * 220, 760, 0.055, 0.03, "sine");
  },
  plank: function (streak) {
    var f = 470 * Math.pow(1.045, Math.min(streak, 26));
    this.tone(f, f * 1.5, 0.1, 0.07, "triangle");
    if (streak >= 8) this.tone(f * 2, f * 3, 0.14, 0.03, "sine");
  },
  air: function () {
    if (!this.ctx || muted) return;
    var t = this.ctx.currentTime;
    this.nz(0.07, 0.3, 520 + Math.random() * 80, 320, 2.5, "bandpass", 0);
    this.nz(0.07, 0.26, 700 + Math.random() * 90, 430, 2.5, "bandpass", 0.09);
    this.nz(0.07, 0.22, 920 + Math.random() * 100, 560, 2.5, "bandpass", 0.18);
    this.tone(190, 520, 0.3, 0.06, "sine");
  },
  hit: function () {
    this.nz(0.3, 0.5, 320, 90, 0.8);
    this.tone(95, 42, 0.42, 0.3, "sawtooth");
    this.tone(233, 219, 0.16, 0.08, "square");
  },
  scrape: function () {
    this.nz(0.12, 0.16, 1300, 700, 1.4, "bandpass");
  },
  whale: function () {
    this.tone(66, 49, 1.6, 0.05, "sine");
    this.tone(49, 58, 1.3, 0.04, "sine", 1.5);
  },
  alarm: function () {
    this.tone(880, 620, 0.09, 0.04, "sine");
  },
  drown: function () {
    this.tone(170, 34, 1.8, 0.28, "sine");
    this.nz(2.2, 0.16, 480, 55, 0.6);
    for (var i = 0; i < 7; i++)
      this.tone(
        360 + Math.random() * 320,
        880,
        0.09,
        0.035,
        "sine",
        0.15 + i * 0.13,
      );
  },
  dive: function () {
    this.nz(0.3, 0.22, 650, 180, 0.7);
    this.tone(230, 470, 0.16, 0.05, "sine");
  },
};

/* ================= dom + state machine ================= */
function $(id) {
  return document.getElementById(id);
}
var cv = $("game"),
  ctx = cv.getContext("2d");
var state = "menu"; // menu | playing | paused | dead
var cw = 300,
  ch = 300,
  S = 1; // S = scale factor from canvas height
var bgGrad = null,
  vig = null;

function setState(s) {
  state = s;
  document.body.setAttribute("data-state", s);
  syncHud();
}

function syncHud() {
  $("scoreVal").textContent = String(run.score | 0);
  $("bestVal").textContent = String(bestNow());
  $("driftVal").textContent = String((run.maxX / 40) | 0);
  var pct = Math.max(0, Math.min(100, run.breath));
  $("breathFill").style.width = pct + "%";
  $("breathFill").parentNode.setAttribute("data-low", pct < 25 ? "1" : "0");
  $("dScore").textContent = String(run.score | 0);
  $("rScore").textContent = String(run.score | 0);
  $("rDrift").textContent = String((run.maxX / 40) | 0) + " m";
  $("rRecord").hidden = !run.record;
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

/* ================= input ================= */
var keys = {};
var ptr = { id: null, x: 0, y: 0, down: false, t0: 0, x0: 0, y0: 0 };

function evPos(ev) {
  var r = cv.getBoundingClientRect();
  return { x: ev.clientX - r.left, y: ev.clientY - r.top };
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
  if (
    k === "arrowup" ||
    k === "arrowdown" ||
    k === "arrowleft" ||
    k === "arrowright"
  )
    ev.preventDefault();
  keys[k] = true;
  if (k === " ") {
    ev.preventDefault();
    Snd.unlock();
    if (state === "menu" || state === "dead") startRun();
    else if (state === "playing")
      kick(
        run.px + Math.cos(run.face) * 220,
        run.py + Math.sin(run.face) * 220,
      );
  }
});
document.addEventListener("keyup", function (ev) {
  keys[(ev.key || "").toLowerCase()] = false;
});

cv.addEventListener("pointerdown", function (ev) {
  Snd.unlock();
  if (state === "menu" || state === "dead") {
    startRun();
    return;
  }
  if (state !== "playing") return;
  var p = evPos(ev);
  if (ptr.id === null) {
    ptr.id = ev.pointerId;
    ptr.down = true;
    ptr.x = p.x;
    ptr.y = p.y;
    ptr.t0 = performance.now();
    ptr.x0 = p.x;
    ptr.y0 = p.y;
  } else {
    /* second finger = fin-kick at that point */
    kick(run.camX + p.x, p.y);
  }
});
window.addEventListener("pointermove", function (ev) {
  if (ev.pointerId !== ptr.id) return;
  var p = evPos(ev);
  ptr.x = p.x;
  ptr.y = p.y;
});
function ptrEnd(ev) {
  if (ev.pointerId !== ptr.id) return;
  var p = evPos(ev);
  var held = performance.now() - ptr.t0;
  var moved = Math.abs(p.x - ptr.x0) + Math.abs(p.y - ptr.y0);
  ptr.id = null;
  ptr.down = false;
  if (state === "playing" && held < 240 && moved < 16)
    kick(run.camX + p.x, p.y);
}
window.addEventListener("pointerup", ptrEnd);
window.addEventListener("pointercancel", ptrEnd);

function togglePause() {
  if (state === "playing") {
    Snd.tone(520, 520, 0.05, 0.03, "sine");
    setState("paused");
  } else if (state === "paused") setState("playing");
}
function startRun() {
  run = newRun();
  initMotes();
  run.camX = run.px - cw * 0.35;
  run.front = run.px + cw * 0.9;
  setState("playing");
  Snd.dive();
}
function endRun() {
  run.record = saveBest(run.score | 0);
  setState("dead");
}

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

/* ================= game ================= */
var run;
function newRun() {
  return {
    score: 0,
    pts: 0,
    record: false,
    t: 0,
    px: 200,
    py: ch * 0.5,
    vx: 0,
    vy: 0,
    face: 0,
    camX: 0,
    maxX: 0,
    breath: 100,
    kickCd: 0,
    iframes: 0,
    scrapeCd: 0,
    freeze: 0,
    shake: 0,
    flash: 0,
    streak: 0,
    front: 0,
    motes: [],
    plank: [],
    airs: [],
    jellies: [],
    urchins: [],
    parts: [],
    trail: [],
    whale: null,
    whaleT: 9 + Math.random() * 10,
    strokeT: 0,
    blitT: 0,
    alarmT: 0,
  };
}
run = newRun();

/* glow sprites — pre-rendered radial blobs, tinted per use */
var SPR = {};
function makeGlow(name, r, g, b) {
  var c = document.createElement("canvas");
  c.width = c.height = 64;
  var x = c.getContext("2d");
  var gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(" + r + "," + g + "," + b + ",1)");
  gr.addColorStop(0.35, "rgba(" + r + "," + g + "," + b + ",0.5)");
  gr.addColorStop(1, "rgba(" + r + "," + g + "," + b + ",0)");
  x.fillStyle = gr;
  x.fillRect(0, 0, 64, 64);
  SPR[name] = c;
}
makeGlow("green", 70, 255, 161);
makeGlow("mint", 210, 255, 235);
makeGlow("viol", 176, 107, 255);
makeGlow("white", 235, 250, 255);

function spr(name, x, y, size, a) {
  ctx.globalAlpha = a;
  ctx.drawImage(SPR[name], x - size / 2, y - size / 2, size, size);
  ctx.globalAlpha = 1;
}

/* trench corridor + living current field, both pure functions of world x */
function corrAt(wx) {
  var mid =
    0.5 +
    0.15 * Math.sin(wx * 0.00061 + 1.3) +
    0.06 * Math.sin(wx * 0.00173 + 4.1);
  var gap =
    (0.6 - Math.min(0.24, run.maxX / 26000)) *
    dp().gap *
    (1 + 0.1 * Math.sin(wx * 0.00043 + 0.7));
  gap = Math.max(0.3, gap);
  return { top: mid - gap / 2, bot: mid + gap / 2 };
}
function curAt(wx, wyN) {
  var s = (0.7 + Math.min(0.9, run.maxX / 16000)) * dp().cur * S;
  var cx =
    (Math.sin(wyN * 6.3 + wx * 0.0016 + run.t * 0.21) * 0.85 +
      Math.sin(wyN * 13.1 - wx * 0.0009 - run.t * 0.33) * 0.45) *
    95 *
    s;
  var cy = Math.cos(wx * 0.0012 + wyN * 8.7 + run.t * 0.16) * 26 * s;
  return [cx, cy];
}

function initMotes() {
  run.motes.length = 0;
  for (var i = 0; i < 130; i++) {
    run.motes.push({
      wx: run.camX + Math.random() * (cw + 100) - 50,
      wy: Math.random(),
    });
  }
}

function bubbleAt(x, y, n, spread) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2;
    var v = (40 + Math.random() * 140) * S * (spread || 1);
    run.parts.push({
      k: "bubble",
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 30 * S,
      life: 0.5 + Math.random() * 0.6,
      max: 1.1,
      ph: Math.random() * 6.28,
      r: 1.5 + Math.random() * 2.5,
    });
  }
}
function burst(x, y, k, n) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * Math.PI * 2;
    var v = (90 + Math.random() * 240) * S;
    run.parts.push({
      k: k,
      x: x,
      y: y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.3 + Math.random() * 0.4,
      max: 0.7,
      ph: Math.random() * 6.28,
      r: 1.5 + Math.random() * 2.5,
    });
  }
}

function kick(wx, wy) {
  if (state !== "playing" || run.kickCd > 0 || run.breath <= 4) return;
  run.kickCd = 1.15;
  run.breath -= 3;
  var dx = wx - run.px,
    dy = wy - run.py;
  var m = Math.hypot(dx, dy) || 1;
  run.face = Math.atan2(dy, dx);
  run.vx += (dx / m) * 480 * S;
  run.vy += (dy / m) * 440 * S;
  run.freeze = 0.035;
  run.shake = Math.max(run.shake, 5);
  Snd.kick();
  bubbleAt(
    run.px - Math.cos(run.face) * 14 * S,
    run.py - Math.sin(run.face) * 14 * S,
    12,
    1.6,
  );
}

function hurt(dmg, dx, dy) {
  run.breath -= dmg;
  run.streak = 0;
  run.iframes = 1.2;
  run.freeze = 0.12;
  run.shake = 11;
  var m = Math.hypot(dx, dy) || 1;
  run.vx = (-dx / m) * 320 * S;
  run.vy = (-dy / m) * 320 * S;
  Snd.hit();
  burst(run.px, run.py, "ink", 16);
  if (run.breath <= 0) {
    run.breath = 0;
    drown();
  }
}

function drown() {
  Snd.drown();
  bubbleAt(run.px, run.py, 22, 1.2);
  endRun();
}

function spawn() {
  var ahead = run.px + cw * 1.9;
  var c;
  while (run.front < ahead) {
    var wx = run.front;
    var rr = Math.random();
    c = corrAt(wx);
    if (rr < 0.42) {
      var n = 5 + ((Math.random() * 5) | 0);
      var baseY = c.top + 0.1 + Math.random() * (c.bot - c.top - 0.2);
      for (var i = 0; i < n; i++) {
        run.plank.push({
          wx: wx + i * 36 * S,
          wy: baseY + Math.sin(i * 0.9) * 0.05,
          ph: Math.random() * 6.28,
        });
      }
      run.front += n * 36 * S + 140 * S;
    } else if (rr < 0.6) {
      run.airs.push({
        wx: wx,
        wy: c.top + 0.15 + Math.random() * (c.bot - c.top - 0.3),
        ph: Math.random() * 6.28,
      });
      run.front += 300 * S;
    } else if (rr < 0.6 + 0.27 * dp().jelly) {
      run.jellies.push({
        wx: wx,
        wy0: c.top + 0.12 + Math.random() * (c.bot - c.top - 0.24),
        ph: Math.random() * 6.28,
        dr: (Math.random() * 30 - 10) * S,
      });
      run.front += 190 * S;
    } else {
      run.urchins.push({
        wx: wx,
        side: Math.random() < 0.5 ? 0 : 1,
        ph: Math.random() * 6.28,
        py: 0,
      });
      run.front += 230 * S;
    }
  }
}

function update(dt) {
  run.t += dt;
  if (run.freeze > 0) {
    run.freeze -= dt;
    return;
  }
  var d = dp();
  var i, o, dx, dy, r2;

  /* --- steering input → acceleration (continuous, hold-to-sweep) --- */
  var ax = 0,
    ay = 0,
    steering = false;
  var kx =
    (keys["d"] || keys["arrowright"] ? 1 : 0) -
    (keys["a"] || keys["arrowleft"] ? 1 : 0);
  var ky =
    (keys["s"] || keys["arrowdown"] ? 1 : 0) -
    (keys["w"] || keys["arrowup"] ? 1 : 0);
  if (kx || ky) {
    var km = Math.hypot(kx, ky);
    ax = (kx / km) * 1050 * S;
    ay = (ky / km) * 1050 * S;
    steering = true;
    run.face = Math.atan2(ky, kx);
  } else if (ptr.down) {
    var tx = run.camX + ptr.x,
      ty = ptr.y;
    var pdx = tx - run.px,
      pdy = ty - run.py;
    var pd = Math.hypot(pdx, pdy);
    if (pd > 14) {
      var f = Math.min(1, pd / 120);
      ax = (pdx / pd) * 1050 * S * f;
      ay = (pdy / pd) * 1050 * S * f;
      steering = true;
      run.face = Math.atan2(pdy, pdx);
    }
  }

  /* --- momentum physics: thrust + sink + currents + drag --- */
  run.vx += ax * dt;
  run.vy += (ay + 30 * S) * dt;
  var cur = curAt(run.px, run.py / ch);
  run.vx += cur[0] * dt * 1.4;
  run.vy += cur[1] * dt * 1.4;
  var drag = Math.exp(-2.3 * dt);
  run.vx *= drag;
  run.vy *= drag;
  var sp = Math.hypot(run.vx, run.vy);
  var vmax = 430 * S;
  if (sp > vmax) {
    run.vx *= vmax / sp;
    run.vy *= vmax / sp;
    sp = vmax;
  }
  run.px += run.vx * dt;
  run.py += run.vy * dt;
  run.maxX = Math.max(run.maxX, run.px);
  run.camX += (run.px - cw * 0.35 - run.camX) * Math.min(1, dt * 5);

  /* --- trench walls --- */
  run.kickCd -= dt;
  run.iframes -= dt;
  run.scrapeCd -= dt;
  var c = corrAt(run.px),
    wr = 13 * S;
  if (run.py < c.top * ch + wr) {
    run.py = c.top * ch + wr;
    run.vy = Math.abs(run.vy) * 0.35;
    wallHit(run.py);
  } else if (run.py > c.bot * ch - wr) {
    run.py = c.bot * ch - wr;
    run.vy = -Math.abs(run.vy) * 0.35;
    wallHit(run.py);
  }

  /* --- breath: the run's clock and its health --- */
  run.breath -= d.drain * (1 + run.maxX / 12000) * dt;
  if (run.breath < 22) {
    run.alarmT -= dt;
    if (run.alarmT <= 0) {
      run.alarmT = 0.9;
      Snd.alarm();
    }
  }
  if (run.breath <= 0) {
    run.breath = 0;
    drown();
    return;
  }
  run.flash = Math.max(0, run.flash - dt * 2);

  /* --- spawn / cull --- */
  spawn();

  /* --- plankton: score + combo, drifts on the currents --- */
  for (i = run.plank.length - 1; i >= 0; i--) {
    o = run.plank[i];
    var pc = curAt(o.wx, o.wy);
    o.wx += pc[0] * 0.5 * dt;
    o.wy += (pc[1] * 0.5 * dt) / ch + Math.sin(run.t * 1.3 + o.ph) * 0.004 * dt;
    dx = o.wx - run.px;
    dy = o.wy * ch - run.py;
    r2 = 26 * S;
    if (dx * dx + dy * dy < r2 * r2) {
      run.plank.splice(i, 1);
      run.streak++;
      run.pts += 10 * (1 + Math.min(4, (run.streak / 8) | 0));
      Snd.plank(run.streak);
      burst(o.wx, o.wy * ch, "spark", 6);
      continue;
    }
    if (dx < -cw * 0.7) run.plank.splice(i, 1);
  }

  /* --- air pockets: breath refill --- */
  for (i = run.airs.length - 1; i >= 0; i--) {
    o = run.airs[i];
    o.wy -= 0.008 * dt;
    o.wy += Math.sin(run.t + o.ph) * 0.002 * dt;
    dx = o.wx - run.px;
    dy = o.wy * ch - run.py;
    r2 = 30 * S;
    if (dx * dx + dy * dy < r2 * r2) {
      run.airs.splice(i, 1);
      run.breath = Math.min(100, run.breath + 34);
      run.flash = 0.5;
      Snd.air();
      bubbleAt(o.wx, o.wy * ch, 14, 1.3);
      continue;
    }
    if (dx < -cw * 0.7) run.airs.splice(i, 1);
  }

  /* --- jellyfish: the trench does not share --- */
  for (i = run.jellies.length - 1; i >= 0; i--) {
    o = run.jellies[i];
    o.wx += o.dr * dt;
    o.wy = o.wy0 + Math.sin(run.t * 0.9 + o.ph) * 0.045;
    dx = o.wx - run.px;
    dy = o.wy * ch - run.py;
    r2 = 22 * S;
    if (run.iframes <= 0 && dx * dx + dy * dy < r2 * r2) {
      run.jellies.splice(i, 1);
      hurt(16, dx, dy);
      if (state !== "playing") return;
      continue;
    }
    if (dx < -cw * 0.7) run.jellies.splice(i, 1);
  }

  /* --- urchins: welded to the trench walls --- */
  for (i = run.urchins.length - 1; i >= 0; i--) {
    o = run.urchins[i];
    var uc = corrAt(o.wx);
    o.py = o.side ? uc.top * ch + 10 * S : uc.bot * ch - 10 * S;
    dx = o.wx - run.px;
    dy = o.py - run.py;
    r2 = 16 * S;
    if (run.iframes <= 0 && dx * dx + dy * dy < r2 * r2) {
      run.urchins.splice(i, 1);
      hurt(12, dx, dy);
      if (state !== "playing") return;
      continue;
    }
    if (dx < -cw * 0.7) run.urchins.splice(i, 1);
  }

  /* --- whale-shark silhouette crossing the far water --- */
  run.whaleT -= dt;
  if (!run.whale && run.whaleT <= 0) {
    var wdir = Math.random() < 0.5 ? 1 : -1;
    run.whale = {
      x: run.camX + (wdir > 0 ? -cw * 0.7 : cw * 1.7),
      y: 0.15 + Math.random() * 0.6,
      dir: wdir,
      sp: (90 + Math.random() * 60) * S,
    };
    Snd.whale();
    run.whaleT = 16 + Math.random() * 16;
  }
  if (run.whale) {
    run.whale.x += run.whale.dir * run.whale.sp * dt;
    if (run.whale.x < run.camX - cw || run.whale.x > run.camX + cw * 2)
      run.whale = null;
  }

  /* --- current motes: the visible flow field --- */
  for (i = 0; i < run.motes.length; i++) {
    var mo = run.motes[i];
    var mc = curAt(mo.wx, mo.wy);
    mo.wx += mc[0] * 0.85 * dt;
    mo.wy += (mc[1] * 0.85 * dt) / ch + 0.006 * dt;
    if (mo.wy > 1.02) {
      mo.wy = -0.02;
      mo.wx = run.camX + Math.random() * cw;
    }
    if (mo.wx < run.camX - 60) {
      mo.wx = run.camX + cw + 40;
      mo.wy = Math.random();
    } else if (mo.wx > run.camX + cw + 60) {
      mo.wx = run.camX - 40;
      mo.wy = Math.random();
    }
  }

  /* --- stroke bubbles + blips + trail --- */
  run.strokeT -= dt;
  run.blitT -= dt;
  if (steering && sp > 60 * S && run.strokeT <= 0) {
    run.strokeT = 0.09;
    bubbleAt(
      run.px - Math.cos(run.face) * 12 * S,
      run.py - Math.sin(run.face) * 12 * S,
      1,
      0.5,
    );
    if (run.blitT <= 0) {
      Snd.stroke();
      run.blitT = 0.16;
    }
  }
  run.trail.push({ x: run.px, y: run.py, l: 1 });
  if (run.trail.length > 18) run.trail.shift();
  for (i = run.trail.length - 1; i >= 0; i--) {
    run.trail[i].l -= dt * 2.2;
    if (run.trail[i].l <= 0) run.trail.splice(i, 1);
  }

  /* --- particles --- */
  for (i = run.parts.length - 1; i >= 0; i--) {
    var p = run.parts[i];
    p.life -= dt;
    if (p.life <= 0) {
      run.parts.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.k === "bubble") {
      p.vy -= 60 * S * dt;
      p.vx *= Math.exp(-1.5 * dt);
      p.x += Math.sin(p.life * 14 + p.ph) * 8 * dt;
    } else {
      p.vx *= Math.exp(-3 * dt);
      p.vy *= Math.exp(-3 * dt);
    }
  }

  run.score = run.pts + ((run.maxX / 25) | 0);
}

function wallHit(py) {
  if (run.scrapeCd > 0) return;
  run.scrapeCd = 0.45;
  run.breath -= 3;
  run.shake = Math.max(run.shake, 3.5);
  Snd.scrape();
  burst(run.px, py, "spark", 4);
  if (run.breath <= 0) {
    run.breath = 0;
    drown();
  }
}

/* ================= render ================= */
function drawCorridorMass() {
  var step = Math.max(16, cw / 44);
  var x0 = Math.floor((run.camX - 30) / step) * step;
  var x1 = run.camX + cw + 30 + step;
  var wx;
  ctx.fillStyle = "#010906";
  ctx.beginPath();
  ctx.moveTo(x0 - run.camX, -30);
  for (wx = x0; wx <= x1; wx += step)
    ctx.lineTo(wx - run.camX, corrAt(wx).top * ch);
  ctx.lineTo(x1 - run.camX, -30);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x0 - run.camX, ch + 30);
  for (wx = x0; wx <= x1; wx += step)
    ctx.lineTo(wx - run.camX, corrAt(wx).bot * ch);
  ctx.lineTo(x1 - run.camX, ch + 30);
  ctx.closePath();
  ctx.fill();
}

function drawCorridorRim() {
  var step = Math.max(16, cw / 44);
  var x0 = Math.floor((run.camX - 30) / step) * step;
  var x1 = run.camX + cw + 30 + step;
  var wx, first;
  for (var side = 0; side < 2; side++) {
    ctx.beginPath();
    first = true;
    for (wx = x0; wx <= x1; wx += step) {
      var y = (side ? corrAt(wx).bot : corrAt(wx).top) * ch;
      if (first) {
        ctx.moveTo(wx - run.camX, y);
        first = false;
      } else ctx.lineTo(wx - run.camX, y);
    }
    ctx.strokeStyle = "rgba(70,255,161,0.10)";
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = "rgba(120,255,190,0.5)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  /* glowing polyps along the rock */
  for (wx = Math.floor(x0 / 84) * 84; wx <= x1; wx += 84) {
    var cc = corrAt(wx);
    var h = Math.abs(Math.sin(wx * 12.9898) * 43758.5453) % 1;
    if (h < 0.55)
      spr("green", wx - run.camX, cc.top * ch, (8 + h * 16) * S, 0.5);
    var h2 = Math.abs(Math.sin(wx * 7.233) * 12543.8543) % 1;
    if (h2 < 0.55)
      spr("green", wx - run.camX + 40, cc.bot * ch, (8 + h2 * 16) * S, 0.5);
  }
}

function drawWhale() {
  var w = run.whale;
  var x = w.x - run.camX,
    y = w.y * ch;
  var sc = Math.max(120, cw * 0.4);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w.dir, 1);
  ctx.fillStyle = "rgba(2,12,9,0.9)";
  ctx.beginPath();
  ctx.ellipse(0, 0, sc * 0.5, sc * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-sc * 0.45, 0);
  ctx.lineTo(-sc * 0.62, -sc * 0.13);
  ctx.lineTo(-sc * 0.58, sc * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-sc * 0.05, -sc * 0.11);
  ctx.lineTo(sc * 0.06, -sc * 0.21);
  ctx.lineTo(sc * 0.13, -sc * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(70,255,161,0.12)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, sc * 0.5, sc * 0.13, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.restore();
}

function drawDiver() {
  var i;
  for (i = 0; i < run.trail.length; i++) {
    var tr = run.trail[i];
    spr("mint", tr.x - run.camX, tr.y, 13 * S * tr.l, 0.3 * tr.l);
  }
  var sp = Math.hypot(run.vx, run.vy);
  var ang = sp > 25 ? Math.atan2(run.vy, run.vx) : run.face;
  ctx.save();
  ctx.translate(run.px - run.camX, run.py);
  ctx.rotate(ang);
  if (run.iframes > 0 && Math.sin(run.t * 30) < 0) ctx.globalAlpha = 0.35;
  spr("mint", 0, 0, 52 * S, 0.55);
  ctx.fillStyle = "#eafff5";
  ctx.beginPath();
  ctx.ellipse(0, 0, 15 * S, 6.5 * S, 0, 0, Math.PI * 2);
  ctx.fill();
  var wob = Math.sin(run.t * 13) * 3 * Math.min(1, sp / (200 * S));
  ctx.beginPath();
  ctx.moveTo(-12 * S, 0);
  ctx.lineTo(-23 * S, -6 * S + wob);
  ctx.lineTo(-23 * S, 6 * S + wob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#04140e";
  ctx.beginPath();
  ctx.arc(8 * S, -1.5 * S, 1.8 * S, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function render() {
  var shx = 0,
    shy = 0;
  if (run.shake > 0.2) {
    shx = (Math.random() - 0.5) * run.shake;
    shy = (Math.random() - 0.5) * run.shake;
  }
  ctx.save();
  ctx.translate(shx, shy);

  /* water */
  ctx.fillStyle = bgGrad;
  ctx.fillRect(-8, -8, cw + 16, ch + 16);

  /* far bioluminescent blooms, slow parallax */
  ctx.globalCompositeOperation = "lighter";
  var span = cw + 600;
  for (var bi = 0; bi < 2; bi++) {
    var bx = cw + 300 - ((run.camX * (bi ? 0.045 : 0.08) + bi * 700) % span);
    spr("green", bx, ch * (bi ? 0.25 : 0.62), ch * (bi ? 1.5 : 1.1), 0.05);
  }
  ctx.globalCompositeOperation = "source-over";

  if (run.whale) drawWhale();

  /* current motes as flow streaks */
  ctx.strokeStyle = "rgba(110,255,180,0.2)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (var mi = 0; mi < run.motes.length; mi++) {
    var mo = run.motes[mi];
    var mc = curAt(mo.wx, mo.wy);
    var mx = mo.wx - run.camX,
      my = mo.wy * ch;
    ctx.moveTo(mx, my);
    ctx.lineTo(mx - mc[0] * 0.09, my - mc[1] * 0.09);
  }
  ctx.stroke();

  drawCorridorMass();

  /* everything that glows goes additive */
  ctx.globalCompositeOperation = "lighter";
  drawCorridorRim();

  var i, o, sx, sy;
  for (i = 0; i < run.airs.length; i++) {
    o = run.airs[i];
    sx = o.wx - run.camX;
    sy = o.wy * ch;
    spr("white", sx, sy, 64 * S, 0.45);
    ctx.strokeStyle = "rgba(225,250,255,0.75)";
    ctx.lineWidth = 1.4;
    for (var b = 0; b < 3; b++) {
      var ba = run.t * 1.6 + o.ph + b * 2.1;
      ctx.beginPath();
      ctx.arc(
        sx + Math.sin(ba) * 7 * S,
        sy + Math.cos(ba * 1.3) * 6 * S,
        (3.5 + b) * S,
        0,
        Math.PI * 2,
      );
      ctx.stroke();
    }
  }
  for (i = 0; i < run.plank.length; i++) {
    o = run.plank[i];
    sx = o.wx - run.camX;
    sy = o.wy * ch;
    var pulse = 0.7 + 0.3 * Math.sin(run.t * 4 + o.ph);
    spr("green", sx, sy, 20 * S * pulse, 0.75);
    spr("mint", sx, sy, 6 * S, 0.9);
  }
  for (i = 0; i < run.jellies.length; i++) {
    o = run.jellies[i];
    sx = o.wx - run.camX;
    sy = o.wy * ch;
    spr("viol", sx, sy, 70 * S, 0.5);
    ctx.fillStyle = "rgba(176,107,255,0.7)";
    ctx.beginPath();
    ctx.arc(sx, sy, 14 * S, Math.PI, 0);
    ctx.quadraticCurveTo(sx, sy + 6 * S, sx - 14 * S, sy);
    ctx.fill();
    ctx.strokeStyle = "rgba(200,150,255,0.55)";
    ctx.lineWidth = 1.5;
    for (var tt = 0; tt < 4; tt++) {
      var tx0 = sx + (tt - 1.5) * 6 * S;
      ctx.beginPath();
      ctx.moveTo(tx0, sy + 2 * S);
      ctx.quadraticCurveTo(
        tx0 + Math.sin(run.t * 3 + tt + o.ph) * 6 * S,
        sy + 12 * S,
        tx0 + Math.sin(run.t * 3 + tt + o.ph + 1) * 4 * S,
        sy + 22 * S,
      );
      ctx.stroke();
    }
  }
  for (i = 0; i < run.urchins.length; i++) {
    o = run.urchins[i];
    if (!o.py) {
      var uc = corrAt(o.wx);
      o.py = o.side ? uc.top * ch + 10 * S : uc.bot * ch - 10 * S;
    }
    sx = o.wx - run.camX;
    sy = o.py;
    spr("viol", sx, sy, 34 * S, 0.35);
    ctx.strokeStyle = "rgba(190,130,255,0.8)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (var sk = 0; sk < 9; sk++) {
      var sa = (sk / 9) * Math.PI * 2 + (o.side ? Math.PI / 2 : -Math.PI / 2);
      ctx.moveTo(sx + Math.cos(sa) * 4 * S, sy + Math.sin(sa) * 4 * S);
      ctx.lineTo(sx + Math.cos(sa) * 13 * S, sy + Math.sin(sa) * 13 * S);
    }
    ctx.stroke();
  }

  /* particles */
  for (i = 0; i < run.parts.length; i++) {
    var p = run.parts[i];
    var px = p.x - run.camX,
      py = p.y;
    var lf = Math.max(0, p.life / p.max);
    if (p.k === "bubble") {
      spr("white", px, py, p.r * 6 * S, 0.5 * lf);
      ctx.strokeStyle = "rgba(230,255,245," + 0.6 * lf + ")";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(px, py, p.r * S, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.k === "spark") {
      spr("green", px, py, p.r * 5 * S, 0.8 * lf);
    } else {
      spr("viol", px, py, p.r * 5 * S, 0.8 * lf);
    }
  }

  drawDiver();
  ctx.globalCompositeOperation = "source-over";

  /* combo readout */
  if (run.streak >= 6) {
    ctx.font = "700 " + Math.round(14 * S) + "px 'Space Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(201,255,228,0.9)";
    ctx.fillText(
      "×" + (1 + Math.min(4, (run.streak / 8) | 0)) + " · " + run.streak,
      run.px - run.camX,
      run.py - 26 * S,
    );
  }

  /* vignette + air-flash + low-breath panic */
  ctx.fillStyle = vig;
  ctx.fillRect(-8, -8, cw + 16, ch + 16);
  if (run.flash > 0) {
    ctx.fillStyle = "rgba(210,255,240," + run.flash * 0.16 + ")";
    ctx.fillRect(-8, -8, cw + 16, ch + 16);
  }
  if (run.breath < 25 && state === "playing") {
    var pa = (Math.sin(run.t * 7) * 0.5 + 0.5) * 0.12 * (1 - run.breath / 25);
    ctx.fillStyle = "rgba(120,20,70," + pa + ")";
    ctx.fillRect(-8, -8, cw + 16, ch + 16);
  }
  ctx.restore();
}

/* ================= canvas sizing + main loop ================= */
function resize() {
  var r = cv.getBoundingClientRect();
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  cw = Math.max(1, r.width);
  ch = Math.max(1, r.height);
  S = Math.max(0.62, Math.min(1.5, ch / 540));
  cv.width = Math.round(cw * dpr);
  cv.height = Math.round(ch * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
  bgGrad.addColorStop(0, "#051a10");
  bgGrad.addColorStop(0.55, "#02100b");
  bgGrad.addColorStop(1, "#010705");
  vig = ctx.createRadialGradient(
    cw / 2,
    ch * 0.45,
    Math.min(cw, ch) * 0.25,
    cw / 2,
    ch * 0.5,
    Math.max(cw, ch) * 0.75,
  );
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,4,2,0.55)");
  if (state === "menu") run.py = ch * 0.5;
}
window.addEventListener("resize", resize);

var last = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  var dt = (ts - last) / 1000;
  last = ts;
  if (!(dt > 0)) dt = 0.016;
  if (dt > 0.05) dt = 0.05;
  run.shake *= Math.exp(-7 * dt);
  if (state === "playing") {
    update(dt);
    syncHud();
  }
  render();
}

resize();
initMotes();
syncHud();
syncDiffButtons();
syncSound();
setState("menu");
requestAnimationFrame(frame);
