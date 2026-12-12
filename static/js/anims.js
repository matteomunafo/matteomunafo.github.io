/* Animated figures: univalent universes and the proof of the
   comparison theorem. Each figure is drawn in SVG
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
  /* Text with simple markup: _{sub}, ^{sup} and ^_{sup|sub} stacked; words in *stars* are upright */
  function label(parent, x, y, s, cls, anchor) {
    var t = el('text', { x: x, y: y, 'class': cls || 'a-math', 'text-anchor': anchor || 'middle' }, parent);
    var re = /\^_\{([^|}]*)\|([^}]*)\}|([_^])\{([^}]*)\}|\*([^*]*)\*|([^_^*]+|[_^*])/g, m, gap = 0;
    function script(txt, shift) {
      var sp = el('tspan', { 'baseline-shift': shift, 'font-size': '68%' }, t);
      /* inside a script, words in *stars* are upright too */
      txt.split(/(\*[^*]*\*)/).forEach(function (part) {
        if (!part) return;
        if (/^\*.*\*$/.test(part)) { var u = el('tspan', { 'class': 'a-up' }, sp); u.textContent = part.slice(1, -1); }
        else sp.appendChild(document.createTextNode(part));
      });
      return sp;
    }
    function plain(txt, cls) {
      if (!gap && !cls) { t.appendChild(document.createTextNode(txt)); return; }
      var sp = el('tspan', cls ? { 'class': cls } : null, t);
      if (gap) { sp.setAttribute('dx', gap.toFixed(1)); gap = 0; }
      sp.textContent = txt;
    }
    while ((m = re.exec(s))) {
      if (m[1] !== undefined) {
        /* a superscript stacked over a subscript */
        var hi = script(m[1], 'super'), lo = script(m[2], 'sub');
        var wh = 0, wl = 0;
        try { wh = hi.getComputedTextLength(); wl = lo.getComputedTextLength(); } catch (e) {}
        if (!wh) wh = 0.5 * 13 * m[1].length;
        if (!wl) wl = 0.5 * 13 * m[2].length;
        lo.setAttribute('dx', (-wh).toFixed(1));
        gap = Math.max(0, wh - wl);
      } else if (m[3]) {
        script(m[4], m[3] === '_' ? 'sub' : 'super');
      } else if (m[5] !== undefined) {
        plain(m[5], 'a-up');
      } else {
        plain(m[6]);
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
  /* An arrow that fades in; p in [0,1] */
  function arrow(parent, d, mk, cls, two) {
    var path = el('path', { d: d, 'class': cls || 'a-arrow' }, parent);
    var end = mk('ink', two); /* arrowheads are always black */
    path.setAttribute('marker-end', end);
    return { node: path, set: function (p) { op(path, p); } };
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
  var SPEED = 1.4; /* playback runs faster than the scene times */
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
    /* on phones the dots give way to a stepper with large tap areas */
    var step = document.createElement('div'); step.className = 'anim-step';
    var prev = document.createElement('button'); prev.type = 'button'; prev.className = 'anim-prev'; prev.setAttribute('aria-label', 'Previous step'); prev.textContent = '‹';
    var count = document.createElement('span'); count.className = 'anim-count'; count.setAttribute('aria-live', 'polite');
    var next = document.createElement('button'); next.type = 'button'; next.className = 'anim-next'; next.setAttribute('aria-label', 'Next step'); next.textContent = '›';
    step.appendChild(prev); step.appendChild(count); step.appendChild(next); ctrl.appendChild(step);
    prev.addEventListener('click', function () { go(Math.max(0, cur - 1)); });
    next.addEventListener('click', function () { go(Math.min(scenes.length - 1, cur + 1)); });
    fig.insertBefore(ctrl, cap);
    /* swipe sideways on the figure to change step; vertical scrolling is untouched */
    var sx = null, sy = null;
    stage.addEventListener('touchstart', function (e) { var q = e.touches[0]; sx = q.clientX; sy = q.clientY; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (sx === null) return;
      var q = e.changedTouches[0], dx = q.clientX - sx, dy = q.clientY - sy; sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(Math.max(0, Math.min(scenes.length - 1, cur + (dx < 0 ? 1 : -1))));
    }, { passive: true });
    /* reserve the height of the longest caption, so the page does not jump */
    function fitCaption() {
      cap.style.minHeight = '';
      var keep = cap.innerHTML, h = 0;
      scenes.forEach(function (s) { cap.innerHTML = s.cap; h = Math.max(h, cap.offsetHeight); });
      cap.innerHTML = keep; cap.style.minHeight = h + 'px';
    }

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
        count.textContent = (k + 1) + ' / ' + scenes.length;
        prev.disabled = k === 0; next.disabled = k === scenes.length - 1;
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
        if (t < T) t = Math.min(T, t + dt * (spec.speed || SPEED));
        else { hold += dt; if (hold > 2) { t = 0; hold = 0; } }
        render();
      }
      requestAnimationFrame(frame);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; last = null; }, { threshold: 0.35 }).observe(fig);
    } else visible = true;
    if (REDUCE) t = scenes[0].t1 - 0.001;
    render();
    fitCaption();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitCaption);
    var rw = null;
    window.addEventListener('resize', function () { clearTimeout(rw); rw = setTimeout(fitCaption, 150); });
    requestAnimationFrame(frame);
  }

  /* =========================================================
     1. Univalent universes
     ========================================================= */
  var UNIVERSE = {
    h: 300,
    scenes: [
      { t0: 0, t1: 5, cap: 'A <b>universe</b> is a fibration <i>p</i>: Ũ ↠ U. Each point <i>u</i> of the base names a type: the fibre Ũ<sub><i>u</i></sub> above it.' },
      { t0: 5, t1: 12, cap: 'A fibration <i>E</i> ↠ <i>X</i> is <b>classified</b> by χ: <i>X</i> → U when it is the pullback of <i>p</i>. In a <i>strict</i> universe this square is a pullback on the nose, not only up to equivalence (Definition 1.15).' },
      { t0: 12, t1: 19.5, cap: 'A path from <i>a</i> to <i>b</i> in U carries the fibre Ũ<sub><i>a</i></sub> along to Ũ<sub><i>b</i></sub>, and so gives an equivalence Ũ<sub><i>a</i></sub> ≃ Ũ<sub><i>b</i></sub>.' },
      { t0: 19.5, t1: 27, cap: '<b>Univalence</b>: every equivalence arises this way, uniquely. Paths in U are equivalences of fibres; equivalently, Eq(Ũ) ↠ U × U is a path object for U (Definition 1.14).' }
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
      function draw(path, p) { op(path, p); }
      /* the universe: a sheet over a line */
      var sheet = el('path', { d: curve(yhi, 0, 1) + ' L' + ux(1) + ',' + ylo(1).toFixed(1) + ' ' + curve(ylo, 1, 0).slice(1).replace(/^/, 'L') + ' Z', 'class': 'a-sheet' }, svg);
      var top = el('path', { d: curve(yhi, 0, 1), 'class': 'a-curve' }, svg);
      var bot = el('path', { d: curve(ylo, 0, 1), 'class': 'a-curve' }, svg);
      var lft = el('path', { d: 'M' + ux(0) + ',' + yhi(0).toFixed(1) + ' L' + ux(0) + ',' + ylo(0).toFixed(1), 'class': 'a-curve' }, svg);
      var rgt = el('path', { d: 'M' + ux(1) + ',' + yhi(1).toFixed(1) + ' L' + ux(1) + ',' + ylo(1).toFixed(1), 'class': 'a-curve' }, svg);
      var base = el('path', { d: curve(yb, 0, 1), 'class': 'a-base' }, svg);
      var lUt = label(svg, X0 - 14, 92, '*Ũ*', 'a-math a-big', 'end');
      var lU = label(svg, X0 - 14, YB + 8, '*U*', 'a-math a-big', 'end');
      var pArr = arrow(svg, 'M' + (X1 + 18) + ',150 L' + (X1 + 18) + ',236', mk, 'a-arrow', true);
      var lp = label(svg, X1 + 28, 200, 'p', 'a-math', 'start');
      /* fibres */
      var FU = []; for (var i = 0; i < 13; i++) FU.push(0.04 + 0.92 * i / 12);
      var fibs = FU.map(function (u) { return el('path', { d: 'M' + ux(u).toFixed(1) + ',' + (ylo(u) - 6).toFixed(1) + ' L' + ux(u).toFixed(1) + ',' + (yhi(u) + 8).toFixed(1), 'class': 'a-fib' }, svg); });
      var feet = FU.map(function (u) { return el('circle', { cx: ux(u), cy: yb(u), r: 2.2, 'class': 'a-dot' }, svg); });
      /* the image of chi and the fibres over it */
      var CA = 0.36, CB = 0.6;
      var chiBand = el('path', { d: curve(yhi, CA, CB) + ' L' + ux(CB).toFixed(1) + ',' + ylo(CB).toFixed(1) + ' ' + curve(ylo, CB, CA).replace(/^M/, 'L') + ' Z', 'class': 'a-band' }, svg);
      svg.insertBefore(chiBand, fibs[0]);
      var chiArc = el('path', { d: curve(yb, CA, CB), 'class': 'a-curve a-acc-stroke a-hlx' }, svg);
      var chiEnds = [CA, CB].map(function (u) { return el('circle', { cx: ux(u), cy: yb(u), r: 4.2, 'class': 'a-dot-acc' }, svg); });
      var lchiX = label(svg, ux((CA + CB) / 2), yb((CA + CB) / 2) + 28, 'χ(X)', 'a-math a-acc-text');
      /* pullback square on the left */
      var sq = el('g', null, svg);
      var Q = { E: [70, 92], Ut: [210, 92], X: [70, 222], U: [210, 222] };
      label(sq, Q.E[0], Q.E[1] + 7, 'E'); label(sq, Q.Ut[0], Q.Ut[1] + 7, '*Ũ*');
      label(sq, Q.X[0], Q.X[1] + 7, 'X'); label(sq, Q.U[0], Q.U[1] + 7, '*U*');
      var sqA = [
        arrow(sq, 'M88,92 L186,92', mk, 'a-arrow'),
        arrow(sq, 'M70,110 L70,200', mk, 'a-arrow', true),
        arrow(sq, 'M210,110 L210,200', mk, 'a-arrow', true),
        arrow(sq, 'M88,222 L186,222', mk, 'a-arrow')
      ];
      var corner = el('path', { d: 'M86,124 L98,124 L98,112', 'class': 'a-curve' }, sq);
      var lchi = label(sq, 140, 245, 'χ', 'a-math a-acc-text');
      var lstrict = label(sq, 140, 150, '=', 'a-math a-big');
      /* path from a to b */
      var UA = 0.12, UB = 0.84;
      var la = label(svg, ux(UA), yb(UA) + 26, 'a', 'a-math');
      var lb = label(svg, ux(UB), yb(UB) + 26, 'b', 'a-math');
      var pth = el('path', { d: curve(yb, UA, UB), 'class': 'a-curve a-acc-stroke a-hlb' }, svg);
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
      var lEq = label(svg, ux(0.48), 40, '*Ũ*_{a}  ≃  *Ũ*_{b}', 'a-math a-acc-text');
      /* univalence: the path object on the left */
      var po = el('g', null, svg);
      label(po, 70, 99, '*U*'); label(po, 210, 99, '*Eq(Ũ)*'); label(po, 210, 229, '*U × U*');
      var poA = [arrow(po, 'M88,92 L170,92', mk, 'a-arrow a-acc-stroke'), arrow(po, 'M84,108 L182,206', mk, 'a-arrow'), arrow(po, 'M210,110 L210,200', mk, 'a-arrow', true)];
      label(po, 129, 82, '∼', 'a-math a-acc-text'); label(po, 118, 172, 'Δ', 'a-math', 'end');
      var formula = label(svg, ux(0.48), 40, '(a = b)  ≃  (*Ũ*_{a} ≃ *Ũ*_{b})', 'a-math a-big');

      return function (t) {
        /* scene 1: the universe is drawn */
        draw(base, seg(t, 0, 1)); op(lU, seg(t, 0.4, 1));
        draw(bot, seg(t, 0.6, 1.4)); draw(top, seg(t, 0.8, 1.6)); draw(lft, seg(t, 1.4, 1.7)); draw(rgt, seg(t, 1.5, 1.8));
        op(sheet, seg(t, 1.6, 2.4)); op(lUt, seg(t, 1.2, 1.8));
        var dim = 1 - 0.65 * seg(t, 12, 12.8) * (1 - seg(t, 19.5, 20.3)) - 0.6 * seg(t, 8.4, 9) * (1 - seg(t, 12, 12.6));
        fibs.forEach(function (f, i) { draw(f, seg(t, 1.8 + i * 0.16, 2.3 + i * 0.16)); op(f, (t > 1.8 + i * 0.16 ? 1 : 0) * dim); });
        feet.forEach(function (f, i) { op(f, seg(t, 1.8 + i * 0.16, 2.3 + i * 0.16) * dim); });
        pArr.set(seg(t, 3.6, 4.4)); op(lp, seg(t, 4.1, 4.6));
        /* scene 2: classification */
        var s2 = seg(t, 5, 5.6) * (1 - seg(t, 19.5, 20.3));
        op(sq, s2);
        sqA[0].set(seg(t, 5.6, 6.4)); sqA[1].set(seg(t, 6, 6.8)); sqA[2].set(seg(t, 6.2, 7)); sqA[3].set(seg(t, 6.8, 7.8));
        op(lchi, seg(t, 7.4, 8)); op(corner, seg(t, 8.4, 9)); op(lstrict, seg(t, 9.6, 10.4));
        var chiOut = 1 - seg(t, 12, 12.6);
        op(chiArc, seg(t, 7.8, 8.6) * chiOut); op(chiBand, seg(t, 8.4, 9.2) * chiOut);
        chiEnds.forEach(function (c) { op(c, seg(t, 8.2, 8.8) * chiOut); }); op(lchiX, seg(t, 8.2, 8.8) * chiOut);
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
  var TOPOS = '𝒯<sub>∞</sub>';
  var B_H = 'Tribes<sub>Π,Σ,id</sub>(' + TOPOS + ')';
  var A_H = 'Tribes<span class="ss"><span>U≥<i>k</i></span><span>Π,Σ,id</span></span>(' + TOPOS + ')';
  var SPAN = {
    h: 320,
    speed: 2, /* the proof plays faster than the universe sketch */
    scenes: [
      { t0: 0, t1: 7, cap: 'Fix an ∞-topos ' + TOPOS + ', with a universe Ũ ↠ U classifying its λ-compact objects. Around it lies the space of Π-tribes that strictify it, ' + B_H + '. Some of them also strictify the universe: they carry a strict univalent universe, and form ' + A_H + '.' },
      { t0: 7, t1: 9.2, cap: 'Start from any presentation of the ∞-topos ' + TOPOS + ': a Π-tribe <i>T</i>, an object of ' + B_H + '.' },
      { t0: 9.2, t1: 11.6, cap: 'Take its semicubical frames: sc Fr(<i>T</i>) → <i>T</i> is a DK-equivalence.' },
      { t0: 11.6, t1: 14.2, cap: 'Then the frames of those: Fr(sc Fr(<i>T</i>)) is both semicubical and semisimplicial (Remark 4.2), and evaluation is again a DK-equivalence (Theorem 1.5).' },
      { t0: 14.2, t1: 16.8, cap: 'Its presheaf presentation <i>R</i>(<i>T</i>) (Construction 3.9, with <i>T</i> replaced by sc Fr(<i>T</i>)) has strict univalent universes (Proposition 3.15), and ょ: Fr(sc Fr(<i>T</i>)) → <i>R</i>(<i>T</i>) reaches it (Remark 3.13).' },
      { t0: 16.8, t1: 19.6, cap: 'Cherradi’s strictification of ょ (Theorem 1.9) gives a span Fr(sc Fr(<i>T</i>)) ← <i>S</i><sub>ょ</sub> → <i>R</i>(<i>T</i>) of DK-equivalences.' },
      { t0: 19.6, t1: 22.4, cap: 'Since Fr(sc Fr(<i>T</i>)) is semicubical, the left leg has a section σ of tribes. Composing with the right leg gives <i>F</i> = <i>t</i> ∘ σ.' },
      { t0: 22.4, t1: 25, cap: 'Strictify again, now <i>F</i> (Theorem 1.9): a span Fr(sc Fr(<i>T</i>)) ← <i>S<sub>F</sub></i> → <i>R</i>(<i>T</i>) of DK-equivalences.' },
      { t0: 25, t1: 28, cap: 'If <i>T</i> has U<sub>≥<i>k</i></sub>-universes, so do all the categories in the diagram, and all the arrows preserve them.' },
      { t0: 28, t1: 32, cap: 'Every choice is functorial in <i>T</i>, so the spans assemble into natural transformations id ⇐ <i>S</i> ⇒ <i>R</i>(−) in Fun(' + B_H + ', ' + B_H + '), which are DK-equivalences at every <i>T</i>. The functor <i>R</i>(−) lands in ' + A_H + ' and restricts to it, giving <i>i</i>: ' + A_H + ' ⇄ ' + B_H + ' : <i>R</i>(−).' },
      { t0: 32, t1: 38, cap: 'On localizations, <i>Li</i>: <i>L</i> ' + A_H + ' ⇄ <i>L</i> ' + B_H + ' : <i>LR</i>(−) are inverse equivalences. As <i>L</i> ' + B_H + ' ≃ ∗, the space of presentations with universes is contractible (Theorem 4.3).' }
    ],
    build: function (svg) {
      var mk = markers(svg);
      /* the first slide: the ∞-topos and the space of tribes presenting it */
      var intro = el('g', null, svg);
      var CX = 320, CY = 168, BX = 96, BY = 54;
      var NT = 14, HL = [1, 4, 6, 9, 12], tribes = [];
      for (var q = 0; q < NT; q++) {
        var an = Math.PI * 2 * q / NT + Math.PI / NT, jr = 1 + 0.07 * Math.sin(5 * q + 1);
        var px = CX + 232 * jr * Math.cos(an), py = CY + 112 * jr * Math.sin(an);
        var dx = px - CX, dy = py - CY, k = 1 / Math.sqrt((dx / BX) * (dx / BX) + (dy / BY) * (dy / BY));
        var hl = HL.indexOf(q) >= 0;
        var ln = el('path', { d: 'M' + px.toFixed(1) + ',' + py.toFixed(1) + ' L' + (CX + dx * k * 1.04).toFixed(1) + ',' + (CY + dy * k * 1.04).toFixed(1), 'class': 'a-hair' }, intro);
        var dt = el('circle', { cx: px.toFixed(1), cy: py.toFixed(1), r: 5, 'class': 'a-dot' }, intro);
        var bd = null, hln = null;
        if (hl) {
          hln = el('path', { d: ln.getAttribute('d'), 'class': 'a-curve a-acc-stroke', 'stroke-width': 1.6 }, intro);
          bd = el('g', { 'class': 'a-badge' }, intro);
          el('circle', { cx: (px + 13).toFixed(1), cy: (py - 11).toFixed(1), r: 8 }, bd);
          label(bd, px + 13, py - 7, 'U', 'a-badge-t');
        }
        tribes.push({ ln: ln, dot: dt, hl: hl, bd: bd, hln: hln });
      }
      var topos = el('ellipse', { cx: CX, cy: CY, rx: BX, ry: BY, 'class': 'a-region' }, intro);
      var lTop = label(intro, CX - 30, CY + 10, '𝒯_{∞}', 'a-math a-big');
      var uni = el('g', null, intro);
      label(uni, CX + 36, CY - 14, '*Ũ*', 'a-math');
      label(uni, CX + 36, CY + 38, '*U*', 'a-math');
      var uArr = arrow(uni, 'M' + (CX + 36) + ',' + (CY - 6) + ' L' + (CX + 36) + ',' + (CY + 20), mk, 'a-arrow', true);
      var lSpace = label(intro, CX, 22, 'Π-tribes presenting 𝒯_{∞}', 'a-math a-small');
      function drawIntro(t) {
        op(topos, seg(t, 0.2, 0.9)); op(lTop, seg(t, 0.3, 1));
        op(uni, seg(t, 1.1, 1.7)); uArr.set(seg(t, 1.2, 1.9));
        tribes.forEach(function (o, i) {
          var a0 = 2.1 + 0.1 * i;
          op(o.dot, seg(t, a0, a0 + 0.4)); op(o.ln, seg(t, a0 + 0.1, a0 + 0.5));
          if (o.hl) {
            var j = HL.indexOf(i), h0 = 4.2 + 0.25 * j, h = seg(t, h0, h0 + 0.4);
            o.dot.setAttribute('class', h > 0.5 ? 'a-dot-acc' : 'a-dot');
            o.dot.setAttribute('r', (5 + 1.5 * h).toFixed(2));
            op(o.hln, h); op(o.bd, seg(t, h0 + 0.2, h0 + 0.6));
          }
        });
        op(lSpace, seg(t, 2.6, 3.2));
        var gone = ease(seg(t, 7, 7.6));
        op(intro, 1 - gone);
        intro.setAttribute('transform', 'translate(0,' + (-14 * gone).toFixed(1) + ')');
      }

      var main = el('g', null, svg);
      function node(x, y, s, badge) {
        var g = el('g', null, main);
        label(g, x, y + 7, s, 'a-math a-node');
        var b = null;
        if (badge) {
          b = el('g', { 'class': 'a-badge' }, g);
          el('circle', { cx: x + badge[0], cy: y + badge[1], r: 9 }, b);
          label(b, x + badge[0], y + badge[1] + 4.5, 'U', 'a-badge-t');
        }
        return { g: g, badge: b };
      }
      function lab(x, y, s, cls, anchor) { return label(main, x, y, s, cls || 'a-math a-small', anchor); }
      var T = node(58, 278, 'T', [22, -18]);
      var SC = node(58, 165, '*sc Fr*(T)', [44, -20]);
      var FR = node(232, 165, '*Fr*(*sc Fr*(T))', [80, -20]);
      var R = node(482, 165, 'R(T)', [38, -20]);
      var SY = node(366, 52, 'S_{ょ}');
      var SF = node(366, 282, 'S_{F}', [30, 2]);
      var aT = arrow(main, 'M58,186 L58,256', mk, 'a-arrow'); var lT = lab(68, 226, '∼', 'a-math', 'start');
      var aSC = arrow(main, 'M164,165 L110,165', mk, 'a-arrow'); var lSC = lab(137, 154, '∼', 'a-math');
      var aY = arrow(main, 'M302,165 L450,165', mk, 'a-arrow'); var lY = lab(376, 156, 'ょ', 'a-up a-small');
      var yl = arrow(main, 'M350,66 L262,144', mk, 'a-arrow'); var lyl = lab(296, 96, 's  ∼', 'a-math a-small', 'end');
      var yr = arrow(main, 'M382,66 L470,144', mk, 'a-arrow'); var lyr = lab(436, 96, '∼  t', 'a-math a-small', 'start');
      var sg = arrow(main, 'M226,144 Q246,64 344,50', mk, 'a-arrow a-acc-stroke'); var lsg = lab(254, 78, 'σ', 'a-math a-acc-text', 'end');
      var lFc = lab(540, 66, 'F = t ∘ σ', 'a-math a-acc-text');
      var fl = arrow(main, 'M350,266 L262,186', mk, 'a-arrow a-acc-stroke'); var lfl = lab(296, 240, '∼', 'a-math a-acc-text', 'end');
      var fr = arrow(main, 'M382,266 L470,186', mk, 'a-arrow a-acc-stroke'); var lfr = lab(436, 240, '∼', 'a-math a-acc-text', 'start');

      /* the span of natural transformations */
      var nat = el('g', null, svg);
      var B_S = '*Tribes*_{*Π,Σ,id*}(𝒯_{∞})', A_S = '*Tribes*^_{*U*≥k|*Π,Σ,id*}(𝒯_{∞})';
      function dbl(x1, y1, x2, y2) {
        var dx = x2 - x1, dy = y2 - y1, L = Math.sqrt(dx * dx + dy * dy), ux = dx / L, uy = dy / L, nx = -uy * 2.4, ny = ux * 2.4;
        var g = el('g', null, nat), ex = x2 - ux * 4, ey = y2 - uy * 4;
        [1, -1].forEach(function (k) {
          el('path', { d: 'M' + (x1 + k * nx).toFixed(1) + ',' + (y1 + k * ny).toFixed(1) + ' L' + (ex + k * nx).toFixed(1) + ',' + (ey + k * ny).toFixed(1), 'class': 'a-arrow' }, g);
        });
        var bx = x2 - ux * 10, by = y2 - uy * 10;
        el('path', { d: 'M' + (bx - uy * 7).toFixed(1) + ',' + (by + ux * 7).toFixed(1) + ' L' + x2 + ',' + y2 + ' L' + (bx + uy * 7).toFixed(1) + ',' + (by - ux * 7).toFixed(1), 'class': 'a-fill-ink' }, g);
        return g;
      }
      label(nat, 320, 58, 'S', 'a-math a-node');
      label(nat, 150, 190, '*id*', 'a-math a-node');
      label(nat, 490, 190, 'R(−)', 'a-math a-node');
      var nl = dbl(300, 70, 176, 166), nr = dbl(340, 70, 464, 166);
      var nlt = label(nat, 226, 108, '∼', 'a-math', 'end'), nrt = label(nat, 414, 108, '∼', 'a-math', 'start');
      var nfun = label(nat, 320, 250, 'in  *Fun*( ' + B_S + ' ,  ' + B_S + ' )', 'a-math a-small');
      var nres = label(nat, 320, 292, 'R(−) :  ' + B_S + '  →  ' + A_S, 'a-math a-small a-acc-text');

      /* the last slide: localizations */
      var loc = el('g', null, svg);
      var blobA = el('ellipse', { cx: 160, cy: 172, rx: 62, ry: 44, 'class': 'a-region a-blob' }, loc);
      var blobB = el('ellipse', { cx: 480, cy: 172, rx: 62, ry: 44, 'class': 'a-region a-blob' }, loc);
      var lA = label(loc, 160, 108, 'L ' + A_S, 'a-math a-node');
      var lB = label(loc, 480, 108, 'L ' + B_S, 'a-math a-node');
      var li = arrow(loc, 'M236,156 Q320,124 404,156', mk, 'a-arrow');
      var lr = arrow(loc, 'M404,188 Q320,220 236,188', mk, 'a-arrow');
      label(loc, 320, 128, 'Li', 'a-math a-small');
      label(loc, 320, 236, 'LR(−)', 'a-math a-small');
      var star = label(loc, 330, 286, 'L ' + A_S + '  ≃  L ' + B_S + '  ≃  ∗', 'a-math a-node a-acc-text');

      var rest = function (t) {
        op(T.g, seg(t, 0.2, 0.8));
        op(SC.g, seg(t, 2.3, 2.9)); aT.set(seg(t, 2.6, 3.2)); op(lT, seg(t, 2.9, 3.3));
        op(FR.g, seg(t, 4.7, 5.3)); aSC.set(seg(t, 5, 5.6)); op(lSC, seg(t, 5.3, 5.7));
        op(R.g, seg(t, 7.3, 7.9)); aY.set(seg(t, 7.6, 8.2)); op(lY, seg(t, 7.9, 8.3));
        op(R.badge, seg(t, 8.4, 8.9));
        op(SY.g, seg(t, 9.9, 10.5)); yl.set(seg(t, 10.2, 10.8)); yr.set(seg(t, 10.4, 11)); op(lyl, seg(t, 10.7, 11.1)); op(lyr, seg(t, 10.9, 11.3));
        /* the direct arrow is replaced by the span */
        var dimY = 1 - 0.6 * seg(t, 11.2, 11.8);
        op(aY.node, seg(t, 7.6, 8.2) * dimY); op(lY, seg(t, 7.9, 8.3) * dimY);
        /* section and composite */
        sg.set(seg(t, 12.8, 13.4)); op(lsg, seg(t, 13.1, 13.5));
        var hi = seg(t, 13.8, 14.2) * (1 - seg(t, 17.6, 18));
        yr.node.classList.toggle('a-acc-stroke', hi > 0.5); yr.node.classList.toggle('a-hl', hi > 0.5);
        op(lFc, hi);
        var dimTop = 1 - 0.55 * seg(t, 15.5, 16);
        op(SY.g, seg(t, 9.9, 10.5) * dimTop); op(yl.node, seg(t, 10.2, 10.8) * dimTop);
        op(sg.node, seg(t, 12.8, 13.4) * dimTop);
        /* the second strictification */
        op(SF.g, seg(t, 15.6, 16.2)); fl.set(seg(t, 15.9, 16.5)); fr.set(seg(t, 16.1, 16.7)); op(lfl, seg(t, 16.4, 16.8)); op(lfr, seg(t, 16.6, 17));
        /* S_yo, the section and yo leave the picture */
        var gone = 1 - seg(t, 18, 18.6);
        op(SY.g, seg(t, 9.9, 10.5) * dimTop * gone); op(yl.node, seg(t, 10.2, 10.8) * dimTop * gone);
        op(yr.node, seg(t, 10.4, 11) * gone); op(lyl, seg(t, 10.7, 11.1) * gone); op(lyr, seg(t, 10.9, 11.3) * gone);
        op(sg.node, seg(t, 12.8, 13.4) * dimTop * gone); op(lsg, seg(t, 13.1, 13.5) * gone);
        op(aY.node, seg(t, 7.6, 8.2) * dimY * gone); op(lY, seg(t, 7.9, 8.3) * dimY * gone);
        /* if T has universes, everybody does */
        op(T.badge, seg(t, 18.2, 18.7)); op(SC.badge, seg(t, 18.6, 19.1)); op(FR.badge, seg(t, 19, 19.5)); op(SF.badge, seg(t, 19.4, 19.9));
        /* the diagram lifts away for the natural transformations, then for the localizations */
        var out0 = ease(seg(t, 21, 21.7));
        op(main, 1 - out0);
        main.setAttribute('transform', 'translate(0,' + (-14 * out0).toFixed(1) + ')');
        var in1 = ease(seg(t, 21.4, 22.2)), out = ease(seg(t, 25, 25.7));
        op(nat, in1 * (1 - out));
        nat.setAttribute('transform', 'translate(0,' + (14 * (1 - in1) - 14 * out).toFixed(1) + ')');
        op(nl, seg(t, 22.2, 22.8)); op(nr, seg(t, 22.4, 23)); op(nlt, seg(t, 22.6, 23)); op(nrt, seg(t, 22.8, 23.2));
        op(nfun, seg(t, 23, 23.6)); op(nres, seg(t, 23.6, 24.2));
        var inn = ease(seg(t, 25.4, 26.2));
        op(loc, inn);
        loc.setAttribute('transform', 'translate(0,' + (14 * (1 - inn)).toFixed(1) + ')');
        li.set(seg(t, 26.2, 26.8)); lr.set(seg(t, 26.6, 27.2));
        var shrink = ease(seg(t, 27.6, 29));
        blobA.setAttribute('rx', lerp(62, 6, shrink)); blobA.setAttribute('ry', lerp(44, 6, shrink));
        blobB.setAttribute('rx', lerp(62, 6, shrink)); blobB.setAttribute('ry', lerp(44, 6, shrink));
        blobA.classList.toggle('is-point', shrink > 0.9); blobB.classList.toggle('is-point', shrink > 0.9);
        op(star, seg(t, 28.6, 29.4));
      };
      return function (t) { drawIntro(t); rest(t - 7); };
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
