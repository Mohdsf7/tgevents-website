/* The Gate Events · tgevents.ae. Small interactions; the page reads fine without them. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var rtl = root.dir === 'rtl';
  var waBase = 'https://wa.me/' + (d.body.dataset.wa || '971524209996') + '?text=';
  function $(sel, el) { return (el || d).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || d).querySelectorAll(sel)); }
  function fill(text, map) { return text.replace(/\{(\w+)\}/g, function (m, k) { return k in map ? map[k] : m; }); }

  /* the chosen language is remembered, so the home page doesn't send a visitor back */
  $$('[data-lang]').forEach(function (a) {
    a.addEventListener('click', function () { try { localStorage.setItem('tg-lang', a.dataset.lang); } catch (e) {} });
  });
  try { if (!localStorage.getItem('tg-lang') && root.lang === 'ar') localStorage.setItem('tg-lang', 'ar'); } catch (e) {}

  /* top bar, progress line, floating WhatsApp button */
  var nav = $('#nav'), bar = $('.progress span'), float = $('.wa-float'), ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY || 0, h = root.scrollHeight - window.innerHeight;
    if (nav) nav.classList.toggle('is-stuck', y > 30);
    if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    if (float) float.classList.toggle('is-on', y > window.innerHeight * 0.75 && y < h - 260);
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* small-screen menu */
  var burger = $('.burger'), menu = $('#menu');
  function setMenu(open) {
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.hidden = !open;
    d.body.classList.toggle('menu-open', open);
  }
  if (burger && menu) {
    burger.addEventListener('click', function () { setMenu(menu.hidden); });
    menu.addEventListener('click', function (ev) { if (ev.target.closest('a')) setMenu(false); });
    window.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !menu.hidden) { setMenu(false); burger.focus(); } });
    window.addEventListener('resize', function () { if (window.innerWidth > 1120 && !menu.hidden) setMenu(false); });
  }

  /* things rise into view once */
  var revealed = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    revealed.forEach(function (el) { io.observe(el); });
  } else {
    revealed.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* the top bar shows where you are */
  var links = $$('.nav-links a');
  if (links.length && 'IntersectionObserver' in window) {
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute('href').split('#')[1]] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        var a = byId[en.target.id]; if (a) a.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(byId).forEach(function (id) { var s = d.getElementById(id); if (s) spy.observe(s); });
  }

  /* guest journey: the phone */
  var J = $('[data-journey]');
  if (J) {
    var steps = $$('.jstep', J), screens = $$('.screen', J), phone = $('[data-phone]', J), h2 = $('[data-jh2]', J), dots = $$('.jdots i', J);
    var jnum = $('[data-jnum]', J), jname = $('[data-jname]', J), jcap = $('[data-jcap]', J);
    var cur = -1, timer = null, auto = !reduce, total = steps.length;
    var show = function (n, byUser) {
      n = (n + total) % total;
      if (byUser) { auto = false; clearInterval(timer); timer = null; }
      if (n === cur) return;
      cur = n;
      screens.forEach(function (s) {
        var on = +s.dataset.screen === n;
        s.classList.toggle('is-active', on);
        s.classList.remove('play');
        if (on) { void s.offsetWidth; s.classList.add('play'); }
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
        $$('button', s).forEach(function (b) { b.tabIndex = on ? 0 : -1; });
      });
      steps.forEach(function (b, i) { b.setAttribute('aria-pressed', i === n ? 'true' : 'false'); });
      dots.forEach(function (x, i) { x.classList.toggle('is-on', i === n); });
      phone.dataset.on = n;
      var b = steps[n];
      jnum.textContent = $('.num', b).textContent; jname.textContent = $('b', b).textContent; jcap.textContent = $('small', b).textContent;
      var title = n < 4 ? J.dataset.h2a : J.dataset.h2b;
      if (h2.textContent !== title) {
        h2.classList.add('swap');
        setTimeout(function () { h2.textContent = title; h2.classList.remove('swap'); }, reduce ? 0 : 260);
      }
    };
    steps.forEach(function (b, i) { b.addEventListener('click', function () { show(i, true); }); });
    $('[data-jprev]', J).addEventListener('click', function () { show(cur - 1, true); });
    $('[data-jnext]', J).addEventListener('click', function () { show(cur + 1, true); });
    $$('[data-go]', J).forEach(function (b) { b.addEventListener('click', function () { show(+b.dataset.go, true); }); });
    /* a swipe on the phone moves a step */
    var x0 = null;
    phone.addEventListener('touchstart', function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
    phone.addEventListener('touchend', function (ev) {
      if (x0 === null) return;
      var dx = ev.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 45) show(cur + ((dx < 0) !== rtl ? 1 : -1), true);
    }, { passive: true });
    show(0);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && auto && !timer) timer = setInterval(function () { show(cur + 1); }, 4800);
          else if (!en.isIntersecting && timer) { clearInterval(timer); timer = null; }
        });
      }, { threshold: 0.3 }).observe(J);
    }
  }

  /* packages: tabs, and the chosen size goes into the WhatsApp message */
  var tabs = $$('.ptab'), panels = $$('.ppanel');
  function pickTab(key, focus) {
    tabs.forEach(function (t) {
      var on = t.dataset.tab === key;
      t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    panels.forEach(function (p) { p.hidden = p.dataset.panel !== key; });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { pickTab(t.dataset.tab); });
    t.addEventListener('keydown', function (ev) {
      var step = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
      if (ev.key === 'Home') { ev.preventDefault(); pickTab(tabs[0].dataset.tab, true); return; }
      if (ev.key === 'End') { ev.preventDefault(); pickTab(tabs[tabs.length - 1].dataset.tab, true); return; }
      if (!step) return;
      ev.preventDefault();
      pickTab(tabs[(i + (rtl ? -step : step) + tabs.length) % tabs.length].dataset.tab, true);
    });
  });
  panels.forEach(function (p) {
    var cta = $('.pk-cta', p); if (!cta) return;
    $$('.tier input', p).forEach(function (inp) {
      inp.addEventListener('change', function () {
        var map = { name: cta.dataset.name, tier: inp.value, n: inp.dataset.n };
        $('span', cta).textContent = fill(cta.dataset.askTier, map);
        cta.href = waBase + encodeURIComponent(fill(cta.dataset.waTier, map));
      });
    });
  });
  $$('a[href^="#ppanel-"], [data-open-tab]').forEach(function (a) {
    a.addEventListener('click', function () { pickTab(a.dataset.openTab || a.getAttribute('href').slice(8)); });
  });

  /* live dashboard: a small demonstration with made-up guests */
  var D = $('[data-dash]');
  if (D) {
    var rows = $$('.dtable tbody tr', D), nEl = $('[data-arrived-n]', D), barEl = $('[data-arrived-bar]', D), counts = $$('[data-count]', D);
    var original = rows.map(function (r) { return { status: r.dataset.status, html: $('.pill', r).outerHTML }; });
    var arrived = 287, base = 287, of = 438, clock = [8, 16], sim = null, started = false;
    var setArrived = function (n) { arrived = n; nEl.textContent = n; barEl.style.width = (n / of * 100).toFixed(1) + '%'; };
    $$('[data-filter]', D).forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-filter]', D).forEach(function (x) { x.classList.toggle('is-on', x === b); });
        rows.forEach(function (r) { r.hidden = b.dataset.filter !== 'all' && r.dataset.side !== b.dataset.filter; });
      });
    });
    var countUp = function () {
      counts.forEach(function (el) {
        var to = +el.dataset.count, t0 = null;
        var tick = function (t) {
          if (t0 === null) t0 = t;
          var k = Math.min(1, (t - t0) / 1300); k = 1 - Math.pow(1 - k, 3);
          el.textContent = Math.round(to * k);
          if (k < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
      var from = base - 60, t1 = null;
      var tick2 = function (t) {
        if (t1 === null) t1 = t;
        var k = Math.min(1, (t - t1) / 1600); k = 1 - Math.pow(1 - k, 3);
        setArrived(Math.round(from + (base - from) * k));
        if (k < 1) requestAnimationFrame(tick2);
      };
      barEl.style.width = (from / of * 100) + '%';
      requestAnimationFrame(tick2);
    };
    var beat = 0;
    var simulate = function () {
      beat++;
      if (beat % 9 === 0) {            /* start the evening again */
        rows.forEach(function (r, i) { r.dataset.status = original[i].status; $('.pill', r).outerHTML = original[i].html; });
        clock = [8, 16]; setArrived(base); return;
      }
      setArrived(arrived + 1 + (beat % 2));
      if (beat % 2 === 0) {
        var next = rows.filter(function (r) { return r.dataset.status === 'accepted'; })[0];
        if (next) {
          clock[1] += 2 + (beat % 3); if (clock[1] > 59) { clock[0]++; clock[1] -= 60; }
          var pill = $('.pill', next);
          pill.className = 'pill pill-arrived';
          pill.textContent = D.dataset.arrived + ' ' + clock[0] + ':' + (clock[1] < 10 ? '0' : '') + clock[1] + (D.dataset.pm || '');
          next.dataset.status = 'arrived';
          next.classList.remove('flash'); void next.offsetWidth; next.classList.add('flash');
        }
      }
    };
    if ('IntersectionObserver' in window && !reduce) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            if (!started) { started = true; countUp(); }
            if (!sim) sim = setInterval(simulate, 2600);
          } else if (sim) { clearInterval(sim); sim = null; }
        });
      }, { threshold: 0.2 }).observe($(".browser", D));
    }
  }

  /* which package suits you: two questions */
  var Cmp = $('[data-compare]');
  if (Cmp) {
    var names = JSON.parse(Cmp.dataset.names), table = $('.ctable', Cmp), out = $('.chooser-r', Cmp), q1 = $('[data-q="1"]', Cmp), q2 = $('[data-q="2"]', Cmp), ans = {};
    var decide = function () {
      var pick = ans[1] === 'no' ? 0 : ans[1] === 'yes' && ans[2] === 'yes' ? 2 : ans[1] === 'yes' && ans[2] === 'no' ? 1 : -1;
      q2.classList.toggle('is-off', ans[1] === 'no');
      if (pick < 0) { out.hidden = true; table.removeAttribute('data-pick'); return; }
      $('[data-result]', out).textContent = fill(Cmp.dataset.result, { name: names[pick] });
      $('[data-result-link]', out).href = Cmp.dataset.waBase + encodeURIComponent(fill(Cmp.dataset.wa, { name: names[pick] }));
      out.hidden = false;
      table.dataset.pick = pick + 1;
    };
    $$('.q', Cmp).forEach(function (q) {
      $$('button', q).forEach(function (b) {
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () {
          var same = b.classList.contains('is-on');
          $$('button', q).forEach(function (x) { x.classList.remove('is-on'); x.setAttribute('aria-pressed', 'false'); });
          if (same) { delete ans[q.dataset.q]; } else { b.classList.add('is-on'); b.setAttribute('aria-pressed', 'true'); ans[q.dataset.q] = b.dataset.a; }
          decide();
        });
      });
    });
  }

  /* e-invitations: names and colour on the sample card */
  var E = $('[data-einv]');
  if (E) {
    var card = $('[data-card]', E);
    [['a', '[data-in-a]', '[data-name-a]'], ['b', '[data-in-b]', '[data-name-b]']].forEach(function (x) {
      var input = $(x[1], E), target = $(x[2], E), fallback = target.textContent;
      input.addEventListener('input', function () { target.textContent = input.value.trim() || fallback; });
    });
    $$('input[name="palette"]', E).forEach(function (r) {
      r.addEventListener('change', function () { card.className = card.className.replace(/\bp\d\b/, 'p' + r.value); });
    });
  }
})();
