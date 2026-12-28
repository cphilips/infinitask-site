/* InfiniTask, new site design. */
(function () {
  // Paste a Formspree or Buttondown address here, as in site.js. Empty = opens an email.
  var SIGNUP_ENDPOINT = '';
  var CONTACT_EMAIL = 'support@infinitask.app';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  $('#year').textContent = new Date().getFullYear();

  /* The bar takes light or dark ink from the section underneath it. */
  var bar = $('#bar'), sections = all('main > section'), queued = false;
  var paint = function () {
    queued = false;
    var under = sections.filter(function (s) {
      var r = s.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40;
    })[0];
    // The blue section starts out as page colour, so it counts as light at first.
    var dark = under && under.hasAttribute('data-dark') &&
      !(under.id === 'devices' && under.getBoundingClientRect().top > -130);
    if (under && under.id === 'top' && under.getBoundingClientRect().bottom < 300) { dark = false; }
    bar.classList.toggle('is-stuck', window.scrollY > 24);
    bar.classList.toggle('is-light', !dark);
  };
  window.addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(paint); } }, { passive: true });
  window.addEventListener('resize', paint);
  paint();

  /* The small-screen menu closes once you've chosen, or tapped elsewhere */
  var menu = $('#menu');
  document.addEventListener('click', function (e) { if (menu.open && !e.target.closest('summary')) { menu.open = false; } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { menu.open = false; } });

  /* Arrive softly */
  var risers = all('.rise');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    risers.forEach(function (el) { io.observe(el); });
  } else { risers.forEach(function (el) { el.classList.add('is-in'); }); }

  /* Infinity's light, wherever it shows: the theme picker, its Pro card and its window.
     One clock, so a phone and the space behind it move as one. */
  // Words that sit straight on the light in the Today picture: x, y, width, height, how bright it may get behind them
  var PHONE_WORDS = [[0, 6, 402, 44, .09], [16, 120, 96, 40, .15], [16, 168, 130, 20, .034], [0, 237, 402, 62, .034]];
  var clock = 24, last = 0, frame = 0, glows = [];
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var moving = function () { return glows.filter(function (g) { return g.seen && g.lights && g.isOn(); }); };
  var tick = function (now) {
    var on = moving(); frame = 0;
    if (!on.length || still.matches) { return; }
    clock += Math.min(0.05, Math.max(0, now - last) / 1000) * 0.9; last = now;
    on.forEach(function (g) { g.paint(); });
    frame = requestAnimationFrame(tick);
  };
  // Returns a function to call when what `isOn` says may have changed.
  var glow = function (root, isOn) {
    var g = { seen: false, isOn: isOn, lights: null, paint: function () { g.lights.forEach(function (l) { l(clock); }); } };
    var update = function () {
      if (!g.seen || !window.InfinityLight) { return; }
      if (!g.lights) {
        g.lights = all('[data-light]', root).map(function (c) {
          var kind = c.dataset.light, tier = /ultra|infinite|stars/.test(kind) && SupporterLight(c, kind);
          // The app runs ULTRA and INFINITE at full speed; Infinity's clock is a touch slower.
          var light = tier ? function (time) { tier(time / 0.9); } : InfinityLight(c, c.dataset.light === 'stage' ? { sharp: 1, level: 0.5, fade: 0.2 } :
            { sharp: 2, wide: 402, level: 0.426, fade: 0.57, words: PHONE_WORDS });
          if (light) { c.classList.add('is-ready'); }
          return light;
        }).filter(Boolean);
      }
      g.paint();
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { g.seen = es[es.length - 1].isIntersecting; update(); }, { rootMargin: '120px' }).observe(root);
    } else { g.seen = true; }
    window.addEventListener('resize', update);
    still.addEventListener('change', update);
    glows.push(g);
    return update;
  };

  /* Themes */
  var looks = $('#looks');
  if (looks) {
  var phones = all('.looks__row button'), dots = all('[data-pick]'), label = $('#lookName');
  var shine = glow(looks, function () { return looks.dataset.look === 'infinity'; });
  var pick = function (look, focus) {
    phones.forEach(function (p, i) {
      var on = p.dataset.look === look;
      p.classList.toggle('is-on', on);
      if (on) { looks.style.setProperty('--at', i); }
    });
    dots.forEach(function (d) {
      var on = d.dataset.pick === look;
      d.setAttribute('aria-checked', on); d.tabIndex = on ? 0 : -1;
      if (!on) { return; }
      label.textContent = d.dataset.name;
      if ('pro' in d.dataset) { label.insertAdjacentHTML('beforeend', '<img src="img/icon/pro-badge.webp" alt="Pro">'); }
      if (focus) { d.focus(); }
    });
    looks.dataset.look = look;
    shine();
  };
  phones.forEach(function (p) { p.addEventListener('click', function () { pick(p.dataset.look); }); });
  dots.forEach(function (d, i) {
    d.addEventListener('click', function () { pick(d.dataset.pick); });
    d.addEventListener('keydown', function (e) {
      var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (step) { e.preventDefault(); pick(dots[(i + step + dots.length) % dots.length].dataset.pick, true); }
    });
  });
  pick('light');
  }

  all('.extras [data-glow], .tiers [data-glow]').forEach(function (el) { glow(el, function () { return true; }); });

  /* Pro cards open one window that steps through every feature */
  var sheet = $('#sheet');
  if (sheet) {
    var panels = all('.sheet__panel', sheet), at = 0, opener;
    var shown = $('[data-glow]', sheet), shineSheet = shown && glow(shown, function () { return sheet.open && panels[at].contains(shown); });
    var step = function (i) {
      at = (i + panels.length) % panels.length;
      panels.forEach(function (p, n) { p.classList.toggle('is-on', n === at); });
      sheet.setAttribute('aria-label', panels[at].getAttribute('aria-label') + ', Pro feature');
      $('.sheet__nav span').textContent = (at + 1) + ' of ' + panels.length;
      $('.sheet__scroll').scrollTop = 0;
      if (shineSheet) { shineSheet(); }
    };
    all('.extras button').forEach(function (b, i) {
      b.addEventListener('click', function () { opener = b; step(i); sheet.showModal(); $('.sheet__scroll').scrollTop = 0; });
    });
    sheet.addEventListener('click', function (e) {
      var go = e.target.closest('[data-go]');
      if (e.target === sheet || (go && go.dataset.go === 'close')) { sheet.close(); } else if (go) { step(at + Number(go.dataset.go)); }
    });
    sheet.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { step(at - 1); } else if (e.key === 'ArrowRight') { step(at + 1); }
    });
    sheet.addEventListener('close', function () { if (opener) { opener.focus({ preventScroll: true }); } });
  }

  /* Reduce Motion holds the travelling light still */
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { all('svg.loops').forEach(function (s) { s.pauseAnimations(); }); }

  /* Sign-up, as on the current site */
  var form = $('#signup'), msg = $('#formMsg');
  if (form) { form.addEventListener('submit', function (e) {
    e.preventDefault();
    var value = $('#email').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(value)) { msg.textContent = 'That email address doesn\'t look quite right.'; return; }
    if (!SIGNUP_ENDPOINT) {
      msg.textContent = 'Opening your email app so you can send it over.';
      window.location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent('Tell me when InfiniTask launches') +
        '&body=' + encodeURIComponent('Please let me know when InfiniTask is on the App Store.\n\n' + value);
      return;
    }
    msg.textContent = 'Sending…';
    fetch(SIGNUP_ENDPOINT, { method: 'POST', headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ email: value }) })
      .then(function (r) { if (!r.ok) { throw 0; } form.reset(); msg.textContent = 'Lovely. I\'ll let you know the day it lands.'; })
      .catch(function () { msg.textContent = 'That didn\'t send. Try again in a moment?'; });
  }); }

  /* Support: search the articles */
  var filter = $('#filter');
  if (!filter) { return; }
  var articles = all('.article'), groups = all('.support-section');
  filter.addEventListener('input', function () {
    var q = filter.value.trim().toLowerCase(), hits = 0;
    articles.forEach(function (a) { a.hidden = !!q && a.textContent.toLowerCase().indexOf(q) < 0; if (!a.hidden) { hits++; } });
    groups.forEach(function (g) { g.hidden = !$('.article:not([hidden])', g); });
    $('#noResults').hidden = hits > 0;
    mark();
  });

  /* Support: the section you're reading */
  var links = all('.help__nav a');
  var mark = function () {
    var now = groups.filter(function (g) { return !g.hidden && g.getBoundingClientRect().top < 200; }).pop() || groups.filter(function (g) { return !g.hidden; })[0];
    links.forEach(function (a) { a.classList.toggle('is-on', !!now && a.hash === '#' + now.id); });
  };
  window.addEventListener('scroll', mark, { passive: true });
  mark();
})();
