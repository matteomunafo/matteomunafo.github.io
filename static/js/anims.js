/* Animated figures: homotopy and path objects, univalent universes,
   and the proof of the comparison theorem. Each figure is drawn in SVG
   and played as a sequence of captioned scenes. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var uid = 0;

  /* ---------- small helpers ---------- */
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function clamp(x, a, b) { a = a === undefined ? 0 : a; b = b === undefined ? 1 : b; return Math.max(a, Math.min(b, x)); }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function lerp(a, b, s) { return a + (b - a) * s; }
  function op(e, v) { e.setAttribute('opacity', v.toFixed(3)); }
  /* Text with simple markup: _{sub} and ^{sup}; words in *stars* are upright */
  function label(parent, x, y, s, cls, anchor) {
    var t = el('text', { x: x, y: y, 'class': cls || 'a-math', 'text-anchor': anchor || 'middle' }, parent);
    var re = /([_^])\{([^}]*)\}|\*([^*]*)\*|([^_^*]+|[_^*])/g, m;
    while ((m = re.exec(s))) {
      if (m[1]) {
        var sp = el('tspan', { 'baseline-shift': m[1] === '_' ? 'sub' : 'super', 'font-size': '68%' }, t);
        sp.textContent = m[2];
      } else if (m[3] !== undefined) {
        var u = el('tspan', { 'class': 'a-up' }, t); u.textContent = m[3];
      } else {
        t.appendChild(document.createTextNode(m[4]));
      }
    }
    return t;
  }
  function markers(svg) {
    var id = 'a' + (++uid), defs = el('defs', null, svg);
    [['ink', 'a-fill-ink'], ['acc', 'a-fill-acc']].forEach(function (p) {
      var m = el('marker', { id: id + p[0], viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 11, markerHeight: 11, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, defs);
      el('path', { d: 'M1,1.5 L8.5,5 L1,8.5', 'class': p[1] + ' a-tip' }, m);
      var m2 = el('marker', { id: id + p[0] + '2', viewBox: '0 0 14 10', refX: 12.5, refY: 5, markerWidth: 15, markerHeight: 11, markerUnits: 'userSpaceOnUse', orient: 'auto-start-reverse' }, defs);
      el('path', { d: 'M1,1.5 L8.5,5 L1,8.5 M5,1.5 L12.5,5 L5,8.5', 'class': p[1] + ' a-tip' }, m2);
    });
    return function (kind, two) { return 'url(#' + id + kind + (two ? '2' : '') + ')'; };
  }
  /* An arrow that draws itself in; p in [0,1] */
  function arrow(parent, d, mk, cls, two) {
    var path = el('path', { d: d, 'class': cls || 'a-arrow' }, parent);
    var len = null, end = mk(/acc/.test(cls || '') ? 'acc' : 'ink', two);
    return {
      node: path,
      set: function (p) {
        if (len === null) { try { len = path.getTotalLength(); } catch (e) { len = 0; } }
        if (!len) { op(path, p); path.setAttribute('marker-end', p > 0.9 ? end : ''); return; }
        path.style.strokeDasharray = len + ' ' + len;
        path.style.strokeDashoffset = (len * (1 - p)).toFixed(2);
        path.setAttribute('marker-end', p > 0.97 ? end : '');
        op(path, p > 0 ? 1 : 0);
      }
    };
  }
  function qpath(ax, ay, cx, cy, bx, by) { return 'M' + ax + ',' + ay + ' Q' + cx + ',' + cy + ' ' + bx + ',' + by; }
  function qpt(ax, ay, cx, cy, bx, by, s) {
    var u = 1 - s;
    return [u * u * ax + 2 * u * s * cx + s * s * bx, u * u * ay + 2 * u * s * cy + s * s * by];
  }
  /* A closed loop: a slightly wobbly ring, the picture of a fibre */
  function loopPts(cx, cy, R, sx, sy, eps, k, phi, n) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var th = 2 * Math.PI * i / n, r = R * (1 + eps * Math.sin(k * th + phi));
      pts.push([cx + r * Math.cos(th) * sx, cy + r * Math.sin(th) * sy]);
    }
    return pts;
  }
  function closed(pts) {
    return 'M' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L') + ' Z';
  }

  /* ---------- the player ---------- */
  function Player(fig, spec) {
    var stage = fig.querySelector('.anim-stage');
    var cap = fig.querySelector('.anim-cap');
    var svg = el('svg', { viewBox: '0 0 640 ' + spec.h, 'class': 'anim-svg', 'aria-hidden': 'true' }, stage);
    var draw = spec.build(svg);
    var scenes = spec.scenes, T = scenes[scenes.length - 1].t1;
    var ctrl = document.createElement('div'); ctrl.className = 'anim-ctrl';
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'anim-play';
    ctrl.appendChild(btn);
    var dots = scenes.map(function (s, i) {
      var d = document.createElement('button');
      d.type = 'button'; d.className = 'anim-dot'; d.setAttribute('aria-label', 'Step ' + (i + 1));
      d.addEventListener('click', function () { go(i); });
      ctrl.appendChild(d); return d;
    });
    fig.insertBefore(ctrl, cap);

    var t = 0, playing = !REDUCE, visible = false, last = null, hold = 0, cur = -1;
    function sceneAt(x) { for (var i = scenes.length - 1; i >= 0; i--) if (x >= scenes[i].t0) return i; return 0; }
    function render() {
      draw(t);
      var k = sceneAt(t);
      if (k !== cur) {
        cur = k;
        cap.innerHTML = scenes[k].cap;
        cap.classList.remove('is-new'); void cap.offsetWidth; cap.classList.add('is-new');
        dots.forEach(function (d, i) { d.classList.toggle('is-on', i === k); });
      }
      btn.textContent = playing ? 'Pause' : (t >= T ? 'Replay' : 'Play');
      btn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    }
    function go(i) {
      var s = scenes[i];
      t = playing ? s.t0 : s.t1 - 0.001; hold = 0; render();
    }
    btn.addEventListener('click', function () {
      if (!playing && t >= T) t = 0;
      playing = !playing; last = null; render();
    });
    function frame(now) {
      if (last === null) last = now;
      var dt = Math.min((now - last) / 1000, 0.1); last = now;
      if (playing && visible) {
        if (t < T) t = Math.min(T, t + dt);
        else { hold += dt; if (hold > 3) { t = 0; hold = 0; } }
        render();
      }
      requestAnimationFrame(frame);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; last = null; }, { threshold: 0.35 }).observe(fig);
    } else visible = true;
    if (REDUCE) t = scenes[0].t1 - 0.001;
    render();
    requestAnimationFrame(frame);
  }

  /* =========================================================
     1. Homotopy, and the parallel with path objects
     ========================================================= */
  var HOMOTOPY = {
    h: 300,
    scenes: [
      { t0: 0, t1: 4.5, cap: 'Two paths <i>f</i> and <i>g</i> from <i>a</i> to <i>b</i> in a space <i>Y</i>, that is, two maps <i>X</i> → <i>Y</i> with <i>X</i> = [0, 1].' },
      { t0: 4.5, t1: 11, cap: 'A <b>homotopy</b> <i>H</i>: <i>f</i> ⇒ <i>g</i> deforms one path into the other continuously: at time <i>t</i> it is the path <i>H</i>(−, <i>t</i>).' },
      { t0: 11, t1: 15.5, cap: 'A path <i>k</i> on the other side of the hole is not homotopic to <i>g</i>: the deformation would have to tear across the hole.' },
      { t0: 15.5, t1: 21.5, cap: 'Read <i>H</i> the other way: for each point <i>s</i>, <i>t</i> ↦ <i>H</i>(<i>s</i>, <i>t</i>) is a path from <i>f</i>(<i>s</i>) to <i>g</i>(<i>s</i>). So <i>H</i> is one map into the space of paths.' },
      { t0: 21.5, t1: 28, cap: 'The <b>path space</b> <i>Y</i><sup><i>I</i></sup> sends a path to its two ends. A homotopy <i>f</i> ⇒ <i>g</i> is exactly a lift of (<i>f</i>, <i>g</i>) through (ev<sub>0</sub>, ev<sub>1</sub>).' },
      { t0: 28, t1: 35, cap: 'In a tribe there is no interval. A <b>path object</b> is any factorization <i>Y</i> → <i>PY</i> ↠ <i>Y</i> × <i>Y</i> of the diagonal by a weak equivalence and a fibration; homotopies are lifts through it.' },
      { t0: 35, t1: 42, cap: 'Univalence is an instance of the same picture: a universe <i>p</i>: <i>Ũ</i> ↠ <i>U</i> is univalent when Eq(<i>Ũ</i>) ↠ <i>U</i> × <i>U</i> is a path object for <i>U</i> (Definition 1.14 of the manuscript).' }
    ],
    build: function (svg) {
      var mk = markers(svg);
      var A = [110, 200], B = [530, 200], CF = 300, CG = 176, CK = 10, CX = 320;
      var space = el('g', null, svg);
      el('path', { d: 'M70,150 C70,60 200,35 320,40 C450,45 575,70 575,150 C575,235 450,272 320,270 C190,268 70,240 70,150Z', 'class': 'a-region' }, space);
      var hole = el('circle', { cx: 320, cy: 150, r: 28, 'class': 'a-hole' }, space);
      label(space, 100, 88, 'Y', 'a-math a-big');
      var sweep = el('path', { 'class': 'a-sweep' }, space);
      var ghosts = [];
      for (var i = 1; i < 6; i++) ghosts.push(el('path', { d: qpath(A[0], A[1], CX, lerp(CF, CG, i / 6), B[0], B[1]), 'class': 'a-ghost' }, space));
      var pk = el('path', { d: qpath(A[0], A[1], CX, CK, B[0], B[1]), 'class': 'a-curve a-dashed' }, space);
      var lk = label(space, 320, 92, 'k');
      var pf = el('path', { d: qpath(A[0], A[1], CX, CF, B[0], B[1]), 'class': 'a-curve' }, space);
      var pg = el('path', { d: qpath(A[0], A[1], CX, CG, B[0], B[1]), 'class': 'a-curve a-acc-stroke' }, space);
      var ph = el('path', { 'class': 'a-curve a-acc-stroke a-thick' }, space);
      var lf = label(space, 186, 254, 'f'), lg = label(space, 432, 181, 'g', 'a-math a-acc-text');
      var cross = label(space, 320, 194, '×', 'a-math a-acc-text a-huge');
      var tracks = [];
      for (var j = 1; j <= 7; j++) {
        var s = j / 8, x = A[0] + 420 * s, yf = 200 + 200 * s * (1 - s), yg = 200 - 48 * s * (1 - s);
        var ln = el('line', { x1: x, y1: yf, x2: x, y2: yg, 'class': 'a-track' }, space);
        var dot = el('circle', { cx: x, cy: yf, r: 3.2, 'class': 'a-dot-acc' }, space);
        tracks.push({ ln: ln, dot: dot, yf: yf, yg: yg, x: x });
      }
      var lH = label(space, 382, 224, 'H(s, −)', 'a-math a-small', 'start');
      el('circle', { cx: A[0], cy: A[1], r: 4, 'class': 'a-dot' }, space);
      el('circle', { cx: B[0], cy: B[1], r: 4, 'class': 'a-dot' }, space);
      label(space, A[0] - 14, A[1] + 5, 'a', 'a-math', 'end');
      label(space, B[0] + 14, B[1] + 5, 'b', 'a-math', 'start');
      var tval = label(svg, 600, 30, '', 'a-math a-small', 'end');

      /* the diagram on the right */
      var dg = el('g', null, svg);
      var P = { X: [400, 95], PY: [580, 95], YY: [580, 235] };
      var nodes = {
        X: [label(dg, P.X[0], P.X[1] + 7, 'X'), label(dg, P.X[0], P.X[1] + 7, 'Y'), label(dg, P.X[0], P.X[1] + 7, 'U')],
        PY: [label(dg, P.PY[0], P.PY[1] + 7, 'Y^{I}'), label(dg, P.PY[0], P.PY[1] + 7, 'PY'), label(dg, P.PY[0], P.PY[1] + 7, '*Eq*(Ũ)')],
        YY: [label(dg, P.YY[0], P.YY[1] + 7, 'Y × Y'), label(dg, P.YY[0], P.YY[1] + 7, 'Y × Y'), label(dg, P.YY[0], P.YY[1] + 7, 'U × U')]
      };
      var aTop = arrow(dg, 'M422,95 L540,95', mk, 'a-arrow a-acc-stroke');
      var aDiag = arrow(dg, 'M418,112 L548,218', mk, 'a-arrow');
      var aRight = arrow(dg, 'M580,115 L580,212', mk, 'a-arrow', true);
      var eTop = [label(dg, 481, 84, 'H', 'a-math a-acc-text'), label(dg, 481, 84, '∼', 'a-math a-acc-text'), label(dg, 481, 84, '∼', 'a-math a-acc-text')];
      var eDiag = [label(dg, 470, 182, '(f, g)', 'a-math', 'end'), label(dg, 470, 182, 'Δ', 'a-math', 'end'), label(dg, 470, 182, 'Δ', 'a-math', 'end')];
      var eRight = [label(dg, 590, 170, '(*ev*_{0}, *ev*_{1})', 'a-math a-small', 'start'), label(dg, 590, 170, '(s, t)', 'a-math a-small', 'start'), label(dg, 590, 170, '', 'a-math a-small', 'start')];
      var foot = label(dg, 490, 290, '', 'a-math a-small');

      function variant(list, t) {
        /* which label to show: 0 until 28s, 1 until 35s, 2 after; crossfade over 0.8s */
        var w = [1 - seg(t, 28, 28.8), seg(t, 28, 28.8) * (1 - seg(t, 35, 35.8)), seg(t, 35, 35.8)];
        list.forEach(function (e, i) { op(e, w[i]); });
      }

      return function (t) {
        /* scene 1-2: the deformation */
        var u = ease(seg(t, 5.2, 10.4));
        var bump = Math.sin(Math.PI * ease(seg(t, 11.6, 14.6)));
        var c = lerp(CF, CG, u) - 26 * bump;
        ph.setAttribute('d', qpath(A[0], A[1], CX, c, B[0], B[1]));
        op(ph, seg(t, 4.5, 5.2) * (1 - seg(t, 15.5, 16.2)));
        var cs = Math.min(c, CF);
        sweep.setAttribute('d', qpath(A[0], A[1], CX, CF, B[0], B[1]) + ' L' + B[0] + ',' + B[1] + ' Q' + CX + ',' + cs + ' ' + A[0] + ',' + A[1] + ' Z');
        op(sweep, seg(t, 4.5, 5.5) * (1 - 0.6 * seg(t, 15.5, 17)));
        ghosts.forEach(function (gh, i) { op(gh, t > 5.2 + 5.2 * (i + 1) / 6 ? 0.55 * (1 - seg(t, 15.5, 17)) : 0); });
        op(pf, seg(t, 0.2, 1.2)); op(lf, seg(t, 0.2, 1.2));
        op(pg, seg(t, 1.2, 2.2)); op(lg, seg(t, 1.2, 2.2));
        op(tval, seg(t, 4.5, 5) * (1 - seg(t, 10.8, 11.2)));
        tval.textContent = (t >= 4.5 && t < 15.5) ? 't = ' + (u * (1 - 0.1 * bump)).toFixed(2) : '';
        /* scene 3: blocked by the hole */
        op(pk, seg(t, 11, 11.8) * (1 - seg(t, 15.5, 16.5))); op(lk, seg(t, 11, 11.8) * (1 - seg(t, 15.5, 16.5)));
        hole.classList.toggle('is-hit', bump > 0.85);
        op(cross, bump > 0.85 ? 1 : 0);
        /* scene 4: tracks of each point */
        tracks.forEach(function (tr, i) {
          var p = seg(t, 15.8 + i * 0.35, 17.2 + i * 0.35);
          op(tr.ln, p * (1 - 0.5 * seg(t, 28, 29)));
          var q = (t - 17 - i * 0.2) / 2.2; q = q - Math.floor(q);
          var on = t > 17.2 + i * 0.35 && t < 28;
          tr.dot.setAttribute('cy', lerp(tr.yf, tr.yg, ease(q)).toFixed(1));
          op(tr.dot, on ? 1 : 0);
        });
        op(lH, seg(t, 16.5, 17.5) * (1 - seg(t, 21.5, 22.5)));
        /* scene 5+: shrink the picture, show the diagram */
        var m = ease(seg(t, 21.5, 23));
        var sc = lerp(1, 0.55, m);
        space.setAttribute('transform', 'translate(' + lerp(0, -22, m).toFixed(1) + ',' + lerp(0, 72, m).toFixed(1) + ') scale(' + sc.toFixed(3) + ')');
        op(space, 1 - 0.45 * seg(t, 28, 29));
        op(dg, seg(t, 22, 23));
        Object.keys(nodes).forEach(function (k) { variant(nodes[k], t); });
        variant(eTop, t); variant(eDiag, t); variant(eRight, t);
        aRight.set(seg(t, 23, 24.2));
        aDiag.set(seg(t, 24, 25.2));
        aTop.set(seg(t, 25.4, 26.8));
        aTop.node.classList.toggle('a-dashed', t < 28);
        foot.textContent = t >= 35 ? 'paths in U = equivalences of fibres' : (t >= 28 ? 'objects of P(T): spans y ← x → z, x ↠ y × z' : '');
        op(foot, t >= 28 ? seg(t, 29, 30) * (1 - seg(t, 35, 35.4)) + seg(t, 36, 37) : 0);
      };
    }
  };

  /* =========================================================
     2. Univalent universes
     ========================================================= */
  var UNIVERSE = {
    h: 320,
    scenes: [
      { t0: 0, t1: 5, cap: 'A <b>universe</b> is a fibration <i>p</i>: <i>Ũ</i> ↠ <i>U</i>. Each point <i>u</i> of the base names a type: the fibre <i>Ũ<sub>u</sub></i> drawn above it.' },
      { t0: 5, t1: 12.5, cap: 'A fibration <i>E</i> ↠ <i>X</i> is <b>classified</b> by a map χ: <i>X</i> → <i>U</i> when it is the pullback of <i>p</i>: the fibre over <i>x</i> is the fibre over χ(<i>x</i>). A <i>strict</i> universe gives this pullback on the nose, not just up to equivalence (Definition 1.15).' },
      { t0: 12.5, t1: 20.5, cap: 'Following a path from <i>a</i> to <i>b</i> in <i>U</i>, the fibre deforms continuously from <i>Ũ<sub>a</sub></i> to <i>Ũ<sub>b</sub></i>: every path gives an equivalence <i>Ũ<sub>a</sub></i> ≃ <i>Ũ<sub>b</sub></i>.' },
      { t0: 20.5, t1: 28, cap: '<b>Univalence</b>: there is nothing more. Paths from <i>a</i> to <i>b</i> are the same as equivalences of their fibres, so a point <i>c</i> whose fibre is not equivalent to <i>Ũ<sub>b</sub></i> lies in another component of <i>U</i>.' }
    ],
    build: function (svg) {
      var mk = markers(svg);
      var BY = 262, FY = 150;
      function uX(u) { return 300 + 230 * u; }
      function shape(u) { return { sx: 1 + 0.18 * Math.sin(Math.PI * u * 1.6), sy: 1 + 0.22 * Math.cos(Math.PI * u * 1.3), eps: 0.16 * Math.sin(Math.PI * u) + 0.05, phi: 2.4 * u }; }
      function fibre(cx, u) { var s = shape(u); return loopPts(cx, FY, 16, s.sx, s.sy, s.eps, 3, s.phi, 40); }

      /* backgrounds */
      var bandU = el('rect', { x: 268, y: 100, width: 296, height: 104, rx: 22, 'class': 'a-region' }, svg);
      var bandE = el('rect', { x: 30, y: 100, width: 196, height: 104, rx: 22, 'class': 'a-region' }, svg);
      var lUt = label(svg, 282, 92, 'Ũ', 'a-math a-big', 'start');
      var lE = label(svg, 44, 92, 'E', 'a-math a-big', 'start');
      /* bases */
      var baseU = el('path', { d: 'M300,262 C360,270 440,254 530,262', 'class': 'a-base' }, svg);
      var island = el('path', { d: 'M575,262 C590,258 605,266 618,262', 'class': 'a-base' }, svg);
      var baseX = el('path', { d: 'M50,262 C100,256 160,270 210,262', 'class': 'a-base' }, svg);
      var lU = label(svg, 290, 270, 'U', 'a-math a-big', 'end');
      var lX = label(svg, 42, 270, 'X', 'a-math a-big', 'end');
      var pArr = arrow(svg, 'M556,206 L556,246', mk, 'a-arrow', true);
      var lp = label(svg, 566, 232, 'p', 'a-math', 'start');
      /* fibres of the universe */
      var US = [0.06, 0.29, 0.52, 0.75, 0.97];
      var fibs = US.map(function (u) {
        var g = el('g', null, svg);
        el('path', { d: closed(fibre(uX(u), u)), 'class': 'a-fibre' }, g);
        el('line', { x1: uX(u), y1: FY + 26, x2: uX(u), y2: BY - 4, 'class': 'a-hair' }, g);
        el('circle', { cx: uX(u), cy: BY + (u < 0.5 ? 2 : -1), r: 2.6, 'class': 'a-dot' }, g);
        return g;
      });
      var cFib = el('g', null, svg);
      el('circle', { cx: 597, cy: FY - 12, r: 4.5, 'class': 'a-dot' }, cFib);
      el('circle', { cx: 597, cy: FY + 14, r: 4.5, 'class': 'a-dot' }, cFib);
      el('circle', { cx: 597, cy: BY, r: 2.6, 'class': 'a-dot' }, cFib);
      var lc = label(svg, 597, 246, 'c', 'a-math a-small');
      /* points a and b */
      var UA = 0.06, UB = 0.75;
      var la = label(svg, uX(UA), 248, 'a', 'a-math a-small');
      var lb = label(svg, uX(UB), 248, 'b', 'a-math a-small');
      /* E over X, classified by chi */
      var XS = [0.1, 0.5, 0.9];
      function chi(x) { return 0.22 + 0.48 * x; }
      function xX(x) { return 62 + 144 * x; }
      var eFibs = XS.map(function (x) {
        var g = el('g', null, svg);
        var pts = fibre(xX(x), chi(x));
        el('path', { d: closed(pts), 'class': 'a-fibre' }, g);
        el('line', { x1: xX(x), y1: FY + 26, x2: xX(x), y2: BY - 4, 'class': 'a-hair' }, g);
        return g;
      });
      var chiArr = arrow(svg, 'M150,276 C220,312 340,312 418,278', mk, 'a-arrow');
      var lchi = label(svg, 285, 316, 'χ', 'a-math');
      var movX = el('circle', { r: 4, 'class': 'a-dot-acc' }, svg);
      var movU = el('circle', { r: 4, 'class': 'a-dot-acc' }, svg);
      var movFX = el('path', { 'class': 'a-fibre a-acc-stroke a-thick' }, svg);
      var movFU = el('path', { 'class': 'a-fibre a-acc-stroke a-thick' }, svg);
      var link = el('line', { 'class': 'a-track' }, svg);
      /* path from a to b */
      var pathAB = el('path', { d: 'M' + uX(UA) + ',262 C360,270 440,254 ' + uX(UB) + ',262', 'class': 'a-curve a-acc-stroke a-thick' }, svg);
      var fA = el('path', { d: closed(fibre(uX(UA), UA)), 'class': 'a-fibre a-acc-stroke' }, svg);
      var fB = el('path', { d: closed(fibre(uX(UB), UB)), 'class': 'a-fibre a-acc-stroke' }, svg);
      var movP = el('circle', { r: 4.5, 'class': 'a-dot-acc' }, svg);
      var movF = el('path', { 'class': 'a-fibre a-acc-stroke a-thick' }, svg);
      var corr = [];
      var pa = loopPts(uX(UA), FY, 16, shape(UA).sx, shape(UA).sy, shape(UA).eps, 3, shape(UA).phi, 10);
      var pb = loopPts(uX(UB), FY, 16, shape(UB).sx, shape(UB).sy, shape(UB).eps, 3, shape(UB).phi, 10);
      for (var i = 0; i < 10; i++) corr.push(el('path', { d: 'M' + pa[i][0].toFixed(1) + ',' + pa[i][1].toFixed(1) + ' Q' + ((pa[i][0] + pb[i][0]) / 2).toFixed(1) + ',' + (pa[i][1] - 40 - 4 * i).toFixed(1) + ' ' + pb[i][0].toFixed(1) + ',' + pb[i][1].toFixed(1), 'class': 'a-corr' }, svg));
      var lEq = label(svg, (uX(UA) + uX(UB)) / 2, 72, 'Ũ_{a} ≃ Ũ_{b}', 'a-math a-acc-text');
      /* univalence */
      var formula = label(svg, 320, 34, '(a = b)  ≃  (Ũ_{a} ≃ Ũ_{b})', 'a-math a-big');
      var gap = el('path', { d: 'M' + uX(UB) + ',272 Q560,300 590,272', 'class': 'a-curve a-dashed' }, svg);
      var nogo = label(svg, 552, 300, '×', 'a-math a-acc-text a-big');

      return function (t) {
        /* scene 1 */
        op(baseU, seg(t, 0, 0.8)); op(island, seg(t, 0.4, 1.2)); op(lU, seg(t, 0, 0.8));
        op(bandU, seg(t, 0.6, 1.6)); op(lUt, seg(t, 0.6, 1.6));
        fibs.forEach(function (g, i) { op(g, seg(t, 0.8 + i * 0.35, 1.5 + i * 0.35) * (1 - 0.7 * seg(t, 12.5, 13.3) + 0.7 * seg(t, 20.5, 21.3))); });
        op(cFib, seg(t, 3.4, 4.2)); op(lc, seg(t, 3.4, 4.2));
        pArr.set(seg(t, 2.5, 3.5)); op(lp, seg(t, 3, 3.6));
        op(la, seg(t, 3.6, 4.2)); op(lb, seg(t, 3.6, 4.2));
        /* scene 2 */
        var e2 = seg(t, 5, 6);
        op(baseX, e2); op(lX, e2); op(bandE, seg(t, 5.4, 6.4)); op(lE, seg(t, 5.4, 6.4));
        chiArr.set(seg(t, 5.8, 7)); op(lchi, seg(t, 6.6, 7.2));
        var x = ease(seg(t, 7, 11.5));
        var on2 = t >= 7 && t < 12.5;
        var cxX = xX(x), cxU = uX(chi(x));
        movX.setAttribute('cx', cxX); movX.setAttribute('cy', BY);
        movU.setAttribute('cx', cxU); movU.setAttribute('cy', BY);
        movFX.setAttribute('d', closed(fibre(cxX, chi(x))));
        movFU.setAttribute('d', closed(fibre(cxU, chi(x))));
        link.setAttribute('x1', cxX + 22); link.setAttribute('y1', FY); link.setAttribute('x2', cxU - 22); link.setAttribute('y2', FY);
        [movX, movU, movFX, movFU, link].forEach(function (e) { op(e, on2 ? seg(t, 7, 7.5) * (1 - seg(t, 12, 12.5)) : 0); });
        eFibs.forEach(function (g, i) { op(g, seg(t, 7 + 4.5 * XS[i] * 0.95, 7.5 + 4.5 * XS[i]) * (1 - 0.55 * seg(t, 12.5, 13.3))); });
        /* scene 3 */
        var s3 = seg(t, 12.5, 13.3) * (1 - 0.4 * seg(t, 20.5, 21.3));
        op(fA, s3); op(fB, s3);
        var v = ease(seg(t, 13.5, 17.8)), uu = lerp(UA, UB, v);
        movP.setAttribute('cx', uX(uu)); movP.setAttribute('cy', BY);
        movF.setAttribute('d', closed(fibre(uX(uu), uu)));
        op(movP, t >= 13.3 && t < 20.5 ? 1 : 0); op(movF, t >= 13.3 && t < 18.4 ? 1 : 0);
        pathAB.style.strokeDasharray = '400 400';
        pathAB.style.strokeDashoffset = (400 * (1 - v)).toFixed(1);
        op(pathAB, t >= 13.3 ? 1 - 0.5 * seg(t, 20.5, 21.3) : 0);
        corr.forEach(function (c, i) { op(c, seg(t, 18 + i * 0.12, 18.6 + i * 0.12) * (1 - seg(t, 20.5, 21.3))); });
        op(lEq, seg(t, 18.8, 19.6) * (1 - seg(t, 20.5, 21)));
        /* scene 4 */
        op(formula, seg(t, 21, 22));
        op(gap, seg(t, 23.5, 24.3)); op(nogo, seg(t, 24.6, 25));
      };
    }
  };

  /* =========================================================
     3. The proof of the comparison theorem (Theorem 4.3)
     ========================================================= */
  var SPAN = {
    h: 300,
    scenes: [
      { t0: 0, t1: 3.5, cap: 'Start from any presentation of the ∞-topos: a Π-tribe <i>T</i>, an object of 𝓑.' },
      { t0: 3.5, t1: 8, cap: 'Pass to its frames: evaluation ev<sub>0</sub>: Fr(<i>T</i>) → <i>T</i> is a DK-equivalence (Theorem 1.5), and by Remark 4.2 we may take Fr(<i>T</i>) semicubical.' },
      { t0: 8, t1: 13, cap: 'Its presheaf model <i>R</i>(Fr(<i>T</i>)) presents the same ∞-topos and carries strict univalent universes (Proposition 3.15). The Yoneda-type functor <i>F</i> reaches it.' },
      { t0: 13, t1: 19, cap: 'Strictifying <i>F</i> (Theorem 1.9) gives a span Fr(<i>T</i>) ← <i>S<sub>F</sub></i> → <i>R</i>(Fr(<i>T</i>)) of DK-equivalences, and Lemma 4.1 equips <i>S<sub>F</sub></i> with universes.' },
      { t0: 19, t1: 23, cap: 'If <i>T</i> already has universes, so does every object of the diagram, and every map preserves them.' },
      { t0: 23, t1: 31, cap: 'Every step can be chosen functorially in <i>T</i>, so the span is natural: id ⇐ <i>S</i> ⇒ <i>R</i> Fr(−) in Fun(𝓑, 𝓑), and <i>R</i> Fr(−) lands in 𝓐.' },
      { t0: 31, t1: 39, cap: 'On localizations, <i>Li</i>: <i>L</i>𝓐 ⇄ <i>L</i>𝓑 : <i>LR</i> Fr(−) are inverse equivalences. As <i>L</i>𝓑 ≃ ∗, the space of presentations with universes is contractible (Theorem 4.3).' }
    ],
    build: function (svg) {
      var mk = markers(svg);
      var main = el('g', null, svg);
      var ghostA = el('g', { 'class': 'a-ghostlayer' }, svg), ghostB = el('g', { 'class': 'a-ghostlayer' }, svg);
      var N = { T: [90, 252], Fr: [205, 165], SF: [330, 62], R: [470, 165] };
      function node(g, k, s) {
        var grp = el('g', null, g);
        label(grp, N[k][0], N[k][1] + 7, s, 'a-math a-node');
        var b = el('g', { 'class': 'a-badge' }, grp);
        var off = { T: [-28, -16], Fr: [-48, -18], SF: [28, -18], R: [74, -18] }[k];
        var bx = N[k][0] + off[0], by = N[k][1] + off[1];
        el('circle', { cx: bx, cy: by, r: 9 }, b);
        label(b, bx, by + 4.5, 'U', 'a-badge-t');
        return { g: grp, badge: b };
      }
      function ghost(g, sfx) {
        [['T', 'T' + sfx], ['Fr', 'Fr(T' + sfx + ')'], ['SF', 'S_{F}' + sfx], ['R', 'R(Fr(T' + sfx + '))']].forEach(function (n) {
          label(g, N[n[0]][0], N[n[0]][1] + 7, n[1], 'a-math a-node');
        });
        ['M178,184 L112,234', 'M248,165 L398,165', 'M314,78 L228,142', 'M348,78 L438,142'].forEach(function (d) {
          el('path', { d: d, 'class': 'a-arrow' }, g);
        });
      }
      function diagram(g, sfx) {
        var d = {
          T: node(g, 'T', 'T' + sfx), Fr: node(g, 'Fr', 'Fr(T' + sfx + ')'),
          SF: node(g, 'SF', 'S_{F}'), R: node(g, 'R', 'R(Fr(T' + sfx + '))')
        };
        d.ev = arrow(g, 'M178,184 L112,234', mk, 'a-arrow');
        d.lev = label(g, 128, 196, '*ev*_{0}  ∼', 'a-math a-small', 'end');
        d.F = arrow(g, 'M248,165 L398,165', mk, 'a-arrow');
        d.lF = label(g, 323, 188, 'F  ∼', 'a-math a-small');
        d.s = arrow(g, 'M314,78 L228,142', mk, 'a-arrow a-acc-stroke');
        d.ls = label(g, 258, 100, 's  ∼', 'a-math a-small a-acc-text', 'end');
        d.t = arrow(g, 'M348,78 L438,142', mk, 'a-arrow a-acc-stroke');
        d.lt = label(g, 404, 100, '∼  t', 'a-math a-small a-acc-text', 'start');
        return d;
      }
      ghost(ghostB, '″'); ghost(ghostA, '′');
      svg.appendChild(main);
      var D = diagram(main, '');

      /* natural transformation picture */
      var nat = el('g', null, svg);
      label(nat, 330, 92, 'S', 'a-math a-node');
      label(nat, 200, 212, 'id', 'a-math a-node');
      label(nat, 470, 212, 'R Fr(−)', 'a-math a-node');
      var n1 = arrow(nat, 'M316,104 L222,188', mk, 'a-arrow a-acc-stroke a-double', false);
      var n1i = el('path', { d: 'M316,104 L229,182', 'class': 'a-double-in' }, nat);
      var n2 = arrow(nat, 'M346,104 L446,188', mk, 'a-arrow a-acc-stroke a-double', false);
      var n2i = el('path', { d: 'M346,104 L439,182', 'class': 'a-double-in' }, nat);
      label(nat, 258, 140, '∼', 'a-math a-acc-text', 'end');
      label(nat, 404, 140, '∼', 'a-math a-acc-text', 'start');
      label(nat, 335, 262, 'in Fun(𝓑, 𝓑)', 'a-math a-small');

      /* localization picture */
      var loc = el('g', null, svg);
      var blobA = el('ellipse', { cx: 210, cy: 160, rx: 62, ry: 44, 'class': 'a-region a-blob' }, loc);
      var blobB = el('ellipse', { cx: 450, cy: 160, rx: 62, ry: 44, 'class': 'a-region a-blob' }, loc);
      var lA = label(loc, 210, 167, 'L𝓐', 'a-math a-node');
      var lB = label(loc, 450, 167, 'L𝓑', 'a-math a-node');
      var li = arrow(loc, 'M280,138 Q330,112 380,138', mk, 'a-arrow');
      var lr = arrow(loc, 'M380,184 Q330,210 280,184', mk, 'a-arrow');
      label(loc, 330, 112, 'Li', 'a-math a-small');
      label(loc, 330, 226, 'LR Fr(−)', 'a-math a-small');
      var star = label(loc, 330, 276, 'L𝓐  ≃  L𝓑  ≃  ∗', 'a-math a-big a-acc-text');

      return function (t) {
        var fadeMain = 1 - seg(t, 26.5, 27.5);
        op(main, fadeMain);
        op(D.T.g, seg(t, 0.3, 1.2));
        op(D.Fr.g, seg(t, 3.8, 4.6)); D.ev.set(seg(t, 4.4, 5.6)); op(D.lev, seg(t, 5.2, 5.8));
        op(D.R.g, seg(t, 8.2, 9)); D.F.set(seg(t, 9, 10.4)); op(D.lF, seg(t, 10, 10.6) * (1 - 0.6 * seg(t, 16, 17)));
        D.F.node.classList.toggle('a-faded', t > 16);
        op(D.SF.g, seg(t, 13.2, 14)); D.s.set(seg(t, 14, 15.2)); D.t.set(seg(t, 14.6, 15.8));
        op(D.ls, seg(t, 15, 15.6)); op(D.lt, seg(t, 15.6, 16.2));
        /* badges */
        op(D.R.badge, seg(t, 10.8, 11.6));
        op(D.SF.badge, seg(t, 17, 17.8));
        op(D.Fr.badge, seg(t, 19.6, 20.4));
        op(D.T.badge, seg(t, 20.4, 21.2));
        /* functoriality: ghost copies slide out */
        var g = ease(seg(t, 23.3, 25)) * (1 - seg(t, 26.5, 27.5));
        ghostA.setAttribute('transform', 'translate(' + (42 * g).toFixed(1) + ',' + (-22 * g).toFixed(1) + ')');
        ghostB.setAttribute('transform', 'translate(' + (84 * g).toFixed(1) + ',' + (-44 * g).toFixed(1) + ')');
        op(ghostA, 0.3 * g); op(ghostB, 0.15 * g);
        /* natural transformations */
        op(nat, seg(t, 27.4, 28.4) * (1 - seg(t, 31, 31.8)));
        n1.set(seg(t, 28, 29.2)); n2.set(seg(t, 28.4, 29.6));
        op(n1i, seg(t, 29.1, 29.3)); op(n2i, seg(t, 29.5, 29.7));
        /* localization */
        op(loc, seg(t, 31.6, 32.4));
        li.set(seg(t, 32.4, 33.4)); lr.set(seg(t, 33, 34));
        var shrink = ease(seg(t, 35, 37));
        blobA.setAttribute('rx', lerp(62, 6, shrink)); blobA.setAttribute('ry', lerp(44, 6, shrink));
        blobB.setAttribute('rx', lerp(62, 6, shrink)); blobB.setAttribute('ry', lerp(44, 6, shrink));
        lA.setAttribute('y', 167 - 30 * shrink); lB.setAttribute('y', 167 - 30 * shrink);
        blobA.classList.toggle('is-point', shrink > 0.9); blobB.classList.toggle('is-point', shrink > 0.9);
        op(star, seg(t, 36.6, 37.6));
      };
    }
  };

  var SPECS = { homotopy: HOMOTOPY, universe: UNIVERSE, span: SPAN };
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('figure.anim[data-anim]'), function (fig) {
      var spec = SPECS[fig.getAttribute('data-anim')];
      if (spec && !fig.querySelector('svg')) Player(fig, spec);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
