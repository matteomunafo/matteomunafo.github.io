/* Shared bits: reduced motion, theme, nav progress, reveal. */
(function () {
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  window.SITE = {
    reduced: mq.matches,
    theme: document.documentElement.getAttribute('data-theme'),
    listeners: [],
    onTheme: function (fn) { this.listeners.push(fn); },
    setTheme: function (t) {
      if (t === this.theme) return;
      this.theme = t;
      document.documentElement.setAttribute('data-theme', t);
      this.listeners.forEach(function (fn) { fn(t); });
    },
    css: function (name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  };
  mq.addEventListener && mq.addEventListener('change', function (e) { SITE.reduced = e.matches; });

  /* theme: a button in the menu; remembers the choice for this visit */
  var tb = document.querySelector('.theme-btn');
  function label() { tb.setAttribute('aria-label', SITE.theme === 'dark' ? 'Switch to the light theme' : 'Switch to the dark theme'); }
  try { var saved = sessionStorage.getItem('theme'); if (saved) SITE.setTheme(saved); } catch (e) {}
  if (tb) { label(); tb.addEventListener('click', function () { SITE.setTheme(SITE.theme === 'dark' ? 'light' : 'dark'); try { sessionStorage.setItem('theme', SITE.theme); } catch (e) {} label(); }); }

  /* nav: reading progress; on small screens the menu opens from a button */
  var bar = document.querySelector('.nav-progress span');
  function onScroll() {
    var h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (h > 0 ? scrollY / h : 0).toFixed(4) + ')';
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  var nav = document.querySelector('.nav'), mb = document.querySelector('.menu-btn');
  if (mb) mb.addEventListener('click', function () {
    var open = nav.classList.toggle('is-open'); mb.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  /* reveal blocks as they enter */
  var rv = document.querySelectorAll('.block-head, .row, .news li, .pub, .note, .talk-list li, .entry, .figure, .thm, .area');
  Array.prototype.forEach.call(rv, function (el, i) { el.classList.add('rv'); el.style.transitionDelay = ((i % 4) * 0.08) + 's'; });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  Array.prototype.forEach.call(rv, function (el) { io.observe(el); });
})();

/* a canvas helper: DPR-aware size, and run only while visible */
function fitCanvas(c) {
  var r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
  c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
  return { w: r.width, h: r.height, d: d };
}
function whileVisible(el, start, stop) {
  new IntersectionObserver(function (es) { es[0].isIntersecting ? start() : stop(); }, { rootMargin: '100px' }).observe(el);
}
