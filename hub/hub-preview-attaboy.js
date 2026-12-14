/* SLOP FACTORY — hub: live tile preview for attaboy (ATTA-BOY OS).
   Loaded by index.html; keep the script order in index.html intact.
   A miniature of the game's own renderer: the same sky-and-hill wallpaper,
   the same blue taskbar with a segmented CLAPPER meter, toasts sliding in
   bottom-right and a TASK MANAGER dialog whose countdown feeds a trophy
   flier into the tray. No text at this size — bars and glyphs only.
   s.ctx is pre-scaled for DPR, so draw in CSS pixels w×h. init re-runs on
   every resize and wipes s.state. */
"use strict";

registerPreview("attaboy", {
  init: function (s) {
    s.state = { t: 0 };
  },
  draw: function (s, dt) {
    var c = s.ctx,
      w = s.w,
      h = s.h,
      t = s.t;

    /* wallpaper: sky gradient + drifting clouds + two hills */
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#3f7fd4");
    g.addColorStop(0.5, "#8ec9ee");
    g.addColorStop(0.82, "#cfe9f7");
    g.addColorStop(1, "#e8f4fb");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    c.fillStyle = "rgba(255,255,255,0.75)";
    for (var i = 0; i < 2; i++) {
      var cx = ((i * 0.45 + t * 0.01) % 1.3) * (w + 60) - 30;
      var cy = h * (0.16 + i * 0.14);
      c.beginPath();
      c.arc(cx, cy, 6, 0, Math.PI * 2);
      c.arc(cx + 5, cy - 2, 4.5, 0, Math.PI * 2);
      c.arc(cx + 10, cy + 1, 5, 0, Math.PI * 2);
      c.fill();
    }

    var hy = h * 0.72;
    c.fillStyle = "#5c9440";
    c.beginPath();
    c.moveTo(0, hy + 8);
    c.quadraticCurveTo(w * 0.3, hy - 10, w * 0.62, hy + 3);
    c.quadraticCurveTo(w * 0.85, hy + 10, w, hy - 2);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.fill();
    c.fillStyle = "#7ab35c";
    c.beginPath();
    c.moveTo(0, hy + 18);
    c.quadraticCurveTo(w * 0.42, hy + 1, w * 0.75, hy + 15);
    c.quadraticCurveTo(w * 0.9, hy + 20, w, hy + 16);
    c.lineTo(w, h);
    c.lineTo(0, h);
    c.fill();

    /* taskbar */
    var th = Math.max(12, h * 0.14),
      ty = h - th;
    var tg = c.createLinearGradient(0, ty, 0, h);
    tg.addColorStop(0, "#3a76e8");
    tg.addColorStop(1, "#17379c");
    c.fillStyle = tg;
    c.fillRect(0, ty, w, th);
    c.fillStyle = "rgba(255,255,255,0.4)";
    c.fillRect(0, ty, w, 1);

    /* start button */
    c.fillStyle = "#3fa34d";
    c.beginPath();
    c.moveTo(9, ty + th / 2);
    c.arc(6, ty + th / 2, 3, Math.PI / 2, Math.PI * 1.5);
    c.lineTo(9, ty + th / 2 - 3);
    c.arc(6 + 3, ty + th / 2, 3, -Math.PI / 2, Math.PI / 2);
    c.closePath();
    c.fillStyle = "#3fa34d";
    c.fillRect(3, ty + th / 2 - 3, 7, 6);

    /* clapper meter: segments breathe up and down */
    var mx = 14,
      mw = w * 0.42,
      segs = 7,
      sw = (mw - (segs - 1) * 1.5) / segs;
    var fill = 0.35 + 0.55 * Math.abs(Math.sin(t * 0.7));
    for (var si = 0; si < segs; si++) {
      c.fillStyle =
        si / segs < fill
          ? si < segs * 0.5
            ? "#7ee081"
            : "#f0c419"
          : "rgba(0,0,30,0.35)";
      c.fillRect(mx + si * (sw + 1.5), ty + th / 2 - 2.5, sw, 5);
    }

    /* tray: trophy + time glyph */
    c.fillStyle = "#e8b83a";
    c.beginPath();
    c.moveTo(w - 16, ty + th / 2 - 3);
    c.lineTo(w - 10, ty + th / 2 - 3);
    c.lineTo(w - 11.4, ty + th / 2 + 1);
    c.quadraticCurveTo(w - 13, ty + th / 2 + 2.6, w - 14.6, ty + th / 2 + 1);
    c.closePath();
    c.fill();
    c.fillRect(w - 13.8, ty + th / 2 + 1, 1.6, 2);
    c.fillStyle = "rgba(255,255,255,0.9)";
    c.fillRect(w - 34, ty + th / 2 - 1.5, 12, 3);

    /* task dialog on a 5s cycle; countdown bar; trophy flier at the end */
    var cyc = t % 5;
    var dw = Math.min(150, w - 20),
      dx = (w - dw) / 2,
      dy = 8,
      dh = 26;
    c.fillStyle = "rgba(10,20,50,0.3)";
    c.fillRect(dx + 2, dy + 2, dw, dh);
    c.fillStyle = "#ece9d8";
    c.fillRect(dx, dy, dw, dh);
    var dtg = c.createLinearGradient(dx, dy, dx, dy + 8);
    dtg.addColorStop(0, "#4a86f0");
    dtg.addColorStop(1, "#1d4fc0");
    c.fillStyle = dtg;
    c.fillRect(dx + 1, dy + 1, dw - 2, 8);
    c.fillStyle = "#d4d0c8";
    c.fillRect(dx + 6, dy + 13, dw - 12, 4);
    var p = Math.max(0, 1 - cyc / 4.2);
    c.fillStyle = p > 0.5 ? "#2a5fd0" : p > 0.25 ? "#e0a030" : "#d04030";
    c.fillRect(dx + 6, dy + 13, (dw - 12) * p, 4);
    c.fillStyle = "#8a8f9d";
    c.fillRect(dx + 6, dy + 19, dw - 12, 2);

    /* flier: trophy arcs into the tray when the cycle completes */
    if (cyc > 4.2) {
      var fp = Math.min(1, (cyc - 4.2) / 0.8);
      var fx = w / 2 + (w - 26 - w / 2) * fp;
      var fy =
        dy + dh + (ty + th / 2 - dy - dh) * fp - Math.sin(fp * Math.PI) * 26;
      c.fillStyle = "#e8b83a";
      c.beginPath();
      c.moveTo(fx - 3, fy - 3.5);
      c.lineTo(fx + 3, fy - 3.5);
      c.lineTo(fx + 1.8, fy + 0.6);
      c.quadraticCurveTo(fx, fy + 2.4, fx - 1.8, fy + 0.6);
      c.closePath();
      c.fill();
      c.fillRect(fx - 0.8, fy + 0.6, 1.6, 2);
      c.fillRect(fx - 2.4, fy + 2.4, 4.8, 1.4);
    }

    /* toast sliding in bottom-right on a 3.8s cycle (two, offset) */
    for (var k = 0; k < 2; k++) {
      var tc = (t + k * 1.9) % 3.8;
      if (tc > 3.8) continue;
      var tw = Math.min(96, w * 0.55),
        tht = 22;
      var txp = w - tw - 6;
      var tyP = ty - 8 - tht - k * (tht + 4);
      var e =
        tc < 0.35
          ? 1 +
            2.7 * Math.pow(tc / 0.35 - 1, 3) +
            1.7 * Math.pow(tc / 0.35 - 1, 2)
          : 1;
      var xoff = (1 - e) * (tw + 12);
      var alpha = tc > 3.4 ? Math.max(0, (3.8 - tc) / 0.4) : 1;
      c.save();
      c.globalAlpha = alpha;
      c.fillStyle = "rgba(10,20,50,0.3)";
      c.fillRect(txp + xoff + 2, tyP + 2, tw, tht);
      c.fillStyle = "#f5f3ea";
      c.fillRect(txp + xoff, tyP, tw, tht);
      var ttg = c.createLinearGradient(0, tyP, 0, tyP + 6);
      ttg.addColorStop(0, "#4a86f0");
      ttg.addColorStop(1, "#1d4fc0");
      c.fillStyle = ttg;
      c.fillRect(txp + xoff + 1, tyP + 1, tw - 2, 6);
      c.fillStyle = "#e8b83a";
      c.beginPath();
      c.moveTo(txp + xoff + 6, tyP + 10);
      c.lineTo(txp + xoff + 12, tyP + 10);
      c.lineTo(txp + xoff + 10.8, tyP + 13.6);
      c.quadraticCurveTo(
        txp + xoff + 9,
        tyP + 15.4,
        txp + xoff + 7.2,
        tyP + 13.6,
      );
      c.closePath();
      c.fill();
      c.fillStyle = "#b9c0cf";
      c.fillRect(txp + xoff + 16, tyP + 10.5, tw - 24, 2.5);
      c.fillRect(txp + xoff + 16, tyP + 15, tw - 32, 2.5);
      c.restore();
    }
  },
});
