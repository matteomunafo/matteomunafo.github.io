/* The main theorem, as a loop. A schematic drawing with no text; every statement is in the
   box beside it, except the name of the ∞-topos T∞ at the point where the loop starts and ends.
   The picture is a triangulated disc, drawn to suggest a contractible space. Its points are tribes,
   its segments morphisms. Every tribe T is drawn together with its span T ← S(T) → R(T): the three
   tribes of the span are vertices of the disc from the very first step, and the two legs are edges.
   · Tribes inside the inner region carry universes (gold), together with their whole span.
   · Tribes on the outer ring do not; their span reaches inwards, to R(T), which is gold.
   1. The disc. 2. It is enlarged to the gold halo, the contractible category of all tribe
   presentations; inside it the gold part, tribes with universes, again a disc, homotopic to the
   halo. 3. The spans, already there,
   are highlighted. 4. Along the spans the outer ring slides onto the gold disc (T, S(T) ↦ R(T)):
   what is left are tribes with universes, joined by morphisms that need not preserve them (dashed).
   5. Each such morphism is replaced by a span of morphisms that do preserve them (solid). Then one
   tribe Y is singled out (accent): the tribes it maps to, its comma category, contract onto Y along
   these spans (Quillen's Theorem A). The gold disc then expands back to the whole halo: the inclusion
   is an equivalence. Finally the halo, contractible, contracts to a point. */
(function () {
  var sec = document.querySelector('.theorem'), c = document.querySelector('.galaxy');
  if (!sec || !c) return;
  var ctx = c.getContext('2d'), steps = sec.querySelectorAll('.step');
  var W, H, D, cx, cy, A, B, phone, V = [], spans = [], E = [], F = [], RE = [], Y = -1, NB = {}, col = {};
  var mouse = { x: -1, y: -1, on: false }, running = false, raf = 0, p = 0, phase = 0, hot = null;

  function colors() { col.ink = SITE.css('--ink'); col.mute = SITE.css('--mute'); col.acc = SITE.css('--acc'); col.gold = SITE.css('--gold'); }
  SITE.onTheme(function () { colors(); if (!running) draw(performance.now()); });
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  /* Delaunay triangulation (Bowyer–Watson) */
  function delaunay(P) {
    var big = 1e5, pts = P.concat([[-big, -big], [big, -big], [0, big]]), n = P.length, tris = [[n, n + 1, n + 2]];
    function circ(t) {
      var a = pts[t[0]], b = pts[t[1]], c = pts[t[2]], d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
      var ux = ((a[0] * a[0] + a[1] * a[1]) * (b[1] - c[1]) + (b[0] * b[0] + b[1] * b[1]) * (c[1] - a[1]) + (c[0] * c[0] + c[1] * c[1]) * (a[1] - b[1])) / d;
      var uy = ((a[0] * a[0] + a[1] * a[1]) * (c[0] - b[0]) + (b[0] * b[0] + b[1] * b[1]) * (a[0] - c[0]) + (c[0] * c[0] + c[1] * c[1]) * (b[0] - a[0])) / d;
      return [ux, uy, (a[0] - ux) * (a[0] - ux) + (a[1] - uy) * (a[1] - uy)];
    }
    for (var i = 0; i < n; i++) {
      var q = pts[i], bad = [], keep = [];
      tris.forEach(function (t) { var C = t.c || (t.c = circ(t)); ((q[0] - C[0]) * (q[0] - C[0]) + (q[1] - C[1]) * (q[1] - C[1]) < C[2] ? bad : keep).push(t); });
      var cnt = {};
      bad.forEach(function (t) { [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]].forEach(function (e) { var k = Math.min(e[0], e[1]) + ':' + Math.max(e[0], e[1]); cnt[k] = (cnt[k] || 0) + 1; }); });
      bad.forEach(function (t) { [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]].forEach(function (e) { if (cnt[Math.min(e[0], e[1]) + ':' + Math.max(e[0], e[1])] === 1) keep.push([e[0], e[1], i]); }); });
      tris = keep;
    }
    return tris.filter(function (t) { return t[0] < n && t[1] < n && t[2] < n; }).map(function (t) { return [t[0], t[1], t[2]]; });
  }
  function key(a, b) { return Math.min(a, b) + ':' + Math.max(a, b); }

  /* one attempt at a layout; returns null unless every span leg is an edge and the gold part is a disc */
  function attempt(seed) {
    var r = rng(seed), kin = phone ? 2 : 4, kout = phone ? 8 : 11, sw = phone ? 0.2 : 0.16, sh = phone ? 0.15 : 0.13;
    var verts = [], sp = [];
    function add(x, y, gold) { verts.push({ ux: x, uy: y, gold: gold, ph: r() * 6.28 }); return verts.length - 1; }
    /* inner spans: tribes with universes */
    var bases = [];
    for (var tries = 0; bases.length < kin && tries < 500; tries++) {
      var a = r() * 6.28, rad = Math.sqrt(r()) * 0.3, bx = Math.cos(a) * rad, by = Math.sin(a) * rad;
      if (bases.every(function (b) { return (b[0] - bx) * (b[0] - bx) + (b[1] - by) * (b[1] - by) > 0.09; })) bases.push([bx, by]);
    }
    bases.forEach(function (b) {
      sp.push({ T: add(b[0] - sw / 2, b[1] + sh / 3, true), S: add(b[0], b[1] - sh * 2 / 3, true), R: add(b[0] + sw / 2, b[1] + sh / 3, true), gold: true });
    });
    /* outer spans: T on the rim, R inwards */
    var off = r() * 6.28;
    for (var j = 0; j < kout; j++) {
      var th = off + 6.28 * j / kout + (r() - 0.5) * 0.25, d = (6.28 / kout) * 0.32;
      sp.push({ T: add(Math.cos(th) * 1.0, Math.sin(th) * 1.0, false), S: add(Math.cos(th + d) * 0.8, Math.sin(th + d) * 0.8, false), R: add(Math.cos(th) * 0.6, Math.sin(th) * 0.6, true), gold: false });
    }
    var P = verts.map(function (v) { return [v.ux * A, v.uy * B]; }), T = delaunay(P), es = {};
    T.forEach(function (t) { es[key(t[0], t[1])] = 1; es[key(t[1], t[2])] = 1; es[key(t[2], t[0])] = 1; });
    if (!sp.every(function (s) { return es[key(s.S, s.T)] && es[key(s.S, s.R)]; })) return null;
    /* the gold part: connected, and Euler characteristic 1 (a planar complex: then it has no holes) */
    var gv = verts.map(function (v) { return v.gold; }), ge = Object.keys(es).filter(function (k) { var ab = k.split(':'); return gv[+ab[0]] && gv[+ab[1]]; });
    var gf = T.filter(function (t) { return gv[t[0]] && gv[t[1]] && gv[t[2]]; });
    var nv = gv.filter(Boolean).length;
    if (nv - ge.length + gf.length !== 1) return null;
    var par = verts.map(function (_, i) { return i; });
    function find(i) { return par[i] === i ? i : (par[i] = find(par[i])); }
    ge.forEach(function (k) { var ab = k.split(':'); par[find(+ab[0])] = find(+ab[1]); });
    var roots = {}; verts.forEach(function (v, i) { if (v.gold) roots[find(i)] = 1; });
    if (Object.keys(roots).length !== 1) return null;
    return { V: verts, spans: sp, E: Object.keys(es).map(function (k) { return k.split(':').map(Number); }), F: T };
  }

  function build() {
    var s = fitCanvas(c); W = s.w; H = s.h; D = s.d; phone = W < 760;
    if (phone) { cx = W * 0.5; cy = H * 0.53; A = W * 0.42; B = H * 0.36; }
    else { cx = W * 0.68; cy = H * 0.52; A = Math.min(W * 0.25, 440); B = H * 0.36; }
    var got = null;
    for (var seed = 7; !got && seed < 3000; seed++) got = attempt(seed * 7919);
    if (!got) return;
    V = got.V; spans = got.spans; E = got.E; F = got.F;
    V.forEach(function (v, i) { v.span = null; });
    spans.forEach(function (s, i) { V[s.T].span = V[s.S].span = V[s.R].span = i; });
    /* the morphisms left once every tribe has slid onto its R(T): one per pair of distinct R's */
    var seen = {}; RE = [];
    E.forEach(function (e) {
      var a = spans[V[e[0]].span].R, b = spans[V[e[1]].span].R, k = key(a, b);
      if (a !== b && !seen[k]) { seen[k] = 1; RE.push([Math.min(a, b), Math.max(a, b)]); }
    });
    /* the tribe Y of step 5: the R(T) closest to the centre with at least three neighbours */
    var deg = {}; RE.forEach(function (e) { deg[e[0]] = (deg[e[0]] || 0) + 1; deg[e[1]] = (deg[e[1]] || 0) + 1; });
    Y = -1; var bd = 1e9;
    Object.keys(deg).forEach(function (k) { var v = V[+k], d = v.ux * v.ux + v.uy * v.uy; if (deg[k] >= 3 && d < bd) { bd = d; Y = +k; } });
    NB = {}; RE.forEach(function (e) { if (e[0] === Y) NB[e[1]] = 1; if (e[1] === Y) NB[e[0]] = 1; });
    colors();
  }

  /* the animation is a loop in time: it starts from the point T∞, the disc of tribes unfolds
     from it, and at the end the contracted disc becomes T∞ again */
  var CYCLE = 32000, t0 = performance.now(), STARTS = [0, 0.19, 0.34, 0.51, 0.7], STILL = [0.16, 0.31, 0.48, 0.66, 0.9];
  var nav = sec.querySelectorAll('.step-nav button');
  function progress(now) { return SITE.reduced ? p : ((now - t0) % CYCLE) / CYCLE; }
  function jump(i) { if (SITE.reduced) { p = STILL[i]; setPhase(); draw(performance.now()); } else t0 = performance.now() - STARTS[i] * CYCLE - 30; }
  Array.prototype.forEach.call(nav, function (b, i) { b.addEventListener('click', function () { jump(i); }); });
  function setPhase() {
    phase = p < 0.19 ? 0 : p < 0.34 ? 1 : p < 0.51 ? 2 : p < 0.7 ? 3 : 4;
    for (var i = 0; i < steps.length; i++) steps[i].classList.toggle('is-on', i === phase);
    for (i = 0; i < nav.length; i++) { nav[i].classList.toggle('is-on', i === phase); nav[i].setAttribute('aria-pressed', i === phase ? 'true' : 'false'); }
  }

  function arrow(a, b, color, alpha, width) {
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.sqrt(dx * dx + dy * dy);
    if (d < 12 || alpha < 0.02) return;
    var ux = dx / d, uy = dy / d, x0 = a[0] + ux * 5, y0 = a[1] + uy * 5, x1 = b[0] - ux * 6, y1 = b[1] - uy * 6;
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1 - ux * 6 - uy * 3.5, y1 - uy * 6 + ux * 3.5); ctx.lineTo(x1, y1); ctx.lineTo(x1 - ux * 6 + uy * 3.5, y1 - uy * 6 - ux * 3.5); ctx.stroke();
  }
  function line(a, b, color, alpha, width) {
    if (alpha < 0.02) return;
    ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  }
  function dot(P, r, color, alpha) { if (alpha < 0.02) return; ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(P[0], P[1], r, 0, 7); ctx.fill(); }

  var pos = [];
  function draw(now) {
    if (!V.length) return;
    var t = SITE.reduced ? 0 : now / 1000;
    var pe = p;
    var grow = smooth(0.012, 0.09, pe);                    // the disc unfolds from T∞
    var sub = smooth(0.19, 0.23, pe), sp = smooth(0.34, 0.38, pe) * (1 - smooth(0.62, 0.66, pe));
    var merge = smooth(0.52, 0.62, pe), fall = smooth(0.9, 0.935, pe), back = smooth(0.94, 0.975, pe), f = (1 - fall) * grow;
    var appr = smooth(0.705, 0.735, pe), strict = smooth(0.735, 0.755, pe);   // step 5: morphisms approximated by spans
    var qa = smooth(0.76, 0.775, pe), qc = smooth(0.795, 0.85, pe);       // step 5: the comma category of Y contracts onto Y
    var ex = smooth(0.862, 0.89, pe);    // step 5: the gold disc of tribes with universes expands back to the whole halo
    var dimNon = 0.5 * sub * (1 - smooth(0.34, 0.38, pe));   // step 2: tribes without universes recede a little
    /* positions: T and S(T) slide onto R(T) along the span, then everything contracts */
    pos = V.map(function (v) {
      var s = spans[v.span], R = V[s.R], w = Math.cos(t * 0.5 + v.ph) * 1.2;
      var mg = merge * (1 - ex), q = qc * (1 - ex), ux = lerp(v.ux, R.ux, mg), uy = lerp(v.uy, R.uy, mg);
      if (q > 0 && NB[s.R]) { ux = lerp(ux, V[Y].ux, q); uy = lerp(uy, V[Y].uy, q); }
      var x = cx + ux * A + w, y = cy + uy * B + w * 0.6;
      return [cx + (x - cx) * f, cy + (y - cy) * f];
    });
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.clearRect(0, 0, W, H);
    var gone = (fall > 0.97 ? 0 : 1) * smooth(0.012, 0.05, pe), goldAll = merge > 0.97;

    /* step 2 on: the gold halo, the larger contractible category of all tribe presentations of T∞,
       drawn as the convex hull of the tribes pushed outwards; it follows them as they slide in */
    var halo = sub * gone * (1 - fall);
    if (halo > 0.02) {
      var P = pos.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }), lo = [], hi = [];
      function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
      P.forEach(function (q) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); });
      P.slice().reverse().forEach(function (q) { while (hi.length > 1 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); });
      var hull = lo.slice(0, -1).concat(hi.slice(0, -1)), n = hull.length, pad = (phone ? 11 : 16) * (0.6 + 0.4 * f);
      ctx.beginPath();
      for (var k = 0; k < n; k++) {
        var a = hull[k], b = hull[(k + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
        var nx = dy / L, ny = -dx / L, a0 = Math.atan2(ny, nx);
        var c = hull[(k + n - 1) % n], hx = a[0] - c[0], hy = a[1] - c[1], M = Math.hypot(hx, hy) || 1;
        ctx.arc(a[0], a[1], pad, Math.atan2(-hx / M, hy / M), a0, false);
        ctx.lineTo(b[0] + nx * pad, b[1] + ny * pad);
      }
      ctx.closePath();
      ctx.globalAlpha = 0.08 * halo; ctx.fillStyle = col.gold; ctx.fill();
      ctx.globalAlpha = 0.5 * halo; ctx.strokeStyle = col.gold; ctx.lineWidth = 1; ctx.stroke();
    }
    /* 2-cells */
    F.forEach(function (tr) {
      var g = V[tr[0]].gold && V[tr[1]].gold && V[tr[2]].gold;
      var color = (g && sub > 0.5) || goldAll ? col.gold : col.ink, alpha = ((g && sub > 0.5) || goldAll ? 0.13 : 0.05 * (1 - 0.5 * dimNon)) * gone;
      if (alpha < 0.01) return;
      ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath();
      ctx.moveTo(pos[tr[0]][0], pos[tr[0]][1]); ctx.lineTo(pos[tr[1]][0], pos[tr[1]][1]); ctx.lineTo(pos[tr[2]][0], pos[tr[2]][1]); ctx.closePath(); ctx.fill();
    });
    /* morphisms */
    var legs = {};
    spans.forEach(function (s) { legs[key(s.S, s.T)] = 1; legs[key(s.S, s.R)] = 1; });
    var g2 = gone * (1 - smooth(0, 0.3, ex));     // the dashed morphisms and their spans fade first
    if (goldAll && ex < 0.98) RE.forEach(function (e) {
      /* dashed: a morphism between tribes with universes that need not preserve them;
         it becomes solid once it is replaced by a span of morphisms that do */
      var a = pos[e[0]], b = pos[e[1]], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.sqrt(dx * dx + dy * dy);
      if (d < 4) return;
      var star = qa > 0.5 && ex < 0.02 && (e[0] === Y || e[1] === Y), cs = star ? col.acc : col.gold;
      ctx.setLineDash([3, 3]);
      line(a, b, col.gold, 0.55 * (1 - strict) * g2, 0.8);
      ctx.setLineDash([]);
      if (appr > 0.02) {
        var o = Math.min(12, 0.2 * d) * appr, m = [(a[0] + b[0]) / 2 - dy / d * o, (a[1] + b[1]) / 2 + dx / d * o];
        var al = appr * 0.75 * g2;
        arrow(m, a, cs, star ? 0.95 * g2 : al, star ? 1.2 : 0.9); arrow(m, b, cs, star ? 0.95 * g2 : al, star ? 1.2 : 0.9);
        dot(m, phone ? 2.2 : 2.6, cs, star ? g2 : al);
      }
    });
    if (!goldAll || ex > 0.02) E.forEach(function (e) {
      if (legs[key(e[0], e[1])] && sp > 0.02) return;      // drawn below, as arrows
      var g = V[e[0]].gold && V[e[1]].gold;
      var gold = (g && sub > 0.5) || goldAll;
      var alpha = (gold ? 0.55 : 0.4 * (1 - 0.6 * dimNon)) * (1 - 0.55 * sp) * gone * (goldAll ? smooth(0.4, 1, ex) : 1);
      line(pos[e[0]], pos[e[1]], gold ? col.gold : col.mute, alpha, 0.8);
    });
    /* the spans, highlighted (they were edges of the disc all along) */
    if (sp > 0.02) spans.forEach(function (s, i) {
      var on = i === hot, c0 = on ? col.acc : s.gold ? col.gold : col.ink, a = (on ? 1 : 0.85) * (0.25 + 0.75 * sp) * gone, w = on ? 1.7 : 1.2;
      arrow(pos[s.S], pos[s.T], c0, a, w); arrow(pos[s.S], pos[s.R], c0, a, w);
    });
    /* tribes */
    V.forEach(function (v, i) {
      var on = hot !== null && v.span === hot && phase < 3, gold = (v.gold && sub > 0.5) || goldAll;
      var a = (v.gold ? 1 : 1 - 0.55 * dimNon) * gone, r = (on ? 4.4 : 3.2) * (phone ? 0.9 : 1);
      var Ri = spans[v.span].R, inStar = goldAll && qa > 0.5 && ex < 0.02 && (Ri === Y || NB[Ri]);
      dot(pos[i], r, on || inStar ? col.acc : gold ? col.gold : col.ink, a);
    });
    /* Y, ringed, and its comma category (Y ↓ i), shaded, which contracts onto it */
    if (Y >= 0 && goldAll && qa > 0.02 && fall < 0.5) {
      var yo = qa * (1 - smooth(0, 0.3, ex)), Yp = pos[Y];
      var ring = Object.keys(NB).map(function (k) { return pos[+k]; }).sort(function (a, b) {
        return Math.atan2(a[1] - Yp[1], a[0] - Yp[0]) - Math.atan2(b[1] - Yp[1], b[0] - Yp[0]); });
      if (ring.length > 2) {
        ctx.globalAlpha = 0.16 * yo; ctx.fillStyle = col.acc; ctx.beginPath();
        ring.forEach(function (q, k) { k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.6 * yo; ctx.strokeStyle = col.acc; ctx.lineWidth = 1; ctx.setLineDash([2, 3]); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.globalAlpha = yo; ctx.strokeStyle = col.acc; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(Yp[0], Yp[1], 9, 0, 7); ctx.stroke();
      /* names, set like T∞: Y beside its ring; (Y ↓ i) above the shaded region while it is still there */
      var fy = phone ? 15 : 18;
      ctx.fillStyle = col.acc; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      ctx.font = 'italic 400 ' + fy + 'px "STIX Two Text", serif'; ctx.fillText('Y', Yp[0] + 12, Yp[1] - 10);
      var top = ring.reduce(function (m, q) { return q[1] < m[1] ? q : m; }, Yp), lc = yo * (1 - smooth(0.4, 0.9, qc));
      if (lc > 0.02 && ring.length > 2) {
        ctx.globalAlpha = lc; ctx.textAlign = 'center'; ctx.font = 'italic 400 ' + fy + 'px "STIX Two Text", serif';
        ctx.fillText('(Y ↓ i)', top[0], top[1] - 12); ctx.textAlign = 'left';
      }
    }
    /* the contracted disc is a point; it turns back into T∞, where the loop starts again */
    if (fall > 0.9) dot([cx, cy], 5, col.gold, smooth(0.9, 1, fall) * (1 - back));
    var tinf = Math.max(1 - smooth(0.012, 0.06, pe), back);
    if (tinf > 0.02) {
      dot([cx, cy], 4.5, col.acc, tinf);
      ctx.globalAlpha = tinf; ctx.strokeStyle = col.acc; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(cx, cy, 10 + 4 * (1 - tinf), 0, 7); ctx.stroke();
      /* its name, T∞, set like the text: STIX, upright T with ∞ as a subscript */
      var fs = phone ? 18 : 22, lx = cx + 20, ly = cy - 4;
      ctx.fillStyle = col.acc; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      ctx.font = '400 ' + fs + 'px "STIX Two Text", "STIX Two Math", serif'; ctx.fillText('T', lx, ly + fs * 0.35);
      var tw = ctx.measureText('T').width;
      ctx.font = '400 ' + Math.round(fs * 0.68) + 'px "STIX Two Math", serif'; ctx.fillText('∞', lx + tw + 1, ly + fs * 0.55);
    }
    ctx.globalAlpha = 1;
  }

  /* hovering a tribe highlights its span; nothing is written */
  function pick() {
    if (!mouse.on || phase >= 3 || !pos.length) return null;
    var best = phone ? 26 * 26 : 18 * 18, bi = null;
    pos.forEach(function (P, i) {
      if (phase === 1 && !V[i].gold) return;
      var d = (P[0] - mouse.x) * (P[0] - mouse.x) + (P[1] - mouse.y) * (P[1] - mouse.y); if (d < best) { best = d; bi = V[i].span; }
    });
    return bi;
  }

  function loop(now) {
    p = progress(now); setPhase();
    hot = pick(); draw(now);
    c.style.cursor = hot !== null ? 'pointer' : '';
    raf = requestAnimationFrame(loop);
  }
  function start() { if (running || SITE.reduced) return; running = true; t0 = performance.now(); raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  var host = c.parentNode;
  function at(e) { var r = c.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; }
  host.addEventListener('pointermove', at); host.addEventListener('pointerdown', at);
  host.addEventListener('pointerleave', function () { mouse.on = false; });
  addEventListener('resize', function () { build(); });

  build(); p = SITE.reduced ? STILL[2] : 0; setPhase(); draw(performance.now());
  whileVisible(sec, start, stop);
})();
