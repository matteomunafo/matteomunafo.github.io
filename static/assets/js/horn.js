/* Research · higher category theory: inner horns and their fillers. A schematic drawing with no
   text; the definition and the four steps are in the box beside it.
   1. Two composable edges: an inner horn Λ²₁ in K.
   2. A filler Δ² → K: the 2-simplex appears together with its third edge, a composite.
   3. Fillers are not unique: several composites, each with its 2-simplex, side by side.
   4. n = 3: a tetrahedron; three faces form the inner horn Λ³₁, then the missing face and the
      interior are filled. */
(function () {
  var c = document.querySelector('.horn-canvas');
  if (!c) return;
  var box = c.parentNode.querySelector('.defbox'), items = box ? box.querySelectorAll('.stages li') : [];
  var ctx = c.getContext('2d'), W, H, D, col = {}, running = false, raf = 0;
  var stage = 0, t0 = performance.now(), hold = 0, DUR = 5200;

  function colors() { col.ink = SITE.css('--ink'); col.mute = SITE.css('--mute'); col.acc = SITE.css('--acc'); col.gold = SITE.css('--gold'); }
  SITE.onTheme(function () { colors(); if (!running) draw(performance.now()); });
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function build() { var s = fitCanvas(c); W = s.w; H = s.h; D = s.d; colors(); }

  function head(x, y, ux, uy, color, alpha) {
    ctx.globalAlpha = alpha; ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(x - ux * 8 - uy * 4.5, y - uy * 8 + ux * 4.5); ctx.lineTo(x, y); ctx.lineTo(x - ux * 8 + uy * 4.5, y - uy * 8 - ux * 4.5); ctx.stroke();
  }
  /* an edge from a to b, drawn up to the fraction k, bending by 'bend' (0 = straight) */
  function edge(a, b, k, color, alpha, width, bend) {
    if (k <= 0 || alpha < 0.02) return;
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy);
    var nx = -dy / L, ny = dx / L, qx = mx + nx * (bend || 0), qy = my + ny * (bend || 0);
    function P(s) { var u = 1 - s; return [u * u * a[0] + 2 * u * s * qx + s * s * b[0], u * u * a[1] + 2 * u * s * qy + s * s * b[1]]; }
    var s0 = 9 / L, s1 = Math.min(k, 1 - 9 / L);
    if (s1 <= s0) return;
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width || 1.3;
    ctx.beginPath();
    for (var i = 0; i <= 24; i++) { var p = P(s0 + (s1 - s0) * i / 24); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }
    ctx.stroke();
    var e = P(s1), e0 = P(s1 - 0.02), ux = e[0] - e0[0], uy = e[1] - e0[1], l = Math.sqrt(ux * ux + uy * uy) || 1;
    head(e[0], e[1], ux / l, uy / l, color, alpha);
  }
  function face(pts, color, alpha) {
    if (alpha < 0.01) return;
    ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
    pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fill();
  }
  function dot(p, r, color, alpha) { ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); }
  function curvePts(a, b, bend) {
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.sqrt(dx * dx + dy * dy);
    var qx = mx - dy / L * bend, qy = my + dx / L * bend, out = [];
    for (var i = 0; i <= 24; i++) { var s = i / 24, u = 1 - s; out.push([u * u * a[0] + 2 * u * s * qx + s * s * b[0], u * u * a[1] + 2 * u * s * qy + s * s * b[1]]); }
    return out;
  }

  function draw(now) {
    var k = SITE.reduced ? 1 : Math.min(1, (now - t0) / (DUR * 0.7));
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
    var small = W < 560, sc = Math.min(W, H * 1.5);
    var x = [W / 2 - sc * 0.34, H * 0.68], y = [W / 2, H * 0.2], z = [W / 2 + sc * 0.34, H * 0.68];

    if (stage < 3) {
      /* the inner horn: two composable edges */
      var g0 = stage === 0 ? smooth(0, 0.45, k) : 1, g1 = stage === 0 ? smooth(0.3, 0.75, k) : 1;
      if (stage === 0) { ctx.setLineDash([2, 5]); edge(x, z, 1, col.mute, 0.35 * smooth(0.7, 1, k), 1); ctx.setLineDash([]); }
      if (stage === 1) {
        face([x, y, z], col.gold, 0.16 * smooth(0, 0.5, k));
        edge(x, z, smooth(0.25, 0.85, k), col.gold, 1, 1.6);
      }
      if (stage === 2) {
        /* several composites, each the third edge of its own 2-simplex */
        var spread = smooth(0, 0.8, k), bends = [0, 1, -1, 2, -2].slice(0, small ? 3 : 5), step = (small ? 26 : 34) * spread;
        var wob = SITE.reduced ? 0 : Math.sin(now / 900) * 3 * spread;
        bends.forEach(function (b, i) {
          var pts = curvePts(x, z, b * step + (b ? wob * b : 0));
          face([y].concat(pts), col.gold, i ? 0.035 : 0.1);
        });
        bends.forEach(function (b, i) { edge(x, z, 1, col.gold, i ? 0.75 : 1, i ? 1.1 : 1.6, b * step + (b ? wob * b : 0)); });
      }
      edge(x, y, g0, col.ink, 1, 1.4);
      edge(y, z, g1, col.ink, 1, 1.4);
      [x, y, z].forEach(function (p) { dot(p, small ? 4 : 5, col.ink, 1); });
    } else {
      /* n = 3: the tetrahedron, turning slowly */
      var ang = SITE.reduced ? 0.6 : now / 4200, R = sc * 0.3, cxx = W / 2, cyy = H * 0.5;
      var V = [[-1, 0.55, -0.35], [-0.2, -0.85, 0.15], [0.35, 0.6, 0.9], [1, 0.25, -0.5]].map(function (v) {
        var ca = Math.cos(ang), sa = Math.sin(ang), X = v[0] * ca + v[2] * sa, Z = -v[0] * sa + v[2] * ca;
        var tilt = 0.35, Y = v[1] * Math.cos(tilt) - Z * Math.sin(tilt), Z2 = v[1] * Math.sin(tilt) + Z * Math.cos(tilt);
        var f = 1 / (1 + Z2 * 0.18);
        return [cxx + X * R * f, cyy + Y * R * f, Z2];
      });
      /* faces d0 = 123, d2 = 013, d3 = 012 form the horn; d1 = 023 is filled last */
      var horn = [[1, 2, 3], [0, 1, 3], [0, 1, 2]], miss = [0, 2, 3];
      horn.forEach(function (f, i) { face(f.map(function (j) { return V[j]; }), col.ink, 0.07 * smooth(0.05 + i * 0.12, 0.3 + i * 0.12, k)); });
      face(miss.map(function (j) { return V[j]; }), col.gold, 0.2 * smooth(0.6, 0.85, k));
      var E = [[0, 1], [1, 2], [2, 3], [0, 2], [1, 3], [0, 3]];
      E.forEach(function (e, i) {
        var spine = i < 3, last = e[0] === 0 && e[1] === 3;
        edge(V[e[0]], V[e[1]], spine ? 1 : smooth(0.1 + 0.1 * i, 0.4 + 0.1 * i, k), spine ? col.ink : col.gold, spine ? 1 : 0.85, spine ? 1.4 : 1.1);
      });
      V.forEach(function (p) { dot(p, small ? 3.6 : 4.6, col.ink, 1); });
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
