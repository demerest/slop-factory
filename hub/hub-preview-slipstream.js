/* SLOP FACTORY — hub: live tile preview for slipstream (SLIPSTREAM).
   Loaded by index.html; keep the script order in index.html intact.
   Miniature of the game's own renderer: a fresh little circuit, a pink
   streak lapping it on headlight cones, rain and the odd lightning flash.
   s.ctx is pre-scaled for DPR — draw in CSS pixels w×h. init re-runs on
   every resize and wipes s.state. */
"use strict";

registerPreview("slipstream", {
  init: function (s) {
    /* small random closed circuit, same Catmull-Rom maths as the game */
    var n = 8 + ((Math.random() * 3) | 0),
      cp = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      var r = 0.62 + Math.random() * 0.38;
      cp.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    var pts = [],
      SEG = 16;
    for (i = 0; i < n; i++) {
      var p0 = cp[(i - 1 + n) % n],
        p1 = cp[i],
        p2 = cp[(i + 1) % n],
        p3 = cp[(i + 2) % n];
      for (var j = 0; j < SEG; j++) {
        var t = j / SEG,
          t2 = t * t,
          t3 = t2 * t;
        pts.push({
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
    var cum = [0],
      tot = 0;
    for (i = 0; i < pts.length; i++) {
      var q = pts[(i + 1) % pts.length];
      tot += Math.hypot(q.x - pts[i].x, q.y - pts[i].y);
      cum.push(tot);
    }
    var drops = [];
    for (i = 0; i < 26; i++)
      drops.push({
        x: Math.random(),
        y: Math.random(),
        s: 0.5 + Math.random() * 0.8,
      });
    s.state = { t: 0, pts: pts, cum: cum, tot: tot, drops: drops, trail: [] };
  },
  draw: function (s, dt) {
    var c = s.ctx,
      w = s.w,
      h = s.h,
      st = s.state;
    st.t += dt;
    var sc = Math.min(w, h) * 0.34,
      ox = w / 2,
      oy = h / 2;
    c.fillStyle = "#0a0d13";
    c.fillRect(0, 0, w, h);
    /* circuit ribbon */
    function path() {
      c.beginPath();
      c.moveTo(ox + st.pts[0].x * sc, oy + st.pts[0].y * sc);
      for (var i = 1; i < st.pts.length; i++)
        c.lineTo(ox + st.pts[i].x * sc, oy + st.pts[i].y * sc);
      c.closePath();
    }
    c.lineJoin = "round";
    path();
    c.strokeStyle = "#232d3b";
    c.lineWidth = 9;
    c.stroke();
    path();
    c.strokeStyle = "#151b24";
    c.lineWidth = 6.5;
    c.stroke();
    path();
    c.setLineDash([4, 6]);
    c.strokeStyle = "rgba(214,228,244,.14)";
    c.lineWidth = 1;
    c.stroke();
    c.setLineDash([]);
    /* the streak: laps the circuit, leaves a fading trail */
    var d = (st.t * st.tot * 0.16) % st.tot,
      i = 0;
    while (st.cum[i + 1] < d) i++;
    var f = (d - st.cum[i]) / (st.cum[i + 1] - st.cum[i] || 1);
    var p = st.pts[i % st.pts.length],
      q = st.pts[(i + 1) % st.pts.length];
    var x = ox + (p.x + (q.x - p.x) * f) * sc,
      y = oy + (p.y + (q.y - p.y) * f) * sc;
    var ang = Math.atan2(q.y - p.y, q.x - p.x);
    st.trail.push({ x: x, y: y });
    if (st.trail.length > 26) st.trail.shift();
    for (i = 0; i < st.trail.length; i++) {
      var tp = st.trail[i],
        a = i / st.trail.length;
      c.fillStyle = "rgba(255,95,143," + a * 0.4 + ")";
      c.beginPath();
      c.arc(tp.x, tp.y, 0.6 + a * 1.8, 0, Math.PI * 2);
      c.fill();
    }
    /* headlight cone + body */
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    c.globalCompositeOperation = "lighter";
    var g = c.createLinearGradient(2, 0, 26, 0);
    g.addColorStop(0, "rgba(255,231,190,.3)");
    g.addColorStop(1, "rgba(255,231,190,0)");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(2, -1);
    c.lineTo(26, -7);
    c.lineTo(26, 7);
    c.lineTo(2, 1);
    c.closePath();
    c.fill();
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#ff5f8f";
    c.fillRect(-3, -1.8, 6, 3.6);
    c.restore();
    /* rain */
    c.strokeStyle = "rgba(175,205,238,.2)";
    c.lineWidth = 1;
    c.beginPath();
    for (i = 0; i < st.drops.length; i++) {
      var r = st.drops[i];
      r.y += r.s * dt * 0.9;
      r.x -= r.s * dt * 0.12;
      if (r.y > 1) {
        r.y -= 1;
        r.x = Math.random();
      }
      if (r.x < 0) r.x += 1;
      c.moveTo(r.x * w, r.y * h);
      c.lineTo(r.x * w - 2, r.y * h - 6);
    }
    c.stroke();
    /* lightning, every ~7s */
    var fl = st.t % 7;
    if (fl < 0.14) {
      c.fillStyle = "rgba(210,225,245," + (0.3 - fl * 1.6) + ")";
      c.fillRect(0, 0, w, h);
    }
  },
});
