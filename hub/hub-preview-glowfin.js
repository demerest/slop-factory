/* SLOP FACTORY — hub: live tile preview for glowfin (GLOWFIN).
   Loaded by index.html; keep the script order in index.html intact.
   Miniature of the game's own renderer: petrol-black water, rim-lit trench,
   current streaks, a glowing fin riding a path with a bubble trail.
   s.ctx is pre-scaled for DPR; draw in CSS pixels w×h. init re-runs on
   every resize and wipes s.state. */
"use strict";

registerPreview("glowfin", {
  init: function (s) {
    /* pre-rendered glow blobs, same sprite language as the game */
    var spr = {};
    var cols = {
      green: "70,255,161",
      mint: "210,255,235",
      viol: "176,107,255",
    };
    for (var k in cols) {
      var c = document.createElement("canvas");
      c.width = c.height = 32;
      var x = c.getContext("2d");
      var g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, "rgba(" + cols[k] + ",1)");
      g.addColorStop(0.35, "rgba(" + cols[k] + ",0.5)");
      g.addColorStop(1, "rgba(" + cols[k] + ",0)");
      x.fillStyle = g;
      x.fillRect(0, 0, 32, 32);
      spr[k] = c;
    }
    var motes = [];
    for (var i = 0; i < 42; i++)
      motes.push({ x: Math.random(), y: Math.random() });
    var plank = [];
    for (var j = 0; j < 8; j++)
      plank.push({ x: Math.random(), y: 0.2 + Math.random() * 0.6 });
    s.state = {
      t: 0,
      spr: spr,
      motes: motes,
      plank: plank,
      trail: [],
      px: 0,
      py: 0,
      ang: 0,
    };
  },
  draw: function (s, dt) {
    var c = s.ctx,
      w = s.w,
      h = s.h,
      t = s.t,
      st = s.state;
    var i, o;

    /* water */
    var bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#051a10");
    bg.addColorStop(0.55, "#02100b");
    bg.addColorStop(1, "#010705");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    /* trench corridor, same maths family as the game */
    var top = function (x) {
      return (
        h *
        (0.16 +
          0.06 * Math.sin(x * 0.02 + t * 0.4) +
          0.03 * Math.sin(x * 0.043 - t * 0.23))
      );
    };
    var bot = function (x) {
      return (
        h *
        (0.86 +
          0.06 * Math.sin(x * 0.017 - t * 0.31 + 2) +
          0.03 * Math.sin(x * 0.05 + t * 0.27))
      );
    };
    c.fillStyle = "#010906";
    c.beginPath();
    c.moveTo(0, 0);
    for (i = 0; i <= w; i += 12) c.lineTo(i, top(i));
    c.lineTo(w, 0);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(0, h);
    for (i = 0; i <= w; i += 12) c.lineTo(i, bot(i));
    c.lineTo(w, h);
    c.closePath();
    c.fill();

    /* current streaks */
    c.strokeStyle = "rgba(110,255,180,0.22)";
    c.lineWidth = 1;
    c.beginPath();
    for (i = 0; i < st.motes.length; i++) {
      o = st.motes[i];
      o.x += dt * (0.05 + 0.04 * Math.sin(o.y * 9 + t * 0.5));
      o.y += dt * 0.008 * Math.sin(o.x * 7 - t * 0.4);
      if (o.x > 1.05) o.x -= 1.1;
      if (o.y > 1) o.y -= 1;
      var mx = o.x * w,
        my = o.y * h;
      c.moveTo(mx, my);
      c.lineTo(mx - 7, my - 1.5 * Math.sin(o.y * 9 + t * 0.5));
    }
    c.stroke();

    /* rim light */
    c.strokeStyle = "rgba(70,255,161,0.12)";
    c.lineWidth = 5;
    c.beginPath();
    for (i = 0; i <= w; i += 12) i ? c.lineTo(i, top(i)) : c.moveTo(i, top(i));
    c.stroke();
    c.strokeStyle = "rgba(120,255,190,0.5)";
    c.lineWidth = 1.4;
    c.stroke();
    c.beginPath();
    for (i = 0; i <= w; i += 12) i ? c.lineTo(i, bot(i)) : c.moveTo(i, bot(i));
    c.strokeStyle = "rgba(70,255,161,0.12)";
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = "rgba(120,255,190,0.5)";
    c.lineWidth = 1.4;
    c.stroke();

    c.globalCompositeOperation = "lighter";
    var spr = function (name, x, y, size, a) {
      c.globalAlpha = a;
      c.drawImage(st.spr[name], x - size / 2, y - size / 2, size, size);
      c.globalAlpha = 1;
    };

    /* plankton drifting with the current */
    for (i = 0; i < st.plank.length; i++) {
      o = st.plank[i];
      o.x += dt * 0.06;
      if (o.x > 1.05) o.x -= 1.1;
      var pulse = 0.7 + 0.3 * Math.sin(t * 4 + i * 1.7);
      spr("green", o.x * w, o.y * h, 9 * pulse, 0.7);
    }

    /* one jellyfish pulsing on the right */
    var jx = w * 0.82,
      jy = h * (0.42 + 0.05 * Math.sin(t * 0.8)),
      jp = 1 + 0.15 * Math.sin(t * 2.4);
    spr("viol", jx, jy, 34 * jp, 0.5);
    c.fillStyle = "rgba(176,107,255,0.7)";
    c.beginPath();
    c.arc(jx, jy, 6 * jp, Math.PI, 0);
    c.quadraticCurveTo(jx, jy + 3, jx - 6 * jp, jy);
    c.fill();
    c.strokeStyle = "rgba(200,150,255,0.55)";
    c.lineWidth = 1;
    for (i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(jx + (i - 1) * 3, jy + 1);
      c.quadraticCurveTo(
        jx + (i - 1) * 3 + Math.sin(t * 3 + i) * 3,
        jy + 7,
        jx + (i - 1) * 3 + Math.sin(t * 3 + i + 1) * 2,
        jy + 12,
      );
      c.stroke();
    }

    /* the fin: rides a lazy path through the trench, trail + bubbles */
    var nx = w * (0.42 + 0.3 * Math.sin(t * 0.45));
    var ny = (top(nx) + bot(nx)) / 2 + h * 0.1 * Math.sin(t * 0.9 + 1.2);
    if (st.px) st.ang = Math.atan2(ny - st.py, nx - st.px) || st.ang;
    st.px = nx;
    st.py = ny;
    st.trail.push({ x: nx, y: ny, l: 1 });
    if (st.trail.length > 12) st.trail.shift();
    for (i = 0; i < st.trail.length; i++) {
      o = st.trail[i];
      o.l -= dt * 2;
      if (o.l > 0) spr("mint", o.x, o.y, 7 * o.l, 0.3 * o.l);
    }
    c.save();
    c.translate(nx, ny);
    c.rotate(st.ang);
    spr("mint", 0, 0, 26, 0.55);
    c.fillStyle = "#eafff5";
    c.beginPath();
    c.ellipse(0, 0, 8, 3.4, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(-6.5, 0);
    c.lineTo(-12, -3 + Math.sin(t * 13) * 1.5);
    c.lineTo(-12, 3 + Math.sin(t * 13) * 1.5);
    c.closePath();
    c.fill();
    c.restore();
    c.globalCompositeOperation = "source-over";

    /* vignette, same as the game */
    var vg = c.createRadialGradient(
      w / 2,
      h * 0.45,
      Math.min(w, h) * 0.25,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.75,
    );
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,4,2,0.55)");
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
  },
});
