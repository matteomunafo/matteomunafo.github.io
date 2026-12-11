/* Animated figures: univalent universes and the proof of the
   comparison theorem, drawn as ink on paper. Each figure is drawn in SVG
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
  function op(e, v) {
    e.setAttribute('opacity', v.toFixed(3));
    var g = e.__ghost;                       /* the second pen pass follows its stroke */
    if (g) { g.setAttribute('opacity', v.toFixed(3)); g.style.strokeDasharray = e.style.strokeDasharray; g.style.strokeDashoffset = e.style.strokeDashoffset; }
  }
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

  /* Ink on paper: redraw each static stroke with a gentle wobble, and add a
     faint second pass of the pen next to it */
  function sketch(svg) {
    var seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var paths = svg.querySelectorAll('path.a-curve, path.a-arrow, path.a-fib, path.a-base, path.a-corr');
    Array.prototype.forEach.call(paths, function (path) {
      if (!path.getAttribute('d') || path.closest('marker')) return;
      var len; try { len = path.getTotalLength(); } catch (e) { return; }
      if (!len) return;
      var n = Math.max(6, Math.round(len / 5)), amp = Math.min(1.3, 0.25 + len / 160);
      var ph1 = rnd() * 6.28, ph2 = rnd() * 6.28, f1 = 1 + rnd() * 1.5, f2 = 3 + rnd() * 3;
      var pts = [];
      for (var i = 0; i <= n; i++) {
        var l = len * i / n, q = path.getPointAtLength(l);
        var q2 = path.getPointAtLength(Math.min(len, l + 0.5)), q0 = path.getPointAtLength(Math.max(0, l - 0.5));
        var dx = q2.x - q0.x, dy = q2.y - q0.y, m = Math.sqrt(dx * dx + dy * dy) || 1;
        var w = i === 0 || i === n ? 0 : amp * (Math.sin(f1 * Math.PI * i / n + ph1) * 0.8 + Math.sin(f2 * Math.PI * i / n + ph2) * 0.25);
        pts.push([q.x - dy / m * w, q.y + dx / m * w]);
      }
      var closedPath = /z\s*$/i.test(path.getAttribute('d'));
      path.setAttribute('d', 'M' + pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L') + (closedPath ? ' Z' : ''));
      if (/a-(curve|base|fib)/.test(path.getAttribute('class'))) {
        var ghost = path.cloneNode(false);
        ghost.setAttribute('class', path.getAttribute('class') + ' a-pass2');
        ghost.setAttribute('transform', 'translate(' + (rnd() * 1.4 - 0.7).toFixed(2) + ',' + (rnd() * 1.4 - 0.2).toFixed(2) + ')');
        ghost.removeAttribute('marker-end');
        path.parentNode.insertBefore(ghost, path);
        path.__ghost = ghost;
      }
    });
  }

  /* ---------- the player ---------- */
  function Player(fig, spec) {
    var stage = fig.querySelector('.anim-stage');
    var cap = fig.querySelector('.anim-cap');
    var svg = el('svg', { viewBox: '0 0 640 ' + spec.h, 'class': 'anim-svg', 'aria-hidden': 'true' }, stage);
    var draw = spec.build(svg);
    sketch(svg);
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
     1. Univalent universes
     ========================================================= */
  var UNIVERSE = {
    h: 300,
    scenes: [
      { t0: 0, t1: 5, cap: 'A <b>universe</b> is a fibration <i>p</i>: <i>Ũ</i> ↠ <i>U</i>. Each point <i>u</i> of the base names a type: the fibre <i>Ũ<sub>u</sub></i> above it.' },
      { t0: 5, t1: 12, cap: 'A fibration <i>E</i> ↠ <i>X</i> is <b>classified</b> by χ: <i>X</i> → <i>U</i> when it is the pullback of <i>p</i>. In a <i>strict</i> universe this square is a pullback on the nose, not only up to equivalence (Definition 1.15).' },
      { t0: 12, t1: 19.5, cap: 'A path from <i>a</i> to <i>b</i> in <i>U</i> carries the fibre <i>Ũ<sub>a</sub></i> along to <i>Ũ<sub>b</sub></i>, and so gives an equivalence <i>Ũ<sub>a</sub></i> ≃ <i>Ũ<sub>b</sub></i>.' },
      { t0: 19.5, t1: 27, cap: '<b>Univalence</b>: every equivalence arises this way, uniquely. Paths in <i>U</i> are equivalences of fibres; equivalently, Eq(<i>Ũ</i>) ↠ <i>U</i> × <i>U</i> is a path object for <i>U</i> (Definition 1.14).' }
    ],
    build: function (svg) {
      var mk = markers(svg);
      var X0 = 300, X1 = 600, YB = 250, YLO = 198, YHI = 70;
      function ux(u) { return X0 + (X1 - X0) * u; }
      function ylo(u) { return YLO - 6 * Math.sin(Math.PI * 2 * u); }
      function yhi(u) { return YHI + 8 * Math.sin(Math.PI * (2 * u + 0.3)); }
      function yb(u) { return YB - 5 * Math.sin(Math.PI * 2 * u + 0.6); }
      function curve(f, a, b) {
        var d = '', n = 30;
        for (var i = 0; i <= n; i++) { var u = a + (b - a) * i / n; d += (i ? ' L' : 'M') + ux(u).toFixed(1) + ',' + f(u).toFixed(1); }
        return d;
      }
      function draw(path, p) {                      /* pen stroke drawn in */
        var len = path.__len || (path.__len = path.getTotalLength());
        path.style.strokeDasharray = len + ' ' + len;
        path.style.strokeDashoffset = (len * (1 - p)).toFixed(1);
        op(path, p > 0 ? 1 : 0);
      }
      /* the universe: a sheet over a line */
      var sheet = el('path', { d: curve(yhi, 0, 1) + ' L' + ux(1) + ',' + ylo(1).toFixed(1) + ' ' + curve(ylo, 1, 0).slice(1).replace(/^/, 'L') + ' Z', 'class': 'a-sheet' }, svg);
      var top = el('path', { d: curve(yhi, 0, 1), 'class': 'a-curve' }, svg);
      var bot = el('path', { d: curve(ylo, 0, 1), 'class': 'a-curve' }, svg);
      var lft = el('path', { d: 'M' + ux(0) + ',' + yhi(0).toFixed(1) + ' L' + ux(0) + ',' + ylo(0).toFixed(1), 'class': 'a-curve' }, svg);
      var rgt = el('path', { d: 'M' + ux(1) + ',' + yhi(1).toFixed(1) + ' L' + ux(1) + ',' + ylo(1).toFixed(1), 'class': 'a-curve' }, svg);
      var base = el('path', { d: curve(yb, 0, 1), 'class': 'a-base' }, svg);
      var lUt = label(svg, X0 - 14, 92, 'Ũ', 'a-math a-big', 'end');
      var lU = label(svg, X0 - 14, YB + 8, 'U', 'a-math a-big', 'end');
      var pArr = arrow(svg, 'M' + (X1 + 18) + ',150 L' + (X1 + 18) + ',236', mk, 'a-arrow', true);
      var lp = label(svg, X1 + 28, 200, 'p', 'a-math', 'start');
      /* fibres */
      var FU = []; for (var i = 0; i < 13; i++) FU.push(0.04 + 0.92 * i / 12);
      var fibs = FU.map(function (u) { return el('path', { d: 'M' + ux(u).toFixed(1) + ',' + (ylo(u) - 6).toFixed(1) + ' L' + ux(u).toFixed(1) + ',' + (yhi(u) + 8).toFixed(1), 'class': 'a-fib' }, svg); });
      var feet = FU.map(function (u) { return el('circle', { cx: ux(u), cy: yb(u), r: 2.2, 'class': 'a-dot' }, svg); });
      /* the image of chi and the fibres over it */
      var CA = 0.36, CB = 0.6;
      var chiArc = el('path', { d: curve(yb, CA, CB), 'class': 'a-curve a-acc-stroke a-thick' }, svg);
      var chiFibs = [];
      for (var j = 0; j <= 4; j++) {
        var u = CA + (CB - CA) * j / 4;
        chiFibs.push(el('path', { d: 'M' + ux(u).toFixed(1) + ',' + (ylo(u) - 6).toFixed(1) + ' L' + ux(u).toFixed(1) + ',' + (yhi(u) + 8).toFixed(1), 'class': 'a-fib a-acc-stroke' }, svg));
      }
      /* pullback square on the left */
      var sq = el('g', null, svg);
      var Q = { E: [70, 92], Ut: [210, 92], X: [70, 222], U: [210, 222] };
      label(sq, Q.E[0], Q.E[1] + 7, 'E'); label(sq, Q.Ut[0], Q.Ut[1] + 7, 'Ũ');
      label(sq, Q.X[0], Q.X[1] + 7, 'X'); label(sq, Q.U[0], Q.U[1] + 7, 'U');
      var sqA = [
        arrow(sq, 'M88,92 L186,92', mk, 'a-arrow'),
        arrow(sq, 'M70,110 L70,200', mk, 'a-arrow', true),
        arrow(sq, 'M210,110 L210,200', mk, 'a-arrow', true),
        arrow(sq, 'M88,222 L186,222', mk, 'a-arrow a-acc-stroke')
      ];
      var corner = el('path', { d: 'M86,124 L98,124 L98,112', 'class': 'a-curve' }, sq);
      var lchi = label(sq, 140, 245, 'χ', 'a-math a-acc-text');
      var lstrict = label(sq, 140, 150, '=', 'a-math a-big');
      /* path from a to b */
      var UA = 0.12, UB = 0.84;
      var la = label(svg, ux(UA), yb(UA) + 26, 'a', 'a-math');
      var lb = label(svg, ux(UB), yb(UB) + 26, 'b', 'a-math');
      var pth = el('path', { d: curve(yb, UA, UB), 'class': 'a-curve a-acc-stroke a-thick' }, svg);
      var fa = el('path', { d: 'M' + ux(UA) + ',' + (ylo(UA) - 6).toFixed(1) + ' L' + ux(UA) + ',' + (yhi(UA) + 8).toFixed(1), 'class': 'a-fib a-acc-stroke a-thick' }, svg);
      var fb = el('path', { d: 'M' + ux(UB) + ',' + (ylo(UB) - 6).toFixed(1) + ' L' + ux(UB) + ',' + (yhi(UB) + 8).toFixed(1), 'class': 'a-fib a-acc-stroke a-thick' }, svg);
      var mov = el('path', { 'class': 'a-fib a-acc-stroke a-thick' }, svg);
      var dot = el('circle', { r: 4, 'class': 'a-dot-acc' }, svg);
      var corr = [];
      for (var k = 0; k < 5; k++) {
        var s = 0.15 + 0.7 * k / 4;
        var y1 = lerp(ylo(UA) - 6, yhi(UA) + 8, s), y2 = lerp(ylo(UB) - 6, yhi(UB) + 8, s);
        corr.push(el('path', { d: 'M' + (ux(UA) + 4) + ',' + y1.toFixed(1) + ' Q' + ((ux(UA) + ux(UB)) / 2).toFixed(1) + ',' + (Math.min(y1, y2) - 26 - 6 * k).toFixed(1) + ' ' + (ux(UB) - 4) + ',' + y2.toFixed(1), 'class': 'a-corr' }, svg));
      }
      var lEq = label(svg, ux(0.48), 40, 'Ũ_{a}  ≃  Ũ_{b}', 'a-math a-acc-text');
      /* univalence: the path object on the left */
      var po = el('g', null, svg);
      label(po, 70, 99, 'U'); label(po, 210, 99, '*Eq*(Ũ)'); label(po, 210, 229, 'U × U');
      var poA = [arrow(po, 'M88,92 L170,92', mk, 'a-arrow a-acc-stroke'), arrow(po, 'M84,108 L182,206', mk, 'a-arrow'), arrow(po, 'M210,110 L210,200', mk, 'a-arrow', true)];
      label(po, 129, 82, '∼', 'a-math a-acc-text'); label(po, 118, 172, 'Δ', 'a-math', 'end');
      var formula = label(svg, ux(0.48), 40, '(a = b)  ≃  (Ũ_{a} ≃ Ũ_{b})', 'a-math a-big');

      return function (t) {
        /* scene 1: the universe is drawn */
        draw(base, seg(t, 0, 1)); op(lU, seg(t, 0.4, 1));
        draw(bot, seg(t, 0.6, 1.4)); draw(top, seg(t, 0.8, 1.6)); draw(lft, seg(t, 1.4, 1.7)); draw(rgt, seg(t, 1.5, 1.8));
        op(sheet, seg(t, 1.6, 2.4)); op(lUt, seg(t, 1.2, 1.8));
        var dim = 1 - 0.65 * seg(t, 12, 12.8) + 0.65 * seg(t, 19.5, 20.3);
        fibs.forEach(function (f, i) { draw(f, seg(t, 1.8 + i * 0.16, 2.3 + i * 0.16)); op(f, (t > 1.8 + i * 0.16 ? 1 : 0) * dim); });
        feet.forEach(function (f, i) { op(f, seg(t, 1.8 + i * 0.16, 2.3 + i * 0.16) * dim); });
        pArr.set(seg(t, 3.6, 4.4)); op(lp, seg(t, 4.1, 4.6));
        /* scene 2: classification */
        var s2 = seg(t, 5, 5.6) * (1 - seg(t, 19.5, 20.3));
        op(sq, s2);
        sqA[0].set(seg(t, 5.6, 6.4)); sqA[1].set(seg(t, 6, 6.8)); sqA[2].set(seg(t, 6.2, 7)); sqA[3].set(seg(t, 6.8, 7.8));
        op(lchi, seg(t, 7.4, 8)); op(corner, seg(t, 8.4, 9)); op(lstrict, seg(t, 9.6, 10.4));
        draw(chiArc, seg(t, 7.8, 8.8)); op(chiArc, t >= 7.8 ? 1 - seg(t, 12, 12.6) : 0);
        chiFibs.forEach(function (f, i) { draw(f, seg(t, 8.6 + i * 0.2, 9.2 + i * 0.2)); op(f, t >= 8.6 + i * 0.2 ? 1 - seg(t, 12, 12.6) : 0); });
        /* scene 3: transport along a path */
        op(la, seg(t, 12.2, 12.8)); op(lb, seg(t, 12.2, 12.8));
        var v = ease(seg(t, 13, 17)), uu = lerp(UA, UB, v);
        draw(pth, v); op(pth, t >= 13 ? 1 - 0.5 * seg(t, 19.5, 20.3) : 0);
        op(fa, seg(t, 12.4, 13)); op(fb, seg(t, 16.8, 17.3));
        mov.setAttribute('d', 'M' + ux(uu).toFixed(1) + ',' + (ylo(uu) - 6).toFixed(1) + ' L' + ux(uu).toFixed(1) + ',' + (yhi(uu) + 8).toFixed(1));
        dot.setAttribute('cx', ux(uu).toFixed(1)); dot.setAttribute('cy', yb(uu).toFixed(1));
        op(mov, t >= 13 && t < 17.2 ? 1 : 0); op(dot, t >= 13 && t < 19.5 ? 1 : 0);
        corr.forEach(function (c, i) { draw(c, seg(t, 17.2 + 0.2 * i, 18.2 + 0.2 * i)); op(c, t >= 17.2 + 0.2 * i ? 1 - seg(t, 19.5, 20) : 0); });
        op(lEq, seg(t, 18.2, 18.8) * (1 - seg(t, 19.5, 20)));
        /* scene 4: univalence */
        op(po, seg(t, 20.3, 21));
        poA[0].set(seg(t, 21, 22)); poA[1].set(seg(t, 21.4, 22.4)); poA[2].set(seg(t, 21.8, 22.8));
        op(formula, seg(t, 20.2, 21.2));
      };
    }
  };
  /* =========================================================
     2. The proof of the comparison theorem (Theorem 4.3)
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

  var SPECS = { universe: UNIVERSE, span: SPAN };
  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('figure.anim[data-anim]'), function (fig) {
      var spec = SPECS[fig.getAttribute('data-anim')];
      if (spec && !fig.querySelector('svg')) Player(fig, spec);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
