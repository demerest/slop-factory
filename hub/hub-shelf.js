/* SLOP FACTORY — hub: shelf rendering and the SLOP public API.
   Loaded by index.html; keep the script order in index.html intact. */
"use strict";

/* ================= shelf rendering ================= */
function esc(s) {
  return String(s).replace(/[&<>"]/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch];
  });
}
function tileHTML(g, idx) {
  return (
    '<article class="tile" data-reveal style="--acc:' +
    g.acc +
    ";--i:" +
    (idx % 2) +
    '">' +
    '<div class="thumb"><canvas data-preview="' +
    esc(g.preview || "none") +
    '"></canvas></div>' +
    '<div class="tile-body">' +
    '<h3 class="tile-title">' +
    esc(g.title) +
    "</h3>" +
    '<p class="tile-line">' +
    esc(g.line) +
    "</p>" +
    '<a class="play" href="' +
    esc(g.href) +
    '" data-sfx>PLAY →</a>' +
    "</div></article>"
  );
}
function renderShelf() {
  var html = "";
  for (var i = 0; i < GAMES.length; i++) html += tileHTML(GAMES[i], i);
  $("shelf").innerHTML = html;
  $("chipCount").textContent = GAMES.length;
  $("shelfCount").textContent = pad2(GAMES.length) + " PRODUCTS IN STOCK";
  var fg = "",
    ff = "";
  for (var j = 0; j < GAMES.length; j++) {
    fg +=
      '<a href="' +
      esc(GAMES[j].href) +
      '" data-sfx>' +
      esc(GAMES[j].title) +
      "</a>";
    ff += '<a href="' + esc(GAMES[j].href) + '">' + esc(GAMES[j].href) + "</a>";
  }
  $("footGames").innerHTML = fg;
  $("footFiles").innerHTML = ff;
  pruneScenes();
  var cs = $("shelf").querySelectorAll("canvas[data-preview]");
  for (var k = 0; k < cs.length; k++)
    makeScene(cs[k], cs[k].getAttribute("data-preview"));
  observeReveals();
  bindSfx();
}
function addGame(g) {
  GAMES.push(g);
  renderShelf();
  return g;
}
window.SLOP = {
  addGame: addGame,
  registerPreview: registerPreview,
  games: GAMES,
  previews: PREVIEWS,
};

var ah = "";
for (var ai = 0; ai < FAQ.length; ai++) {
  ah +=
    '<div class="acc-item"><button class="acc-btn" type="button" aria-expanded="false">' +
    '<span class="q">Q' +
    pad2(ai + 1) +
    '</span><span class="t">' +
    FAQ[ai].q +
    '</span><span class="pm">+</span></button>' +
    '<div class="acc-panel"><div class="acc-inner"><div>' +
    FAQ[ai].a +
    "</div></div></div></div>";
}
$("acc").innerHTML = ah;
