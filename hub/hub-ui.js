/* SLOP FACTORY — hub: main loop, page interactions and boot.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

/* ================= main loop ================= */
var last = 0,
  clockAcc = 0,
  clockSec = 0,
  scrollY = -1;
function frame(ts) {
  requestAnimationFrame(frame);
  var dt = (ts - last) / 1000;
  last = ts;
  if (!(dt > 0)) dt = 0.016;
  if (dt > 0.05) dt = 0.05;
  if (!document.hidden) {
    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i];
      if (!s.visible || !s.w) continue;
      s.t += dt;
      drawScene(s, dt);
    }
  }
  clockAcc += dt;
  if (clockAcc >= 1) {
    clockAcc -= 1;
    clockSec++;
    var t = pad2(Math.floor(clockSec / 60)) + ":" + pad2(clockSec % 60);
    $("clock").textContent = t;
    $("footClock").textContent = t;
  }
  var y = window.pageYOffset || 0;
  if (y !== scrollY) {
    scrollY = y;
    $("nav").classList.toggle("stuck", y > 10);
  }
}

/* ================= reveal + zones ================= */
var revObs = null;
function observeReveals() {
  if (!window.IntersectionObserver) {
    var all = document.querySelectorAll("[data-reveal]");
    for (var a = 0; a < all.length; a++) all[a].classList.add("in");
    return;
  }
  if (!revObs) {
    revObs = new IntersectionObserver(
      function (en) {
        for (var i = 0; i < en.length; i++) {
          if (en[i].isIntersecting) {
            en[i].target.classList.add("in");
            revObs.unobserve(en[i].target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
  }
  var rev = document.querySelectorAll("[data-reveal]");
  for (var r = 0; r < rev.length; r++) {
    if (rev[r].dataset.revBound || rev[r].classList.contains("in")) continue;
    rev[r].dataset.revBound = "1";
    revObs.observe(rev[r]);
  }
}
if (window.IntersectionObserver) {
  var zoneObs = new IntersectionObserver(
    function (en) {
      for (var z = 0; z < en.length; z++)
        if (en[z].isIntersecting) {
          var id = en[z].target.id;
          document.body.setAttribute("data-zone", id);
          var links = document.querySelectorAll("[data-nav]");
          for (var l = 0; l < links.length; l++)
            links[l].classList.toggle(
              "active",
              links[l].getAttribute("data-nav") === id,
            );
        }
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  var secs = document.querySelectorAll("section[id]");
  for (var s2 = 0; s2 < secs.length; s2++) zoneObs.observe(secs[s2]);
}

/* ================= toast ================= */
var toastTimer = 0,
  undoFn = null;
function toast(msg, undo) {
  $("toastMsg").textContent = msg;
  undoFn = undo || null;
  $("toastAct").hidden = !undo;
  var el = $("toast");
  el.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(
    function () {
      el.classList.remove("on");
    },
    undo ? 5200 : 2400,
  );
}
$("toastAct").addEventListener("click", function () {
  if (undoFn) {
    undoFn();
    undoFn = null;
  }
  $("toast").classList.remove("on");
  Snd.pop();
});

/* ================= accordion ================= */
(function () {
  var items = $("acc").querySelectorAll(".acc-item");
  for (var i = 0; i < items.length; i++) {
    (function (item) {
      var btn = item.querySelector(".acc-btn");
      btn.addEventListener("click", function () {
        var open = item.classList.contains("open");
        for (var k = 0; k < items.length; k++) {
          items[k].classList.remove("open");
          items[k]
            .querySelector(".acc-btn")
            .setAttribute("aria-expanded", "false");
        }
        if (!open) {
          item.classList.add("open");
          btn.setAttribute("aria-expanded", "true");
          Snd.unlock();
          Snd.pop();
        } else Snd.click();
      });
    })(items[i]);
  }
})();

/* ================= dispenser ================= */
var dispensing = false;
function dispense() {
  if (dispensing || !GAMES.length) return;
  dispensing = true;
  Snd.unlock();
  Snd.lever();
  var g = GAMES[(Math.random() * GAMES.length) | 0];
  $("dispName").textContent = g.title;
  var el = $("dispense");
  el.classList.add("on");
  el.setAttribute("aria-hidden", "false");
  var bar = el.querySelector(".db i");
  bar.style.animation = "none";
  void bar.offsetWidth;
  bar.style.animation = "";
  setTimeout(function () {
    window.location.href = g.href;
  }, 660);
}
$("random").addEventListener("click", dispense);
$("random2").addEventListener("click", dispense);

/* ================= sound toggle ================= */
function syncSound() {
  var b = $("sound");
  b.setAttribute("data-on", Snd.muted ? "false" : "true");
  b.setAttribute(
    "aria-label",
    Snd.muted ? "Unmute interface sound" : "Mute interface sound",
  );
  b.title = Snd.muted ? "Sound off" : "Sound on";
}
$("sound").addEventListener("click", function () {
  Snd.unlock();
  Snd.set(!Snd.muted);
  syncSound();
  if (!Snd.muted) Snd.pop();
});
syncSound();

/* ================= nav / drawer / keys ================= */
var drawer = $("drawer"),
  burger = $("burger");
function closeDrawer() {
  drawer.classList.remove("open");
  burger.setAttribute("aria-expanded", "false");
}
burger.addEventListener("click", function () {
  var open = drawer.classList.toggle("open");
  burger.setAttribute("aria-expanded", open ? "true" : "false");
  Snd.unlock();
  Snd.click();
});
(function () {
  var dl = drawer.querySelectorAll("a");
  for (var i = 0; i < dl.length; i++)
    dl[i].addEventListener("click", closeDrawer);
})();
document.addEventListener("keydown", function (ev) {
  var tag = (ev.target && ev.target.tagName) || "";
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  var k = ev.key;
  if (k === "Escape") {
    closeDrawer();
    return;
  }
  if (k === "r" || k === "R") {
    dispense();
    return;
  }
  if (k === "m" || k === "M") {
    Snd.unlock();
    Snd.set(!Snd.muted);
    syncSound();
    return;
  }
  for (var i = 0; i < GAMES.length; i++)
    if (k === GAMES[i].key) {
      Snd.unlock();
      Snd.lever();
      window.location.href = GAMES[i].href;
      return;
    }
});
window.addEventListener(
  "pointerdown",
  function () {
    Snd.unlock();
  },
  { once: true },
);
document.addEventListener("visibilitychange", function () {
  if (document.hidden) closeDrawer();
});

function bindSfx() {
  var hot = document.querySelectorAll(".tile,.btn,.icon-btn,.acc-btn");
  for (var i = 0; i < hot.length; i++) {
    if (hot[i].dataset.hovBound) continue;
    hot[i].dataset.hovBound = "1";
    hot[i].addEventListener("pointerenter", function () {
      Snd.hover();
    });
  }
  var links = document.querySelectorAll("a[data-sfx],.btn,.icon-btn");
  for (var j = 0; j < links.length; j++) {
    if (links[j].dataset.sfxBound) continue;
    links[j].dataset.sfxBound = "1";
    links[j].addEventListener("click", function () {
      Snd.unlock();
      Snd.click();
    });
  }
}

/* ================= boot ================= */
renderShelf();
observeReveals();
bindSfx();
requestAnimationFrame(frame);
