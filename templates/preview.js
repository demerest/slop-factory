/* SLOP FACTORY — hub: live tile preview for __ID__ (__TITLE__).
   Loaded by index.html; keep the script order in index.html intact.
   Replace the stub drawing with a miniature of the game's own renderer —
   same maths/aesthetic language, small. s.ctx is pre-scaled for DPR, so
   draw in CSS pixels w×h. init re-runs on every resize and wipes s.state. */
"use strict";

registerPreview("__ID__", {
  init: function (s) {
    s.state = { t: 0 };
  },
  draw: function (s, dt) {
    var c = s.ctx,
      w = s.w,
      h = s.h;
    c.fillStyle = "#0d0f0d";
    c.fillRect(0, 0, w, h);
    /* STUB: orbiting accent squares — replace with the real miniature. */
    for (var i = 0; i < 3; i++) {
      var a = s.t * (0.6 + i * 0.25) + i * 2.1;
      var x = w / 2 + Math.cos(a) * w * 0.28;
      var y = h / 2 + Math.sin(a) * h * 0.28;
      c.fillStyle = i === 0 ? "__ACC__" : "rgba(232,230,218,.5)";
      c.fillRect(x - 5, y - 5, 10, 10);
    }
  },
});
