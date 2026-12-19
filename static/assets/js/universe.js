/* Research · universes: a schematic picture of a fibration p : Ũ ↠ U.
   The total space Ũ sits over the base U; above each point of U lies its fibre, drawn as a
   vertical column of points. The only text in the drawing is p, Ũ and U; the definitions are
   in the box beside it. The pointer chooses a point of the base (its fibre is highlighted
   and the projection to u is drawn) and pushes points along their fibre — only vertically,
   so every point of a fibre stays over the same u, as it must. */
(function () {
  var c = document.querySelector('.universe-canvas');
  if (!c) return;
  var sec = c.parentNode;
  var ctx = c.getContext('2d');
  var W, H, D, small, x0, x1, yU, gap, hMin, hMax, fibres = [], col = {};
  var mouse = { x: -1, y: -1, on: false }, running = false, raf = 0, t0 = performance.now();
  var FONT = '"STIX Two Text", "STIX Two Math", serif';   // the same face as the mathematics in the text

  function colors() { col.ink = SITE.css('--ink'); col.mute = SITE.css('--mute'); col.acc = SITE.css('--acc'); col.fill = SITE.css('--bg'); }
  SITE.onTheme(function () { colors(); if (!running) draw(); });

  function base(x) { var s = (x - x0) / (x1 - x0); return yU + Math.sin(s * Math.PI * 1.2 + 0.3) * (small ? 4 : 8); }
  function bot(x) { return base(x) - gap; }
  function height(x) { var s = (x - x0) / (x1 - x0); return hMin + (hMax - hMin) * (0.5 + 0.5 * Math.sin(s * Math.PI * 2.1 - 0.9)); }
  function top(x) { return bot(x) - height(x); }

  function build() {
    var s = fitCanvas(c); W = s.w; H = s.h; D = s.d; small = W < 560;
    x0 = W * (small ? 0.14 : 0.1); x1 = W * 0.97; yU = H * 0.86; gap = H * 0.08;
    hMax = H * 0.66; hMin = H * 0.3;
    var n = small ? 16 : 26, stepY = small ? 10 : 11;
    fibres = [];
    for (var i = 0; i < n; i++) {
      var x = x0 + (x1 - x0) * (i + 0.5) / n, b = bot(x), h = height(x), m = Math.max(3, Math.round(h / stepY)), pts = [];
      for (var j = 0; j < m; j++) { var y = b - h * (j + 0.5) / m; pts.push({ r: y, y: y, v: 0 }); }
      fibres.push({ x: x, b: b, t: b - h, pts: pts });
    }
    colors();
  }

  function hotIndex(now) {
    var ux;
    if (mouse.on && mouse.x > x0 - 20 && mouse.x < x1 + 20) ux = mouse.x;
    else ux = x0 + (x1 - x0) * (0.5 + 0.38 * Math.sin((SITE.reduced ? 0 : (now - t0)) / 2600));
    var best = 1e9, bi = 0;
    for (var i = 0; i < fibres.length; i++) { var d = Math.abs(fibres[i].x - ux); if (d < best) { best = d; bi = i; } }
    return bi;
  }

  function step() {
    var R = small ? 50 : 80;
    for (var i = 0; i < fibres.length; i++) {
      var f = fibres[i];
      for (var j = 0; j < f.pts.length; j++) {
        var q = f.pts[j];
        q.v += (q.r - q.y) * 0.05;
        if (mouse.on) {
          var dx = f.x - mouse.x, dy = q.y - mouse.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < R) q.v += (dy >= 0 ? 1 : -1) * (1 - d / R) * 1.6;
        }
        q.v *= 0.82; q.y += q.v;
        q.y = Math.max(f.t + 2, Math.min(f.b - 2, q.y));   // a point never leaves its fibre
      }
    }
  }

  /* a label set as one word: parts are [text, size, italic, dy, gapAfter] */
  function label(parts, x, y, alignRight) {
    var w = 0, k;
    function font(p) { ctx.font = (p[2] ? 'italic ' : '') + '400 ' + p[1] + 'px ' + FONT; }
    for (k = 0; k < parts.length; k++) { font(parts[k]); w += ctx.measureText(parts[k][0]).width + (parts[k][4] || 0); }
    var cx = alignRight ? x - w : x; ctx.textAlign = 'left';
    for (k = 0; k < parts.length; k++) { font(parts[k]); ctx.fillText(parts[k][0], cx, y + (parts[k][3] || 0)); cx += ctx.measureText(parts[k][0]).width + (parts[k][4] || 0); }
  }

  function draw() {
    var now = performance.now(), fs = small ? 18 : 22, x, i, j;
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = 'middle';

    /* Ũ: the region swept by the fibres */
    ctx.beginPath();
    for (x = x0; x <= x1; x += 4) (x === x0 ? ctx.moveTo(x, top(x)) : ctx.lineTo(x, top(x)));
    for (x = x1; x >= x0; x -= 4) ctx.lineTo(x, bot(x));
    ctx.closePath();
    ctx.fillStyle = col.fill; ctx.fill();
    ctx.strokeStyle = col.mute; ctx.lineWidth = 1; ctx.stroke();

    /* U */
    ctx.beginPath();
    for (x = x0; x <= x1; x += 4) (x === x0 ? ctx.moveTo(x, base(x)) : ctx.lineTo(x, base(x)));
    ctx.strokeStyle = col.ink; ctx.lineWidth = 1.3; ctx.stroke();

    /* p : Ũ ↠ U, on the left */
    var ax = x0 - (small ? 18 : 26), ay0 = bot(x0) - height(x0) * 0.45, ay1 = base(x0) - 5;
    ctx.strokeStyle = col.ink; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(ax, ay0); ctx.lineTo(ax, ay1); ctx.stroke();
    [ay1, ay1 - 6].forEach(function (y) { ctx.beginPath(); ctx.moveTo(ax - 4, y - 6); ctx.lineTo(ax, y); ctx.lineTo(ax + 4, y - 6); ctx.stroke(); });
    ctx.fillStyle = col.ink;
    label([['p', fs, true]], ax - 8, (ay0 + ay1) / 2, true);
    label([['Ũ', fs, false]], ax - 8, ay0 + 2, true);
    label([['U', fs, false]], ax - 8, base(x0), true);

    /* fibres */
    var hot = hotIndex(now);
    for (i = 0; i < fibres.length; i++) {
      var f = fibres[i], isHot = i === hot;
      if (isHot) { ctx.strokeStyle = col.acc; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(f.x, f.t); ctx.lineTo(f.x, f.b); ctx.stroke(); }
      ctx.fillStyle = isHot ? col.acc : col.ink; ctx.globalAlpha = isHot ? 1 : 0.5;
      for (j = 0; j < f.pts.length; j++) { ctx.beginPath(); ctx.arc(f.x, f.pts[j].y, isHot ? 2.4 : 1.6, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;

    /* the chosen point of the base and the projection of its fibre to it */
    var h = fibres[hot], ub = base(h.x);
    ctx.strokeStyle = col.acc; ctx.setLineDash([2, 4]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(h.x, h.b + 4); ctx.lineTo(h.x, ub - 5); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = col.acc; ctx.beginPath(); ctx.arc(h.x, ub, 3.6, 0, 7); ctx.fill();
  }

  function loop() { step(); draw(); raf = requestAnimationFrame(loop); }
  function start() { if (running || SITE.reduced) return; running = true; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  function at(e) { var r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; if (SITE.reduced) draw(); }
  c.addEventListener('pointermove', at); c.addEventListener('pointerdown', at);
  c.addEventListener('pointerleave', function () { mouse.on = false; if (SITE.reduced) draw(); });
  addEventListener('resize', function () { build(); draw(); });

  build(); draw();
  if (document.fonts) document.fonts.ready.then(function () { draw(); });
  whileVisible(sec, start, stop);
})();
