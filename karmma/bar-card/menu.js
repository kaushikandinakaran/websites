/* THE BAR CARD menu page: location sides (remembered; ?loc= wins), two chapters (The Kitchen / The Bar),
   leader-dot prices, category jump strip with scroll spy, search and Vegetarian filter.
   Renders from menu-data.js (window.KK_MENU) with the selected location's prices only.
   The page HTML already holds a static Grapevine copy (for no-JavaScript visitors); this replaces it. */
(function () {
  'use strict';
  function start() {
    var KK = window.KK, MENU = window.KK_MENU, PH = window.KK_PHOTOS || {};
    var store = window.KKStore || { get: function () { return null; }, set: function () {} };
    var money = window.KKMoney || function (n) { return Number.isInteger(n) ? '$' + n : '$' + n.toFixed(2); };
    if (!KK || !MENU) return;
    var panel = document.querySelector('[data-menu]'), catbar = document.querySelector('[data-catbar]');
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-menu-tab]'));
    var search = document.getElementById('menu-search'), vegBtn = document.querySelector('[data-veg]');
    var count = document.getElementById('menu-count'), empty = document.querySelector('[data-menu-empty]');
    var state = { loc: 'grapevine', q: '', veg: false };

    var qs = null; try { qs = new URLSearchParams(location.search).get('loc'); } catch (e) { /* old browser */ }
    if (qs && MENU[qs]) { state.loc = qs; store.set('kk-loc', qs); } else { var saved = store.get('kk-loc'); if (saved && MENU[saved]) state.loc = saved; }

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function noteHtml(n) { return esc(n).replace(/\[([^\]]+)\]/g, '<span class="ph">[$1]</span>'); }
    function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'"); }

    function itemHtml(it, desc) {
      var p = it.p, price = '', vars = '', size = '';
      if (p === null) price = '<span class="it__price it__price--ask">Ask for price</span>';
      else if (Array.isArray(p)) {
        if (p.length === 1) { price = '<span class="it__price">' + money(p[0][1]) + '</span>'; size = ' <span class="it__size">(' + esc(p[0][0].toLowerCase()) + ')</span>'; }
        else if (p.length === 2 && p[0][0] === 'Glass' && p[1][0] === 'Bottle') price = '<span class="it__price">' + money(p[0][1]) + ' <i>/</i> ' + money(p[1][1]) + '</span>';
        else vars = '<ul class="it__vars" aria-label="Prices">' + p.map(function (v) { return '<li>' + noteHtml(v[0]) + ' <b>' + money(v[1]) + '</b></li>'; }).join('') + '</ul>';
      } else price = '<span class="it__price">' + money(p) + '</span>';
      var d = desc === undefined ? it.d : desc;
      return '<li class="it"><div class="it__line"><span class="it__name">' + esc(it.n) + size + '</span>' +
        (it.v ? '<span class="it__tag">Vegetarian</span>' : '') + (price ? '<span class="it__dots" aria-hidden="true"></span>' + price : '') + '</div>' +
        (d ? '<p class="it__desc">' + noteHtml(d) + '</p>' : '') + vars + '</li>';
    }
    function list(items, descFn) { return '<ul class="its" role="list">' + items.map(function (it) { return itemHtml(it, descFn ? descFn(it) : undefined); }).join('') + '</ul>'; }

    /* display order of the bar chapter (Mocktails split out of Cocktails, as on a printed bar card) */
    function arrange(cats) {
      var kitchen = cats.filter(function (c) { return !c.bar; }), bar = cats.filter(function (c) { return c.bar; });
      var byId = {}; bar.forEach(function (c) { byId[c.id] = c; });
      var out = [];
      if (byId.martinis) out.push(byId.martinis);
      if (byId.cocktails) {
        var mocks = byId.cocktails.items.filter(function (i) { return i.n === 'Mocktails'; });
        out.push({ id: 'cocktails', t: byId.cocktails.t, bar: true, note: byId.cocktails.note, items: byId.cocktails.items.filter(function (i) { return i.n !== 'Mocktails'; }) });
        if (mocks.length) out.push({ id: 'mocktails', t: 'Mocktails', bar: true, items: mocks });
      }
      ['wine', 'beer-shots'].forEach(function (id) { if (byId[id]) out.push(byId[id]); });
      bar.forEach(function (c) { if (['martinis', 'cocktails', 'wine', 'beer-shots'].indexOf(c.id) === -1) out.push(c); });
      return { kitchen: kitchen, bar: out };
    }
    function match(c, it, q) {
      if (state.veg && !it.v) return false;
      if (!q) return true;
      return norm(it.n + ' ' + (it.d || '') + ' ' + c.t + ' ' + (Array.isArray(it.p) ? it.p.map(function (v) { return v[0]; }).join(' ') : '')).indexOf(q) !== -1;
    }
    function bodyHtml(c, items) {
      if (c.id === 'happy-hour' && items.length) {
        var g = { b: [], c: [], m: [] };
        items.forEach(function (it) { var d = it.d || ''; if (/Happy hour bite\.$/.test(d)) g.b.push(it); else if (/Happy hour cocktail\.$/.test(d)) g.c.push(it); else g.m.push(it); });
        var strip = function (it) { return (it.d || '').replace(/\s*Happy hour (bite|cocktail)\.$/, ''); };
        var out = '';
        if (g.b.length) out += '<h4 class="mcat__sub">Bites <span>' + money(g.b[0].p) + ' each</span></h4>' + list(g.b, strip);
        if (g.c.length) out += '<h4 class="mcat__sub">Cocktails <span>' + money(g.c[0].p) + ' each</span></h4>' + list(g.c, strip);
        if (g.m.length) out += '<h4 class="mcat__sub">Wine, shots and beer</h4>' + list(g.m);
        return out;
      }
      if (c.id === 'wine') {
        var red = items.filter(function (i) { return i.d === 'Red.'; }), white = items.filter(function (i) { return i.d === 'White.'; });
        var rest = items.filter(function (i) { return i.d !== 'Red.' && i.d !== 'White.'; }), none = function () { return ''; }, o = '';
        if (red.length) o += '<h4 class="mcat__sub">Red</h4>' + list(red, none);
        if (white.length) o += '<h4 class="mcat__sub">White</h4>' + list(white, none);
        if (rest.length) o += '<h4 class="mcat__sub">Sparkling and house</h4>' + list(rest);
        return o;
      }
      return list(items);
    }
    function catHtml(c, items) {
      var isEmpty = !c.items.length, photo = '';
      if (!isEmpty) {
        var withImg = items.filter(function (i) { return i.img && PH[i.img]; })[0];
        if (withImg) {
          var ph = PH[withImg.img];
          photo = '<figure class="mcat__fig' + (ph[0] === 'thakali-set' ? ' mcat__fig--natural' : '') + '"><img src="photos/' + ph[0] + '-400.webp" width="400" height="' + Math.round(400 * ph[2] / ph[1]) + '" loading="lazy" decoding="async" alt="' + esc(ph[3]) + '"></figure>';
        }
      }
      return '<section class="mcat' + (c.bar ? ' mcat--bar' : '') + '" id="cat-' + c.id + '" aria-labelledby="h-' + c.id + '">' +
        '<h3 class="mcat__title" id="h-' + c.id + '">' + esc(c.t) + '</h3>' + (c.note ? '<p class="mcat__note">' + noteHtml(c.note) + '</p>' : '') + photo +
        (isEmpty ? '<div class="menu-ph">' + noteHtml(c.empty || '[Coming soon: client to supply]') + '</div>' : bodyHtml(c, items)) + '</section>';
    }

    function render() {
      var loc = KK.locations[state.loc], parts = arrange(MENU[state.loc]);
      var q = norm(state.q.trim()), nK = 0, nB = 0, bar = '', html = '';
      function chapter(cats, key, title) {
        var inner = '';
        cats.forEach(function (c) {
          var items = c.items.filter(function (it) { return match(c, it, q); });
          if (!c.items.length && (q || state.veg)) return;
          if (c.items.length && !items.length) return;
          if (key === 'bar') nB += items.length; else nK += items.length;
          inner += catHtml(c, items);
          bar += '<li><a class="catbar__link" href="#cat-' + c.id + '">' + esc(c.t) + '</a></li>';
        });
        if (!inner) return '';
        return '<section class="chapter' + (key === 'bar' ? ' chapter--bar' : '') + '" id="chapter-' + key + '" aria-labelledby="ch-' + key + '"><h2 class="chapter__title" id="ch-' + key + '"><span class="chapter__kicker">The</span> ' + title + '</h2>' + inner + '</section>';
      }
      var k = chapter(parts.kitchen, 'kitchen', 'Kitchen'), b = chapter(parts.bar, 'bar', 'Bar');
      html = k + (k && b ? '<div class="band" aria-hidden="true"></div>' : '') + b;
      panel.innerHTML = html; catbar.innerHTML = bar;
      panel.setAttribute('aria-labelledby', 'tab-' + state.loc);
      empty.hidden = nK + nB > 0;
      var what = nK + ' dish' + (nK === 1 ? '' : 'es') + (nB ? ' and ' + nB + ' drink' + (nB === 1 ? '' : 's') + ' and bar items' : '');
      count.textContent = what + (state.veg ? ', vegetarian only' : '') + (q ? ' matching "' + state.q.trim() + '"' : '') + ' on the ' + loc.short + ' card. Prices for ' + loc.short + '.';
      document.querySelectorAll('[data-menu-where]').forEach(function (el) { el.textContent = loc.short; });
      document.querySelectorAll('[data-menu-order]').forEach(function (el) {
        var m = el.getAttribute('data-menu-order'), conf = loc.deliveryConfirmed;
        el.href = m === 'delivery' ? loc.orderDeliveryUrl : loc.orderPickupUrl; el.setAttribute('data-track-loc', state.loc); el.setAttribute('data-mode', conf ? m : 'online');
        if (m === 'delivery') el.hidden = !conf;
        else el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>' + (conf ? 'Pickup, ' : 'Order online, ') + esc(loc.short);
      });
      document.querySelectorAll('[data-menu-pdf]').forEach(function (el) { el.href = KK.menuPdf[state.loc]; el.textContent = 'Download PDF (' + loc.short + ')'; });
      tabs.forEach(function (t) { var on = t.getAttribute('data-menu-tab') === state.loc; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
      current = null; locked = null; spy();
    }

    /* scroll spy: the strip follows the scroll position; a clicked link stays current until the visitor scrolls */
    var locked = null, current = null, ticking = false, strip = document.querySelector('.catbar');
    function mark(id) {
      if (id === current) return; current = id;
      catbar.querySelectorAll('a').forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) {
          a.setAttribute('aria-current', 'true');
          var left = a.offsetLeft - catbar.clientWidth / 2 + a.clientWidth / 2;
          if (catbar.scrollTo) catbar.scrollTo({ left: left, behavior: 'auto' }); else catbar.scrollLeft = left;
        } else a.removeAttribute('aria-current');
      });
    }
    function spy() {
      ticking = false;
      var line = strip.getBoundingClientRect().bottom + 24, id = null;
      panel.querySelectorAll('.mcat').forEach(function (s) { if (s.getBoundingClientRect().top <= line) id = s.id; });
      if (locked) { mark(locked); return; }
      mark(id);
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (!e.target.closest || !e.target.closest('.catbar')) { locked = null; onScroll(); } }, { passive: true }); });
    catbar.addEventListener('click', function (e) { var a = e.target.closest('a'); if (!a) return; locked = a.getAttribute('href').slice(1); current = null; mark(locked); });

    function setLoc(k, focus) {
      if (!MENU[k]) return; state.loc = k; store.set('kk-loc', k);
      try { var u = new URL(location.href); u.searchParams.set('loc', k); u.hash = ''; history.replaceState(null, '', u); } catch (e) { /* ignore */ }
      render(); if (focus) document.getElementById('tab-' + k).focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { setLoc(t.getAttribute('data-menu-tab')); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (e.key === 'Home') d = -i; if (e.key === 'End') d = tabs.length - 1 - i;
        if (!d) return; e.preventDefault();
        setLoc(tabs[(i + d + tabs.length) % tabs.length].getAttribute('data-menu-tab'), true);
      });
    });
    var timer;
    search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { state.q = search.value; render(); }, 120); });
    vegBtn.addEventListener('click', function () { state.veg = !state.veg; vegBtn.setAttribute('aria-pressed', state.veg ? 'true' : 'false'); render(); });

    render();
    if (location.hash && /^#(cat|chapter)-/.test(location.hash)) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) setTimeout(function () { target.scrollIntoView(); }, 200);
    }
    function setH() { document.documentElement.style.setProperty('--catbar-h', strip.offsetHeight + 'px'); }
    setH(); window.addEventListener('resize', setH);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
