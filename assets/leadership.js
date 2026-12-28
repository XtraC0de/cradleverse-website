/* Animated portraits: one person, several artistic worlds. Every .wp on the page changes to the same world at the same moment. */
(function () {
  var HOLD = 5000, FADE = 1150;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var all = [], timer = 0, userPaused = reduce.matches;
  function awake() { return !userPaused && !document.hidden && all.some(function (a) { return a.seen(); }); }
  /* one clock for everybody */
  function plan() {
    clearTimeout(timer); all.forEach(function (a) { a.paint(); });
    if (awake() && !all.some(function (a) { return a.busy(); })) timer = setTimeout(function () { show((all[0].now() + 1) % all[0].n); }, HOLD);
  }
  /* wait until everybody has the picture, then change together */
  function show(i) {
    clearTimeout(timer);
    Promise.all(all.map(function (a) { return a.load(i % a.n).catch(function () {}); })).then(function () { all.forEach(function (a) { a.go(i % a.n); }); });
  }
  document.querySelectorAll('.wp').forEach(function (wp) {
    var imgs = [].slice.call(wp.querySelectorAll('.wp-frame img'));
    var dots = [].slice.call(wp.querySelectorAll('.wp-dots button'));
    var play = wp.querySelector('.wp-play'), label = wp.querySelector('.wp-style');
    if (imgs.length < 2) return;
    var now = 0, busy = 0, wanted = -1, seen = false;
    wp.style.setProperty('--hold', HOLD + 'ms');

    function load(i) {
      var m = imgs[i];
      if (m.dataset.srcset) { m.srcset = m.dataset.srcset; delete m.dataset.srcset; }
      if (m.dataset.src) { m.src = m.dataset.src; delete m.dataset.src; }
      return m.decode ? m.decode() : Promise.resolve();
    }
    function running() { return awake(); }
    function paint() {
      wp.classList.toggle('is-playing', running());
      wp.classList.toggle('is-paused', userPaused);
      play.setAttribute('aria-label', userPaused ? 'Play the changing portrait' : 'Pause the changing portrait');
      dots.forEach(function (d, i) { d.setAttribute('aria-pressed', i === now); });
    }
    function go(i) {
      if (i === now && !busy) return;
      if (busy) { wanted = i; return; }
      busy = 1; wp.style.setProperty('--hold', HOLD + FADE + 'ms');
      load(i).then(function () {
        var from = imgs[now], to = imgs[i];
        now = i; wp.style.setProperty('--c', to.dataset.glow); label.textContent = to.dataset.style; paint();
        to.classList.add('is-in');
        setTimeout(function () {
          from.classList.remove('is-on'); from.setAttribute('aria-hidden', 'true');
          to.classList.add('is-on'); to.classList.remove('is-in'); to.removeAttribute('aria-hidden');
          busy = 0;
          if (wanted > -1 && wanted !== now) { var w = wanted; wanted = -1; go(w); } else { wanted = -1; plan(); }
        }, reduce.matches ? 0 : FADE);
      }).catch(function () { busy = 0; plan(); });
    }
    dots.forEach(function (d, i) { d.addEventListener('click', function () { show(i); }); });
    play.addEventListener('click', function () { userPaused = !userPaused; plan(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { seen = e[0].isIntersecting; plan(); }, { threshold: .25 }).observe(wp);
    else { seen = true; }
    all.push({ n: imgs.length, load: load, go: go, paint: paint, now: function () { return now; }, busy: function () { return busy; }, seen: function () { return seen; } });
    wp.classList.add('is-ready'); paint();
    /* first portrait is already there; fetch the others one by one once the page has settled */
    function rest() { imgs.slice(1).reduce(function (p, m, i) { return p.then(function () { return load(i + 1); }).catch(function () {}); }, Promise.resolve()); }
    function later() { window.requestIdleCallback ? requestIdleCallback(rest, { timeout: 1500 }) : setTimeout(rest, 300); }
    document.readyState === 'complete' ? later() : addEventListener('load', later);
  });
  if (!all.length) return;
  document.addEventListener('visibilitychange', plan);
  reduce.addEventListener && reduce.addEventListener('change', function () { userPaused = reduce.matches; plan(); });
  plan();
})();
