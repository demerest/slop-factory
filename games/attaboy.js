/* SLOP FACTORY — ATTA-BOY OS: an award ceremony for people who clicked things.
   A smug retro operating system hands out sarcastic achievements for every
   input — clicks, keys, motion, waiting, existing. Keep the CLAPPER meter
   alive by harvesting trivial actions and completing mandatory tasks; let it
   hit zero and the OS rates you UNREMARKABLE.

   Plumbing contract (kept from the scaffold):
   P pause · R restart · M mute · best-per-difficulty + mute in localStorage ·
   procedural WebAudio only · works from file:// with no dependencies.
   Sound character here is PC system sounds: notification dings, arpeggio
   stings, error bonks, boot/shutdown chords — layered oscillator envelopes. */
"use strict";

/* ================= storage ================= */
var PREFIX = "attaboy";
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

/* ================= difficulty ================= */
var DIFFS = {
  chill: { decay: 2.8, gap: 9.0, durF: 1.35, clap: 85 },
  normal: { decay: 4.2, gap: 7.0, durF: 1.0, clap: 70 },
  brutal: { decay: 5.6, gap: 5.0, durF: 0.8, clap: 60 },
};

/* ================= sound (procedural system sounds only) ================= */
var Snd = {
  ctx: null,
  master: null,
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
    this.master.gain.value = muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
  },
  setMuted: function (m) {
    muted = m;
    store(PREFIX + ".muted", m);
    if (this.master)
      this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.03);
  },
  blip: function (f, f2, dur, vol, type, when) {
    if (!this.ctx || muted) return;
    var c = this.ctx,
      t = c.currentTime + (when || 0);
    var o = c.createOscillator(),
      g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  },
  ding: function () {
    this.blip(1318.5, 0, 0.14, 0.055, "sine");
    this.blip(1975.5, 0, 0.1, 0.03, "sine", 0.045);
  },
  tick: function () {
    this.blip(2400, 0, 0.02, 0.02, "square");
  },
  chord: function () {
    var n = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < n.length; i++)
      this.blip(n[i], 0, 0.22, 0.05, "triangle", i * 0.055);
  },
  bonk: function () {
    this.blip(170, 60, 0.3, 0.09, "sawtooth");
    this.blip(90, 50, 0.35, 0.07, "square", 0.02);
  },
  boot: function () {
    var n = [261.63, 329.63, 392.0, 523.25];
    for (var i = 0; i < n.length; i++)
      this.blip(n[i], 0, 0.4, 0.045, "triangle", i * 0.09);
  },
  shutdown: function () {
    var n = [392.0, 329.63, 261.63, 196.0];
    for (var i = 0; i < n.length; i++)
      this.blip(n[i], 0, 0.3, 0.05, "triangle", i * 0.14);
    this.blip(98, 49, 0.7, 0.08, "sine", 0.55);
  },
  upgrade: function () {
    this.blip(400, 1400, 0.25, 0.05, "sine");
    var n = [523.25, 659.25, 783.99, 1046.5];
    for (var i = 0; i < n.length; i++)
      this.blip(n[i], 0, 0.2, 0.045, "triangle", 0.26 + i * 0.05);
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
  ch = 300;

function setState(s) {
  state = s;
  document.body.setAttribute("data-state", s);
  syncHud();
}

function syncHud() {
  $("scoreVal").textContent = String(run.score | 0);
  $("bestVal").textContent = String(bestNow());
  $("dScore").textContent = String(run.score | 0);
  $("rScore").textContent = String(run.score | 0);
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

/* ================= achievement + task tables ================= */
var ACH = {
  click: {
    cd: 2.2,
    titles: [
      "MOUSE PRESS",
      "SERIAL CLICKER",
      "CLICK ENTHUSIAST",
      "CLICK KNIGHT",
      "MYSTIC CLICKER",
    ],
    lines: [
      "You did the thing the mouse is for. Magnificent.",
      "Clicked again. The mouse is aware of you now.",
      "A third click. Someone should say something.",
      "You are clicking like the meter is by the click.",
      "Click achieved. The click achieved you.",
    ],
  },
  key: {
    cd: 2.2,
    titles: [
      "KEY PRESS",
      "KEYBOARD WHISPERER",
      "TYPO DUCAL",
      "KEYGOBLIN",
      "INPUT MONARCH",
    ],
    lines: [
      "A whole key, pressed all the way down. Bold.",
      "Another key. The keyboard has questions.",
      "You typed on a keyboard. Shipment confirmed.",
      "Keys pressed. Genuinely. Wow.",
      "The keyboard has been reported missing. You are the suspect.",
    ],
  },
  move: {
    cd: 3.0,
    titles: ["MOUSE MOTION", "TRACKED", "GESTURE ANALYST"],
    lines: [
      "You moved the mouse. It noticed. It is not impressed.",
      "Hand moved, screen obeyed. The oldest power trip there is.",
      "Motion detected. The motion is tired of you.",
    ],
  },
  idle: {
    cd: 4.5,
    titles: ["DOING NOTHING", "STILL LIFE", "VOID WALKER", "PEAK OPTIMIZATION"],
    lines: [
      "You waited. The wait waited back.",
      "Idle achieved. The game respects the commitment.",
      "Zero input. Maximum confidence.",
      "You have optimized yourself out of the game. Respect.",
    ],
  },
  hold: {
    cd: 3.5,
    titles: ["KEY HELD", "ISOMETRIC EXCELLENCE", "STATUE SIMULATOR"],
    lines: [
      "Held a key for two seconds. NASA is watching.",
      "Endurance. Character. Irrelevant, but noted.",
      "You held it longer than most hold a conversation.",
    ],
  },
  drag: {
    cd: 3.0,
    titles: ["DRAG PERFORMED", "HAULER", "LOGISTICS TRAINEE"],
    lines: [
      "You dragged. It went where you dragged. Physics, basically.",
      "A thing, dragged across a screen. Revolutionary ergonomics.",
      "The cursor obeys. File that under “power”.",
    ],
  },
  corner: {
    cd: 4.0,
    titles: ["CORNER CLICK", "EDGE SPECIALIST"],
    lines: [
      "The corner was there. You clicked it. The corner thanks you.",
      "You found the corner. The corner has reported this to its family.",
    ],
  },
  tray: {
    cd: 4.0,
    titles: ["SYSTEM TOUCH", "GRASS TOUCHED (DIGITAL)"],
    lines: [
      "You touched the taskbar. Management felt something.",
      "Contact with the OS established. It was not warm.",
    ],
  },
  double: {
    cd: 3.5,
    titles: ["DOUBLE CLICK", "SPEED READER"],
    lines: [
      "Twice. For effect. The effect is concern.",
      "Two clicks in a row. Filed under “enthusiasm”.",
    ],
  },
};

var TASKS = [
  {
    id: "keyany",
    txt: "Press any key. (We know why.)",
    dur: 6,
    kind: "keyany",
  },
  { id: "hill", txt: "Click the hill. Assert presence.", dur: 5, kind: "hill" },
  {
    id: "sky",
    txt: "Click the sky. It is right there.",
    dur: 4.5,
    kind: "sky",
  },
  {
    id: "tray",
    txt: "Touch the taskbar. Say hi to management.",
    dur: 5,
    kind: "tray",
  },
  {
    id: "move500",
    txt: "Move the mouse 500 pixels. No rush.",
    dur: 7,
    kind: "move",
    need: 500,
  },
  {
    id: "drag300",
    txt: "Drag 300 pixels without letting go.",
    dur: 6.5,
    kind: "drag",
    need: 300,
  },
  {
    id: "wait4",
    txt: "Do absolutely nothing for 4 seconds.",
    dur: 8,
    kind: "idle",
    need: 4,
  },
  {
    id: "holdkey",
    txt: "Hold any key for 2 seconds. We do not ask which.",
    dur: 6.5,
    kind: "hold",
    need: 2,
  },
  {
    id: "fivekeys",
    txt: "Press 5 different keys. Be creative.",
    dur: 8,
    kind: "fivekeys",
    need: 5,
  },
  {
    id: "corners",
    txt: "Click both top corners. Top to bottom.",
    dur: 8,
    kind: "corners",
    need: 2,
  },
];

var FONT = "Verdana, Geneva, Tahoma, sans-serif";

/* ================= run state ================= */
var run;
function newRun() {
  var D = DIFFS[diff] || DIFFS.normal;
  return {
    score: 0,
    record: false,
    clapper: D.clap,
    tier: 1,
    time: 0,
    achFired: 0,
    done: 0,
    failed: 0,
    trophies: 0,
    acount: {},
    cd: {},
    toasts: [],
    fliers: [],
    active: null,
    nextDemand: 4,
    lastTask: "",
    clicks: 0,
    lastClick: -9,
    idle: 0,
    moveAcc: 0,
    moveTotal: 0,
    dragAcc: 0,
    dragTotal: 0,
    holdT: 0,
    holdFired: false,
    held: {},
    shake: 0,
    flash: 0,
    redFlash: 0,
    banner: null,
  };
}
run = newRun();

/* ================= input ================= */
var pointerDown = false,
  pointerX = 0.5,
  pointerY = 0.5;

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
    if (state === "menu" || state === "dead") startRun();
    else if (state === "playing") noteKey(ev);
    return;
  }
  if (state === "playing") noteKey(ev);
});

document.addEventListener("keyup", function (ev) {
  delete run.held[ev.code];
  if (!Object.keys(run.held).length) run.holdT = 0;
});

function noteKey(ev) {
  if (ev.repeat) return;
  run.idle = 0;
  if (!run.held[ev.code]) {
    run.held[ev.code] = run.time;
    run.holdFired = false;
  }
  var a = run.active;
  if (a && !a.res) {
    if (a.def.kind === "keyany") return resolveTask(a);
    if (a.def.kind === "fivekeys") {
      a.keys[ev.key] = 1;
      if (Object.keys(a.keys).length >= a.def.need) return resolveTask(a);
    }
  }
  fireAch("key");
}

cv.addEventListener("pointerdown", function (ev) {
  pointerDown = true;
  Snd.unlock();
  var r = cv.getBoundingClientRect();
  pointerX = (ev.clientX - r.left) / Math.max(1, r.width);
  pointerY = (ev.clientY - r.top) / Math.max(1, r.height);
  if (state === "menu" || state === "dead") {
    startRun();
    return;
  }
  if (state !== "playing") return;
  run.idle = 0;
  run.clicks++;
  run.dragAcc = 0;
  if (run.time - run.lastClick < 0.35) fireAch("double");
  run.lastClick = run.time;
  var a = run.active;
  if (a && !a.res) {
    var kind = a.def.kind;
    if (kind === "hill" && pointerY > 0.6) return resolveTask(a);
    if (kind === "sky" && pointerY < 0.5) return resolveTask(a);
    if (kind === "tray" && pointerY > 1 - taskH() / ch) return resolveTask(a);
    if (kind === "corners" && pointerY < ch * 0.14) {
      if (!a.cornerHit) a.cornerHit = {};
      a.cornerHit[pointerX < 0.5 ? "l" : "r"] = 1;
      if (
        (pointerX < 0.12 || pointerX > 0.88) &&
        Object.keys(a.cornerHit).length >= 2
      )
        return resolveTask(a);
    }
  }
  if (pointerY > 1 - taskH() / ch) fireAch("tray");
  else if (
    (pointerX < 0.08 && pointerY < 0.1) ||
    (pointerX > 0.92 && pointerY < 0.1)
  )
    fireAch("corner");
  else fireAch("click");
});

window.addEventListener("pointermove", function (ev) {
  var r = cv.getBoundingClientRect();
  var nx = (ev.clientX - r.left) / Math.max(1, r.width);
  var ny = (ev.clientY - r.top) / Math.max(1, r.height);
  if (state === "playing") {
    var d = Math.abs(nx - pointerX) * cw + Math.abs(ny - pointerY) * ch;
    run.idle = 0;
    run.moveAcc += d;
    run.moveTotal += d;
    if (pointerDown) {
      run.dragAcc += d;
      run.dragTotal += d;
    }
    if (run.moveAcc >= 300) {
      run.moveAcc = 0;
      fireAch("move");
    }
    var a = run.active;
    if (a && !a.res) {
      if (a.def.kind === "move" && run.moveTotal - a.move0 >= a.def.need)
        resolveTask(a);
      else if (
        a.def.kind === "drag" &&
        pointerDown &&
        run.dragTotal - a.drag0 >= a.def.need
      )
        resolveTask(a);
    }
  }
  pointerX = nx;
  pointerY = ny;
});

window.addEventListener("pointerup", function () {
  if (state === "playing" && pointerDown && run.dragAcc >= 120) fireAch("drag");
  pointerDown = false;
});

/* ================= game flow ================= */
function togglePause() {
  if (state === "playing") setState("paused");
  else if (state === "paused") setState("playing");
}
function startRun() {
  run = newRun();
  setState("playing");
  Snd.unlock();
  Snd.boot();
  pushToast(
    "SYSTEM READY",
    "ATTA-BOY OS has noticed you. Try to keep noticing it back.",
  );
}
function endRun() {
  run.record = saveBest(run.score | 0);
  $("rAch").textContent = String(run.achFired);
  $("rDem").textContent = run.done + " / " + run.failed;
  $("rTrophy").textContent = String(run.trophies);
  var mm = (run.time / 60) | 0,
    ss = (run.time % 60) | 0;
  $("rTime").textContent = mm + ":" + (ss < 10 ? "0" : "") + ss;
  $("rVerdict").textContent = verdict();
  setState("dead");
  Snd.shutdown();
}
function verdict() {
  var s = run.score | 0;
  if (s < 400)
    return "The OS has rated you UNREMARKABLE. It filed you under “probably fine”, which is its word for a person.";
  if (s < 1200)
    return "RATING: ADEQUATE. The OS kept the receipt. The receipt is also adequate.";
  if (s < 2600)
    return "RATING: ABOVE AVERAGE (statistically padded, like everything else here).";
  return "RATING: ESSENTIAL PERSONNEL. The OS will deny this exists, loudly, at length.";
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

/* ================= achievements / tasks engine ================= */
function fireAch(type) {
  if (state !== "playing") return;
  var def = ACH[type];
  if (!def) return;
  if ((run.cd[type] || 0) > run.time) return;
  run.cd[type] = run.time + def.cd;
  var n = (run.acount[type] || 0) + 1;
  run.acount[type] = n;
  var lvl = Math.min(n - 1, def.lines.length - 1);
  pushToast(def.titles[lvl], def.lines[lvl]);
  run.score += 5 + run.tier;
  run.clapper = Math.min(100, run.clapper + 3.5);
  run.achFired++;
  Snd.ding();
  checkTier();
}

function pushToast(title, desc) {
  run.toasts.push({ title: title, desc: desc, age: 0, life: 3.8 });
  if (run.toasts.length > 6) run.toasts.shift();
}

function checkTier() {
  if (run.achFired + run.done >= run.tier * 10) {
    run.tier++;
    run.banner = {
      txt: "OS UPDATE 1." + run.tier + " INSTALLED — SARCASM LEVEL INCREASED",
      t: 2.2,
    };
    run.flash = 0.7;
    run.shake = 5;
    Snd.upgrade();
  }
}

function spawnTask() {
  var D = DIFFS[diff] || DIFFS.normal;
  var pool = [];
  for (var i = 0; i < TASKS.length; i++)
    if (TASKS[i].id !== run.lastTask) pool.push(TASKS[i]);
  var def = pool[(Math.random() * pool.length) | 0];
  run.lastTask = def.id;
  var dur = def.dur * D.durF;
  run.active = {
    def: def,
    t: dur,
    dur: dur,
    res: null,
    resT: 0,
    move0: run.moveTotal,
    drag0: run.dragTotal,
    keys: {},
    cornerHit: null,
  };
  Snd.tick();
}

function resolveTask(a) {
  a.res = "ok";
  a.resT = 1.1;
  run.done++;
  run.trophies++;
  run.score += 30 + run.tier * 6;
  run.clapper = Math.min(100, run.clapper + 15);
  run.achFired++;
  run.fliers.push({
    x0: cw / 2,
    y0: 90,
    x1: cw - 96,
    y1: ch - taskH() / 2,
    t: 0,
  });
  run.shake = 4;
  run.flash = 0.3;
  Snd.chord();
  checkTier();
}

function failTask(a) {
  a.res = "no";
  a.resT = 1.1;
  run.failed++;
  run.clapper -= 20;
  run.shake = 9;
  run.redFlash = 0.6;
  Snd.bonk();
}

function taskGap() {
  var D = DIFFS[diff] || DIFFS.normal;
  return Math.max(3, D.gap - 0.3 * (run.tier - 1)) + Math.random() * 1.5;
}

function taskProgress(a) {
  var k = a.def.kind;
  if (k === "move") return run.moveTotal - a.move0;
  if (k === "drag") return run.dragTotal - a.drag0;
  if (k === "idle") return run.idle;
  if (k === "hold") return run.holdT;
  if (k === "fivekeys") return Object.keys(a.keys).length;
  if (k === "corners") return a.cornerHit ? Object.keys(a.cornerHit).length : 0;
  return 0;
}

function checkTaskProgress(a) {
  var k = a.def.kind;
  if (k === "move" && run.moveTotal - a.move0 >= a.def.need)
    return resolveTask(a);
  if (k === "drag" && run.dragTotal - a.drag0 >= a.def.need)
    return resolveTask(a);
  if (k === "idle" && run.idle >= a.def.need) return resolveTask(a);
}

function update(dt) {
  run.time += dt;
  var D = DIFFS[diff] || DIFFS.normal;
  run.clapper -= D.decay * (1 + 0.12 * (run.tier - 1)) * dt;
  if (run.clapper <= 0) {
    run.clapper = 0;
    endRun();
    return;
  }
  run.idle += dt;
  if (run.idle >= 4) fireAch("idle");

  var heldNow = 0;
  for (var hc in run.held) heldNow = Math.max(heldNow, run.time - run.held[hc]);
  run.holdT = heldNow;
  if (heldNow >= 2 && !run.holdFired) {
    run.holdFired = true;
    fireAch("hold");
    var ah = run.active;
    if (ah && !ah.res && ah.def.kind === "hold" && heldNow >= ah.def.need)
      resolveTask(ah);
  }

  if (!run.active) {
    run.nextDemand -= dt;
    if (run.nextDemand <= 0) spawnTask();
  } else {
    var a = run.active;
    if (!a.res) {
      a.t -= dt;
      checkTaskProgress(a);
      if (a.t <= 0 && run.active === a && !a.res) failTask(a);
    } else {
      a.resT -= dt;
      if (a.resT <= 0) {
        run.active = null;
        run.nextDemand = taskGap();
      }
    }
  }

  for (var i = run.toasts.length - 1; i >= 0; i--) {
    var t = run.toasts[i];
    t.age += dt;
    if (t.age > t.life) run.toasts.splice(i, 1);
  }
  for (var j = run.fliers.length - 1; j >= 0; j--) {
    run.fliers[j].t += dt / 0.8;
    if (run.fliers[j].t >= 1) run.fliers.splice(j, 1);
  }
  run.shake = Math.max(0, run.shake - dt * 22);
  run.flash = Math.max(0, run.flash - dt * 2.2);
  run.redFlash = Math.max(0, run.redFlash - dt * 1.6);
  if (run.banner) {
    run.banner.t -= dt;
    if (run.banner.t <= 0) run.banner = null;
  }
}

/* ================= drawing helpers ================= */
function easeOutBack(p) {
  var c1 = 1.70158,
    c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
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

function drawTrophy(x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 10, s / 10);
  ctx.fillStyle = "#e8b83a";
  ctx.beginPath();
  ctx.moveTo(-5, -6);
  ctx.lineTo(5, -6);
  ctx.lineTo(3.6, 0);
  ctx.quadraticCurveTo(0, 3.4, -3.6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(-1, 2.6, 2, 2.6);
  ctx.fillRect(-4, 5, 8, 2);
  ctx.strokeStyle = "#e8b83a";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(-5.8, -4, 2.2, Math.PI * 0.5, Math.PI * 1.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(5.8, -4, 2.2, -Math.PI * 0.6, Math.PI * 0.5);
  ctx.stroke();
  ctx.restore();
}

function wrapText(text, maxW, font) {
  ctx.font = font;
  var words = text.split(" "),
    lines = [],
    cur = "";
  for (var i = 0; i < words.length; i++) {
    var t = cur ? cur + " " + words[i] : words[i];
    if (ctx.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = words[i];
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function taskH() {
  return ch < 400 ? 40 : 46;
}

/* ================= wallpaper / desktop ================= */
var bgSky = null,
  bgKey = "";
function skyGrad() {
  var key = cw + "x" + ch;
  if (bgKey !== key || !bgSky) {
    bgSky = ctx.createLinearGradient(0, 0, 0, ch);
    bgSky.addColorStop(0, "#3f7fd4");
    bgSky.addColorStop(0.5, "#8ec9ee");
    bgSky.addColorStop(0.82, "#cfe9f7");
    bgSky.addColorStop(1, "#e8f4fb");
    bgKey = key;
  }
  return bgSky;
}

function cloud(x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r * 0.6, 0, Math.PI * 2);
  ctx.arc(x + r * 0.55, y - r * 0.2, r * 0.45, 0, Math.PI * 2);
  ctx.arc(x + r * 1.05, y + r * 0.05, r * 0.5, 0, Math.PI * 2);
  ctx.arc(x + r * 0.5, y + r * 0.25, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawIcon(x, y, kind, label) {
  if (kind === "folder") {
    ctx.fillStyle = "#e8b83a";
    ctx.fillRect(x - 13, y - 7, 11, 4);
    ctx.fillRect(x - 13, y - 5, 26, 15);
    ctx.fillStyle = "#f5d76e";
    ctx.fillRect(x - 13, y - 3, 26, 11);
  } else {
    ctx.fillStyle = "#9aa4b8";
    ctx.fillRect(x - 8, y - 6, 16, 17);
    ctx.fillStyle = "#7c8699";
    ctx.fillRect(x - 9, y - 8, 18, 3);
    ctx.fillStyle = "#c3cad8";
    for (var i = 0; i < 3; i++) ctx.fillRect(x - 5 + i * 4, y - 3, 2, 11);
  }
  ctx.font = "9px " + FONT;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "rgba(10,20,50,0.55)";
  ctx.fillText(label, x + 1, y + 25);
  ctx.fillStyle = "#fff";
  ctx.fillText(label, x, y + 24);
}

function drawWallpaper() {
  ctx.fillStyle = skyGrad();
  ctx.fillRect(0, 0, cw, ch);

  ctx.fillStyle = "rgba(255,255,255,0.75)";
  for (var i = 0; i < 3; i++) {
    var cx = ((i * 0.37 + run.time * 0.006 + i * 0.21) % 1.3) * (cw + 160) - 80;
    cloud(cx, ch * (0.12 + i * 0.1), 24 + i * 7);
  }

  var hy = ch * 0.72;
  ctx.fillStyle = "#5c9440";
  ctx.beginPath();
  ctx.moveTo(0, hy + 30);
  ctx.quadraticCurveTo(cw * 0.3, hy - 40, cw * 0.62, hy + 6);
  ctx.quadraticCurveTo(cw * 0.85, hy + 34, cw, hy - 8);
  ctx.lineTo(cw, ch);
  ctx.lineTo(0, ch);
  ctx.fill();
  ctx.fillStyle = "#7ab35c";
  ctx.beginPath();
  ctx.moveTo(0, hy + 64);
  ctx.quadraticCurveTo(cw * 0.42, hy + 6, cw * 0.75, hy + 54);
  ctx.quadraticCurveTo(cw * 0.9, hy + 72, cw, hy + 58);
  ctx.lineTo(cw, ch);
  ctx.lineTo(0, ch);
  ctx.fill();

  drawIcon(30, 22, "folder", "MY ACHIEVEMENTS");
  drawIcon(30, 92, "bin", "RECYCLE BIN");
}

/* ================= taskbar ================= */
function drawTaskbar() {
  var th = taskH(),
    y = ch - th;
  var g = ctx.createLinearGradient(0, y, 0, ch);
  g.addColorStop(0, "#3a76e8");
  g.addColorStop(0.5, "#2456c8");
  g.addColorStop(1, "#17379c");
  ctx.fillStyle = g;
  ctx.fillRect(0, y, cw, th);
  ctx.fillStyle = "rgba(255,255,255,0.4)";
  ctx.fillRect(0, y, cw, 1);

  ctx.fillStyle = "#3fa34d";
  rr(8, y + (th - 26) / 2, 58, 26, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 1;
  rr(8.5, y + (th - 26) / 2 + 0.5, 57, 25, 12);
  ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = "italic bold 13px " + FONT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("start", 37, y + th / 2 + 1);

  var mx = 78,
    mw = Math.min(190, Math.max(90, cw * 0.32)),
    my = y + th / 2 - 5;
  ctx.font = "8px " + FONT;
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText("CLAPPER", mx, my - 5);
  var segs = 12,
    sw = (mw - (segs - 1) * 2) / segs;
  var filled = Math.ceil((Math.max(0, run.clapper) / 100) * segs);
  var col =
    run.clapper > 50 ? "#7ee081" : run.clapper > 25 ? "#f0c419" : "#e05252";
  if (run.clapper <= 25 && Math.sin(run.time * 8) < 0) col = "#ff9a90";
  for (var i = 0; i < segs; i++) {
    ctx.fillStyle = i < filled ? col : "rgba(0,0,30,0.35)";
    ctx.fillRect(mx + i * (sw + 2), my, sw, 10);
  }
  if (run.clapper <= 25) {
    ctx.fillStyle = "#ffd7d2";
    ctx.font = "bold 8px " + FONT;
    ctx.fillText("APPROVAL CRITICAL", mx + mw + 8, my + 5);
  }

  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  var tx = cw - 10;
  ctx.fillStyle = "#fff";
  ctx.font = "11px " + FONT;
  var mm = (run.time / 60) | 0,
    ss = (run.time % 60) | 0;
  ctx.fillText(mm + ":" + (ss < 10 ? "0" : "") + ss, tx, y + th / 2);
  ctx.fillText("v1." + run.tier, tx - 44, y + th / 2);
  ctx.fillText(String(run.trophies), tx - 82, y + th / 2);
  drawTrophy(tx - 95, y + th / 2 - 1, 11);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

/* ================= toasts ================= */
function drawToasts() {
  var th = taskH();
  var tw = Math.min(240, cw - 16);
  var yCursor = ch - th - 10;
  for (var i = run.toasts.length - 1; i >= 0; i--) {
    var t = run.toasts[i];
    var lines = wrapText(t.desc, tw - 48, "10px " + FONT);
    if (lines.length > 3) lines = lines.slice(0, 3);
    var hgt = 32 + lines.length * 12;
    var y = yCursor - hgt;
    yCursor = y - 6;

    var appear = easeOutBack(Math.min(1, t.age / 0.35));
    var x = cw - tw - 10 + (1 - appear) * (tw + 24);
    var alpha = t.age > t.life - 0.4 ? Math.max(0, (t.life - t.age) / 0.4) : 1;
    if (alpha <= 0) continue;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(10,20,50,0.3)";
    rr(x + 3, y + 3, tw, hgt, 3);
    ctx.fill();
    ctx.fillStyle = "#f5f3ea";
    rr(x, y, tw, hgt, 3);
    ctx.fill();
    ctx.strokeStyle = "#8f8b7d";
    ctx.lineWidth = 1;
    rr(x + 0.5, y + 0.5, tw - 1, hgt - 1, 3);
    ctx.stroke();

    var tg = ctx.createLinearGradient(x, y, x, y + 15);
    tg.addColorStop(0, "#4a86f0");
    tg.addColorStop(1, "#1d4fc0");
    ctx.fillStyle = tg;
    rr(x + 1, y + 1, tw - 2, 15, 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 8px " + FONT;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("ATTA-BOY OS", x + 6, y + 9);
    ctx.textAlign = "right";
    ctx.fillText("×", x + tw - 5, y + 9);

    drawTrophy(x + 18, y + 15 + (hgt - 15) / 2, 15);
    ctx.textAlign = "left";
    ctx.fillStyle = "#1c2333";
    ctx.font = "bold 10.5px " + FONT;
    ctx.fillText(t.title, x + 32, y + 24);
    ctx.fillStyle = "#4a5568";
    ctx.font = "10px " + FONT;
    for (var li = 0; li < lines.length; li++)
      ctx.fillText(lines[li], x + 32, y + 38 + li * 12);
    ctx.restore();
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

/* ================= active task dialog ================= */
function drawActive() {
  var a = run.active;
  if (!a) return;
  var dw = Math.min(380, cw - 16),
    dx = (cw - dw) / 2,
    dy = 10;
  var lines = wrapText(a.def.txt, dw - 26, "bold 12px " + FONT);
  var needBar = !!a.def.need;
  var hgt = 34 + lines.length * 15 + (needBar ? 26 : 8);
  var fade = a.res ? Math.min(1, a.resT / 0.3) : 1;

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = "rgba(10,20,50,0.3)";
  rr(dx + 4, dy + 4, dw, hgt, 4);
  ctx.fill();
  ctx.fillStyle = "#ece9d8";
  rr(dx, dy, dw, hgt, 4);
  ctx.fill();
  ctx.strokeStyle = "#8f8b7d";
  ctx.lineWidth = 1;
  rr(dx + 0.5, dy + 0.5, dw - 1, hgt - 1, 4);
  ctx.stroke();

  var tg = ctx.createLinearGradient(dx, dy, dx, dy + 17);
  tg.addColorStop(0, "#4a86f0");
  tg.addColorStop(1, "#1d4fc0");
  ctx.fillStyle = tg;
  rr(dx + 1, dy + 1, dw - 2, 17, 3);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 9px " + FONT;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("TASK MANAGER — MANDATORY FUN", dx + 7, dy + 10);

  ctx.fillStyle = "#1c2333";
  ctx.font = "bold 12px " + FONT;
  ctx.textBaseline = "alphabetic";
  for (var i = 0; i < lines.length; i++)
    ctx.fillText(lines[i], dx + 13, dy + 34 + i * 15);

  var by = dy + hgt - 16;
  ctx.fillStyle = "#d4d0c8";
  rr(dx + 13, by, dw - 26, 8, 3);
  ctx.fill();
  if (!a.res) {
    var p = Math.max(0, a.t / a.dur);
    ctx.fillStyle = p > 0.5 ? "#2a5fd0" : p > 0.25 ? "#e0a030" : "#d04030";
    rr(dx + 13, by, (dw - 26) * p, 8, 3);
    ctx.fill();
  }
  if (needBar) {
    var prog = Math.min(1, taskProgress(a) / a.def.need);
    ctx.fillStyle = a.res === "ok" ? "#2e7d32" : "#5a6478";
    rr(dx + 13, by + 11, (dw - 26) * prog, 5, 2);
    ctx.fill();
    ctx.font = "9px " + FONT;
    ctx.textAlign = "right";
    ctx.fillStyle = "#5a6478";
    ctx.fillText(
      Math.floor(taskProgress(a)) + " / " + a.def.need,
      dx + dw - 13,
      by + 16,
    );
  }

  if (a.res) {
    var sp = Math.min(1, (1.1 - a.resT) / 0.22);
    var sc = easeOutBack(sp);
    ctx.save();
    ctx.translate(dx + dw / 2, dy + hgt / 2);
    ctx.rotate(-0.2);
    ctx.scale(sc, sc);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 24px " + FONT;
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.fillStyle = a.res === "ok" ? "#2e7d32" : "#b03028";
    var word = a.res === "ok" ? "APPROVED" : "DENIED";
    ctx.strokeText(word, 0, 0);
    ctx.fillText(word, 0, 0);
    ctx.restore();
  }
  ctx.restore();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

/* ================= fliers / banner / overlays ================= */
function drawFliers() {
  for (var i = 0; i < run.fliers.length; i++) {
    var f = run.fliers[i];
    var p = Math.min(1, f.t);
    var x = f.x0 + (f.x1 - f.x0) * p;
    var y = f.y0 + (f.y1 - f.y0) * p - Math.sin(p * Math.PI) * 70;
    drawTrophy(x, y, 13 * (1 - p * 0.35));
  }
}

function drawBanner() {
  if (!run.banner) return;
  var b = run.banner;
  var alpha = Math.min(1, (2.2 - b.t) * 6, b.t * 3);
  if (alpha <= 0) return;
  var y = ch * 0.32;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "rgba(12,26,66,0.88)";
  ctx.fillRect(0, y, cw, 34);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.fillRect(0, y, cw, 1);
  ctx.fillRect(0, y + 33, cw, 1);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 12px " + FONT;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(b.txt, cw / 2, y + 17);
  ctx.restore();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

/* ================= render ================= */
function render() {
  ctx.save();
  if (run.shake > 0.2)
    ctx.translate(
      (Math.random() - 0.5) * run.shake,
      (Math.random() - 0.5) * run.shake,
    );
  drawWallpaper();
  drawToasts();
  drawActive();
  drawTaskbar();
  drawFliers();
  drawBanner();
  ctx.restore();

  if (run.flash > 0) {
    ctx.fillStyle = "rgba(255,255,255," + run.flash * 0.55 + ")";
    ctx.fillRect(0, 0, cw, ch);
  }
  if (run.redFlash > 0) {
    ctx.fillStyle = "rgba(210,40,30," + run.redFlash * 0.35 + ")";
    ctx.fillRect(0, 0, cw, ch);
  }
  if (state === "playing" && run.clapper < 25) {
    var a = (0.25 + 0.15 * Math.sin(run.time * 7)) * (1 - run.clapper / 25);
    ctx.strokeStyle = "rgba(224,60,50," + Math.max(0, a) + ")";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, cw - 10, ch - 10);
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
  }
  render();
}

resize();
syncHud();
syncDiffButtons();
syncSound();
setState("menu");
requestAnimationFrame(frame);
