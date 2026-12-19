/* Research · synthetic categories (Cisinski, Cnossen, Nguyen, Walde, Synthetic Category Theory).
   A schematic drawing with no text; the statements are in the box beside it.
   1. The walking morphism and the walking commutative triangle (small, on the left) map into a
      category (the shaded region): a morphism and a commutative triangle in it.
   2. Segal axiom: given two composable morphisms, the candidate composites close up into one —
      the category of composites is contractible.
   3. Associativity: the two ways of composing three morphisms are joined by an isomorphism.
   4. Rezk axiom: y slides back along the inverse onto x; the isomorphism becomes an identity loop. */
(function () {
  var c = document.querySelector('.synth-canvas');
  if (!c) return;
  var box = c.parentNode.querySelector('.defbox'), items = box ? box.querySelectorAll('.stages li') : [];
  var ctx = c.getContext('2d'), W, H, D, col = {}, running = false, raf = 0;
  var stage = 0, t0 = performance.now(), hold = 0, DUR = 5600;

  function colors() { col.ink = SITE.css('--ink'); col.mute = SITE.css('--mute'); col.acc = SITE.css('--acc'); col.gold = SITE.css('--gold'); col.card = SITE.css('--card'); }
  SITE.onTheme(function () { colors(); if (!running) draw(performance.now()); });
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function L(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }
  function build() { var s = fitCanvas(c); W = s.w; H = s.h; D = s.d; colors(); }

  function curve(a, b, bend) {
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
    var qx = mx - dy / l * bend, qy = my + dx / l * bend, out = [];
    for (var i = 0; i <= 28; i++) { var s = i / 28, u = 1 - s; out.push([u * u * a[0] + 2 * u * s * qx + s * s * b[0], u * u * a[1] + 2 * u * s * qy + s * s * b[1]]); }
    return out;
  }
  function edge(a, b, k, color, alpha, width, bend, dash) {
    if (k <= 0 || alpha < 0.02) return;
    var pts = curve(a, b, bend || 0), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy);
    if (l < 14) return;
    var s0 = Math.round(28 * 8 / l), s1 = Math.min(Math.round(28 * k), 28 - Math.round(28 * 8 / l));
    if (s1 <= s0) return;
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width || 1.3;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); for (var i = s0; i <= s1; i++) i === s0 ? ctx.moveTo(pts[i][0], pts[i][1]) : ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
    ctx.setLineDash([]);
    var e = pts[s1], e0 = pts[s1 - 1], ux = e[0] - e0[0], uy = e[1] - e0[1], m = Math.sqrt(ux * ux + uy * uy) || 1; ux /= m; uy /= m;
    ctx.beginPath(); ctx.moveTo(e[0] - ux * 8 - uy * 4.5, e[1] - uy * 8 + ux * 4.5); ctx.lineTo(e[0], e[1]); ctx.lineTo(e[0] - ux * 8 + uy * 4.5, e[1] - uy * 8 - ux * 4.5); ctx.stroke();
  }
  function poly(pts, color, alpha) {
    if (alpha < 0.01) return;
    ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
    pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fill();
  }
  function dot(p, r, color, alpha) { if (alpha < 0.02) return; ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); }
  /* the category: a soft region */
  function region(x, y, w, h, alpha) {
    ctx.globalAlpha = alpha; ctx.fillStyle = col.card; ctx.strokeStyle = col.mute; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, 7); ctx.fill(); ctx.globalAlpha = alpha * 0.6; ctx.stroke();
  }

  function draw(now) {
    var k = SITE.reduced ? 1 : Math.min(1, (now - t0) / (DUR * 0.8));
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
    var small = W < 560, r = small ? 4 : 5;

    if (stage === 0) {
      /* left: the walking morphism and the walking triangle; right: their images in a category */
      var lx = W * (small ? 0.14 : 0.13), Cx = W * 0.62, Cy = H * 0.5, Cw = W * (small ? 0.34 : 0.33), Ch = H * 0.42;
      region(Cx, Cy, Cw, Ch, 1);
      var m0 = [lx - 22, H * 0.28], m1 = [lx + 22, H * 0.28];
      var t0p = [lx - 24, H * 0.74], t1p = [lx, H * 0.62], t2p = [lx + 24, H * 0.74];
      var a1 = smooth(0, 0.2, k), a2 = smooth(0.45, 0.65, k);
      edge(m0, m1, a1, col.ink, 1, 1.3); dot(m0, 3.4, col.ink, a1); dot(m1, 3.4, col.ink, a1);
      poly([t0p, t1p, t2p], col.gold, 0.25 * a2); edge(t0p, t1p, a2, col.ink, 1, 1.2); edge(t1p, t2p, a2, col.ink, 1, 1.2); edge(t0p, t2p, a2, col.gold, 1, 1.2);
      [t0p, t1p, t2p].forEach(function (p) { dot(p, 3.4, col.ink, a2); });
      var x = [Cx - Cw * 0.6, Cy - Ch * 0.35], y = [Cx - Cw * 0.05, Cy - Ch * 0.6];
      var u = [Cx - Cw * 0.45, Cy + Ch * 0.5], v = [Cx + Cw * 0.05, Cy + Ch * 0.05], w = [Cx + Cw * 0.6, Cy + Ch * 0.35];
      edge([m1[0] + 10, m1[1]], [x[0] - 14, x[1]], smooth(0.12, 0.3, k), col.mute, 0.8, 1, -30, [3, 4]);
      edge(x, y, smooth(0.25, 0.42, k), col.acc, 1, 1.6); dot(x, r, col.ink, smooth(0.25, 0.3, k)); dot(y, r, col.ink, smooth(0.25, 0.3, k));
      edge([t2p[0] + 10, t2p[1]], [u[0] - 14, u[1]], smooth(0.58, 0.76, k), col.mute, 0.8, 1, 30, [3, 4]);
      var a3 = smooth(0.7, 0.95, k);
      poly([u, v, w], col.gold, 0.18 * a3); edge(u, v, a3, col.acc, 1, 1.5); edge(v, w, a3, col.acc, 1, 1.5); edge(u, w, a3, col.gold, 1, 1.6);
      [u, v, w].forEach(function (p) { dot(p, r, col.ink, a3); });
    }

    if (stage === 1) {
      /* Segal: the composites of two composable morphisms close up into one */
      var sc = Math.min(W, H * 1.5), x1 = [W / 2 - sc * 0.33, H * 0.7], y1 = [W / 2, H * 0.2], z1 = [W / 2 + sc * 0.33, H * 0.7];
      var open = smooth(0, 0.3, k), close = smooth(0.45, 0.85, k), sp = open * (1 - close), bends = [0, 1, -1, 2, -2];
      bends.forEach(function (b, i) { var pts = curve(x1, z1, b * 34 * sp); poly([y1].concat(pts), col.gold, i ? 0.04 * (1 - close) : 0.07 + 0.1 * close); });
      bends.forEach(function (b, i) { edge(x1, z1, 1, col.gold, i ? 0.75 * (1 - close * 0.95) : 1, i ? 1.1 : 1.6 + 0.4 * close, b * 34 * sp); });
      edge(x1, y1, 1, col.ink, 1, 1.4); edge(y1, z1, 1, col.ink, 1, 1.4);
      [x1, y1, z1].forEach(function (p) { dot(p, r, col.ink, 1); });
    }

    if (stage === 2) {
      /* associativity: two composites of three morphisms, joined by an isomorphism */
      var sx = Math.min(W * 0.36, H * 0.62), X = [W / 2 - sx, H * 0.66], Y = [W / 2 - sx * 0.35, H * 0.26], Z = [W / 2 + sx * 0.35, H * 0.26], Wp = [W / 2 + sx, H * 0.66];
      var a = smooth(0, 0.25, k), b2 = smooth(0.4, 0.75, k), bend = 46 * (1 - b2);
      /* the two intermediate composites, as dashed chords */
      edge(X, Z, a, col.mute, 0.7, 1, 0, [3, 4]); edge(Y, Wp, a, col.mute, 0.7, 1, 0, [3, 4]);
      var up = curve(X, Wp, -bend), dn = curve(X, Wp, bend);
      poly(up.concat(dn.slice().reverse()), col.acc, 0.12 * smooth(0.3, 0.5, k) * (1 - b2 * 0.6));
      edge(X, Wp, a, col.gold, 1, 1.5, -bend); edge(X, Wp, a, col.gold, 1, 1.5, bend);
      edge(X, Y, 1, col.ink, 1, 1.4); edge(Y, Z, 1, col.ink, 1, 1.4); edge(Z, Wp, 1, col.ink, 1, 1.4);
      [X, Y, Z, Wp].forEach(function (p) { dot(p, r, col.ink, 1); });
    }

    if (stage === 3) {
      /* Rezk: an isomorphism and its inverse form a circle through x and y (upper arc: x → y,
         lower arc: y → x). The object y slides back along the inverse until it reaches x: the
         isomorphism becomes the whole circle, a loop at x — an identity morphism. */
      var gap = Math.min(W * 0.2, 170), Rl = small ? 30 : 42, cyR = H * 0.5;
      var m = smooth(0.25, 0.85, k), show = smooth(0, 0.18, k);
      var rad = lerp(gap, Rl, m), X = [lerp(W / 2 - gap, W / 2 - Rl, m), cyR], C = [X[0] + rad, cyR];
      function at(a) { return [C[0] + rad * Math.cos(a), C[1] + rad * Math.sin(a)]; }
      var ay = lerp(2 * Math.PI, 3 * Math.PI, m);          // the angle of y; x sits at angle π
      function arc(a0, a1, color, alpha) {
        if (a1 - a0 < 0.05 || alpha < 0.02) return;
        ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = 1.6;
        var g0 = a0 + 10 / rad, g1 = a1 - 10 / rad; if (g1 <= g0) return;
        ctx.beginPath(); ctx.arc(C[0], C[1], rad, g0, g1); ctx.stroke();
        var am = (g0 + g1) / 2, q = at(am), ux = -Math.sin(am), uy = Math.cos(am);
        ctx.beginPath(); ctx.moveTo(q[0] - ux * 8 - uy * 4.5, q[1] - uy * 8 + ux * 4.5); ctx.lineTo(q[0], q[1]); ctx.lineTo(q[0] - ux * 8 + uy * 4.5, q[1] - uy * 8 - ux * 4.5); ctx.stroke();
      }
      ctx.globalAlpha = 0.07 * show; ctx.fillStyle = col.acc; ctx.beginPath(); ctx.arc(C[0], C[1], rad, 0, 7); ctx.fill();
      var cF = m > 0.97 ? col.gold : col.acc;
      if (m > 0.97) { ctx.globalAlpha = show; ctx.strokeStyle = col.gold; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(C[0], C[1], rad, Math.PI + 10 / rad, 3 * Math.PI - 10 / rad); ctx.stroke(); var q = at(2 * Math.PI); ctx.beginPath(); ctx.moveTo(q[0] - 4.5, q[1] - 8); ctx.lineTo(q[0], q[1]); ctx.lineTo(q[0] + 4.5, q[1] - 8); ctx.stroke(); }
      else { arc(Math.PI, ay, cF, show); arc(ay, 3 * Math.PI, col.acc, show * (1 - smooth(0.75, 0.95, m))); }
      dot(X, r, col.ink, show); if (m < 0.97) dot(at(ay), r, col.ink, show);
    }
    ctx.globalAlpha = 1;
  }

  function setStage(s, byHand) {
    stage = s; t0 = performance.now();
    if (byHand) hold = t0 + 15000;
    for (var i = 0; i < items.length; i++) items[i].classList.toggle('is-on', i === s);
    if (!running) draw(performance.now());
  }
  Array.prototype.forEach.call(items, function (li, i) {
    li.addEventListener('click', function () { setStage(i, true); });
    li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setStage(i, true); } });
  });
  function loop(now) {
    if (now - t0 > DUR && now > hold && !SITE.reduced) setStage((stage + 1) % 4);
    draw(now); raf = requestAnimationFrame(loop);
  }
  function start() { if (running || SITE.reduced) return; running = true; hold = 0; setStage(0); raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  addEventListener('resize', function () { build(); draw(performance.now()); });

  build(); if (SITE.reduced) setStage(1); else draw(performance.now());
  whileVisible(c.parentNode, start, stop);
})();
