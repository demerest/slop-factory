/* SLOP FACTORY — hub: live tile preview: AQUEDUCT.
   Loaded by index.html; keep the script order in index.html intact.
   A miniature of the game's own renderer: a tiny cell-CA flood, an
   auto-carver cutting a channel through the strata, and a brass vat
   filling on a loop. s.ctx is pre-scaled for DPR — draw in CSS px. */
"use strict";

registerPreview("aqueduct", {
  init: function (s) {
    var PW = 46,
      PH = 30;
    var mat = new Uint8Array(PW * PH);
    var wat = new Float32Array(PW * PH);
    var tint = new Uint8Array(PW * PH);
    var vatMask = new Uint8Array(PW * PH);
    var i, x, y;
    for (i = 0; i < tint.length; i++) tint[i] = (Math.random() * 256) | 0;

    /* strata + bedrock + walls */
    var h = 8;
    var surf = new Array(PW);
    for (x = 1; x < PW - 1; x++) {
      if (Math.random() < 0.2) h += Math.random() < 0.5 ? -1 : 1;
      h = clamp(h, 6, 11);
      surf[x] = h;
      for (y = h; y < PH - 2; y++) mat[y * PW + x] = 1;
    }
    for (x = 0; x < PW; x++) {
      mat[(PH - 1) * PW + x] = 4;
      mat[(PH - 2) * PW + x] = 4;
    }
    for (y = 2; y < PH; y++) {
      mat[y * PW] = 4;
      mat[y * PW + PW - 1] = 4;
    }
    /* vat basin, open top */
    var vw = 7,
      vx = PW - 11,
      vy0 = PH - 6;
    for (x = vx - 1; x <= vx + vw; x++)
      for (y = vy0; y < PH - 1; y++) mat[y * PW + x] = 4;
    for (x = vx; x < vx + vw; x++)
      for (y = vy0; y < PH - 2; y++) {
        mat[y * PW + x] = 0;
        vatMask[y * PW + x] = 1;
      }

    /* the carver's path: pipe mouth down to the vat mouth */
    var path = [];
    for (y = 3; y <= vy0 + 1; y++) {
      var t = (y - 3) / Math.max(1, vy0 - 2);
      var xx = Math.round(7 + (vx + 3 - 7) * t + Math.sin(y * 0.9) * 1.6);
      xx = clamp(xx, 2, PW - 3);
      if (!path.length || path[path.length - 1].x !== xx)
        path.push({ x: xx, y: y });
    }

    var tcan = document.createElement("canvas");
    tcan.width = PW;
    tcan.height = PH;
    var tctx = tcan.getContext("2d");

    s.state = {
      PW: PW,
      PH: PH,
      mat: mat,
      wat: wat,
      tint: tint,
      vatMask: vatMask,
      path: path,
      tcan: tcan,
      tctx: tctx,
      dirty: true,
      ph: 0,
      acc: 0,
      dripAcc: 0,
      collected: 0,
      need: 26,
      parts: [],
      digHead: null,
      cleared: 0,
    };
    redrawMini(s.state);
    s.state.dirty = false;
  },

  draw: function (s, dt) {
    var st = s.state;
    if (!st || !st.mat) return;
    var c = s.ctx,
      w = s.w,
      h = s.h;
    dt = clamp(dt, 0, 0.05);
    st.ph += dt;
    var PERIOD = 13.5;
    var PHASE_A = 4.5,
      PHASE_C = PHASE_A + 8.5;
    if (st.ph > PERIOD) {
      /* next stratum: rebuild */
      this.init(s);
      st = s.state;
    }
    var PW = st.PW,
      PH = st.PH,
      mat = st.mat,
      wat = st.wat,
      sx = w / PW,
      sy = h / PH;
    var carving = st.ph < PHASE_A && st.cleared <= 0;
    var flooding = st.ph >= PHASE_A && st.cleared <= 0;

    /* --- carver --- */
    if (carving) {
      var prog = (st.ph / PHASE_A) * st.path.length;
      while (st.par < prog) {
        var p = st.path[Math.min(st.path.length - 1, st.par | 0)];
        st.par++;
        for (var dy = -1; dy <= 1; dy++)
          for (var dx = -1; dx <= 1; dx++) {
            var gx = p.x + dx,
              gy = p.y + dy;
            if (gx < 1 || gx > PW - 2 || gy < 1 || gy > PH - 3) continue;
            if (dx * dx + dy * dy > 2) continue;
            var gi = gy * PW + gx;
            if (mat[gi] === 1) {
              mat[gi] = 0;
              st.dirty = true;
            }
          }
        st.digHead = p;
        if (st.parts.length < 40 && Math.random() < 0.5)
          st.parts.push({
            x: p.x * sx,
            y: p.y * sy,
            vx: rnd(-30, 30),
            vy: rnd(-50, -10),
            age: 0,
            life: 0.5,
          });
      }
    }

    /* --- flood + mini CA --- */
    if (flooding) {
      st.dripAcc += 24 * dt;
      while (st.dripAcc >= 1) {
        st.dripAcc -= 1;
        var ei = 2 * PW + 7;
        if (mat[ei] === 0 && wat[ei] < 0.4) wat[ei] = Math.min(1, wat[ei] + 1);
      }
    }
    st.acc += dt;
    var steps = 0;
    while (st.acc >= 1 / 60 && steps < 3) {
      st.acc -= 1 / 60;
      steps++;
      for (var y = PH - 2; y >= 1; y--) {
        var ltr = ((y + steps) & 1) === 0;
        for (var xi = 0; xi < PW; xi++) {
          var x = ltr ? xi : PW - 1 - xi;
          var i = y * PW + x;
          var wv = wat[i];
          if (wv <= 0.003) continue;
          if (st.vatMask[i]) {
            st.collected += wv;
            wat[i] = 0;
            continue;
          }
          var below = i + PW;
          if (mat[below] === 0) {
            var wb = wat[below];
            if (wb < 0.999) {
              var mv = Math.min(wv * 0.5, 1 - wb);
              if (mv > 0.002) {
                wat[i] -= mv;
                wat[below] += mv;
                continue;
              }
            }
          }
          var moved = false;
          if (x > 0 && mat[i - 1] === 0) {
            var d = wat[i] - wat[i - 1];
            if (d > 0.02) {
              var mj = Math.min(d * 0.28, wat[i] * 0.45, 1 - wat[i - 1]);
              if (mj > 0.002) {
                wat[i] -= mj;
                wat[i - 1] += mj;
                moved = true;
              }
            }
          }
          if (!moved && x < PW - 1 && mat[i + 1] === 0) {
            var d2 = wat[i] - wat[i + 1];
            if (d2 > 0.02) {
              var mj2 = Math.min(d2 * 0.28, wat[i] * 0.45, 1 - wat[i + 1]);
              if (mj2 > 0.002) {
                wat[i] -= mj2;
                wat[i + 1] += mj2;
                moved = true;
              }
            }
          }
          if (!moved && mat[i - PW] === 0 && wat[i] > 0.05) wat[i] *= 0.9994;
        }
      }
    }
    if (st.acc > 0.2) st.acc = 0;
    if (st.collected >= st.need && st.cleared <= 0) st.cleared = 0.001;
    if (st.cleared > 0) st.cleared += dt;
    if (st.cleared > 1.6) {
      this.init(s);
      st = s.state;
    }

    /* --- draw: strata --- */
    var bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#241708");
    bg.addColorStop(1, "#120c06");
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    if (st.dirty) {
      st.dirty = false;
      redrawMini(st);
    }
    c.imageSmoothingEnabled = false;
    c.drawImage(st.tcan, 0, 0, w, h);

    /* water + meniscus */
    for (var yy = 0; yy < PH; yy++) {
      for (var xx = 0; xx < PW; xx++) {
        var wi = yy * PW + xx;
        var ww = wat[wi];
        if (ww <= 0.02) continue;
        var fh = Math.max(1, sy * ww);
        c.fillStyle =
          "rgba(42,158,214," + (0.42 + 0.58 * Math.min(1, ww)).toFixed(2) + ")";
        c.fillRect(xx * sx, yy * sy + sy - fh, sx + 0.5, fh);
        if (ww > 0.3 && yy > 0 && mat[wi - PW] === 0) {
          c.fillStyle = "rgba(174,238,255,0.7)";
          c.fillRect(xx * sx, yy * sy + sy - fh, sx, Math.max(1, sy * 0.16));
        }
      }
    }

    /* vat frame + gauge */
    var vx = PW - 11,
      vy0 = PH - 6,
      vw = 7,
      vh = PH - 2 - vy0;
    c.strokeStyle = "#c9a24b";
    c.lineWidth = Math.max(1.5, sy * 0.22);
    c.strokeRect(vx * sx, vy0 * sy, vw * sx, vh * sy);
    var fp = clamp(st.collected / st.need, 0, 1);
    c.fillStyle = "#41c9e8";
    c.fillRect(vx * sx, vy0 * sy + vh * sy * (1 - fp), vw * sx, vh * sy * fp);
    if (st.cleared > 0) {
      var gp = clamp(st.cleared / 1.6, 0, 1);
      c.globalAlpha = (1 - gp) * 0.8;
      c.strokeStyle = "#7fdcf5";
      c.lineWidth = 2;
      c.beginPath();
      c.arc((vx + vw / 2) * sx, (vy0 + vh / 2) * sy, gp * w * 0.4, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
    }

    /* pipe */
    c.fillStyle = "#a86a38";
    c.fillRect(7 * sx + sx * 0.15, 0, sx * 1.4, 2.7 * sy);
    c.fillStyle = "#d09258";
    c.fillRect(7 * sx + sx * 0.3, 0, sx * 0.25, 2.7 * sy);

    /* dig head spark */
    if (carving && st.digHead) {
      c.fillStyle = "rgba(255,214,120,0.9)";
      c.beginPath();
      c.arc(
        (st.digHead.x + 0.5) * sx,
        (st.digHead.y + 0.5) * sy,
        sx * 0.5,
        0,
        TAU,
      );
      c.fill();
    }

    /* crumbs */
    for (var pi = st.parts.length - 1; pi >= 0; pi--) {
      var p2 = st.parts[pi];
      p2.age += dt;
      if (p2.age >= p2.life) {
        st.parts.splice(pi, 1);
        continue;
      }
      p2.vy += 300 * dt;
      p2.x += p2.vx * dt;
      p2.y += p2.vy * dt;
      c.globalAlpha = 1 - p2.age / p2.life;
      c.fillStyle = "#6b4a2f";
      c.fillRect(p2.x, p2.y, 2, 2);
    }
    c.globalAlpha = 1;

    /* vignette */
    var vg = c.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.35,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.75,
    );
    vg.addColorStop(0, "rgba(10,6,3,0)");
    vg.addColorStop(1, "rgba(10,6,3,0.55)");
    c.fillStyle = vg;
    c.fillRect(0, 0, w, h);
  },
});

function redrawMini(st) {
  var PW = st.PW,
    PH = st.PH,
    mat = st.mat,
    tint = st.tint;
  var tctx = st.tctx;
  var BANDS = [
    [122, 86, 54],
    [138, 98, 64],
    [107, 74, 47],
    [93, 63, 40],
    [126, 92, 58],
  ];
  tctx.clearRect(0, 0, PW, PH);
  for (var y = 0; y < PH; y++) {
    var band = BANDS[((y / 6) | 0) % BANDS.length];
    for (var x = 0; x < PW; x++) {
      var m = mat[y * PW + x];
      if (!m) continue;
      var j = (tint[y * PW + x] % 17) - 8;
      var r, g, b;
      if (m === 1) {
        r = band[0] + j;
        g = band[1] + j;
        b = band[2] + j;
      } else if (m === 4) {
        r = 48 + j * 0.5;
        g = 42 + j * 0.5;
        b = 34 + j * 0.5;
      } else {
        r = 74;
        g = 69;
        b = 62;
      }
      tctx.fillStyle = "rgb(" + (r | 0) + "," + (g | 0) + "," + (b | 0) + ")";
      tctx.fillRect(x, y, 1, 1);
    }
  }
}
