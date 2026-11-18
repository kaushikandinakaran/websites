/* Menu page (Late Night Bar): location tabs (remembered; ?loc=dallas wins), section buttons
   (Food / Bar / Happy hour / Hookah: Hookah only where the location's data has it), category jump bar,
   search (searches every section) and Vegetarian filter. Renders from menu-data.js (window.KK_MENU)
   with the selected location's prices only. ?grp=food|bar|hh|hookah or a #cat-... hash picks the section. */
(function () {
  'use strict';
  function start() {
    var KK = window.KK, MENU = window.KK_MENU, PH = window.KK_PHOTOS || {};
    var store = window.KKStore || { get: function () { return null; }, set: function () {} };
    var money = window.KKMoney || function (n) { return '$' + n; };
    if (!KK || !MENU) return;
    var panel = document.querySelector('[data-menu]'), catbar = document.querySelector('[data-catbar]');
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-menu-tab]'));
    var grpBtns = Array.prototype.slice.call(document.querySelectorAll('[data-grp]'));
    var search = document.getElementById('menu-search'), vegBtn = document.querySelector('[data-veg]');
    var count = document.getElementById('menu-count'), empty = document.querySelector('[data-menu-empty]');
    var GRP_NAMES = { food: 'Food', bar: 'Bar', hh: 'Happy hour', hookah: 'Hookah' };
    var state = { loc: 'grapevine', q: '', veg: false, grp: 'food' };

    function groupOf(c) { return c.id === 'happy-hour' ? 'hh' : c.id === 'hookah' ? 'hookah' : (c.bar || c.id === 'drinks') ? 'bar' : 'food'; }
    function hasGrp(loc, g) { return MENU[loc].some(function (c) { return groupOf(c) === g; }); }

    var params = null; try { params = new URLSearchParams(location.search); } catch (e) { /* old browser */ }
    var qs = params && params.get('loc'), gq = params && params.get('grp');
    if (qs && MENU[qs]) { state.loc = qs; store.set('kk-loc', qs); } else { var saved = store.get('kk-loc'); if (saved && MENU[saved]) state.loc = saved; }
    if (gq && GRP_NAMES[gq]) state.grp = gq;
    if (location.hash.indexOf('#cat-') === 0) {
      var hid = location.hash.slice(5);
      MENU[state.loc].forEach(function (c) { if (c.id === hid) state.grp = groupOf(c); });
    }
    if (!hasGrp(state.loc, state.grp)) state.grp = 'food';

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'"); }
    function noteHtml(n) { return esc(n).replace(/\[([^\]]+)\]/g, '<span class="ph">[$1]</span>'); }

    function priceHtml(it) {
      if (it.p === null) return '<span class="item__ask">Ask for price</span>';
      if (Array.isArray(it.p)) return it.p.length === 1 ? '<span class="item__price">' + money(it.p[0][1]) + '</span>' : '';
      return '<span class="item__price">' + money(it.p) + '</span>';
    }
    function varsHtml(it) {
      if (!Array.isArray(it.p) || it.p.length < 2) return '';
      return '<ul class="item__vars" aria-label="Prices">' + it.p.map(function (v) { return '<li>' + esc(v[0]) + ' <b>' + money(v[1]) + '</b></li>'; }).join('') + '</ul>';
    }
    function itemHtml(it) {
      var ph = it.img && PH[it.img], img = '';
      if (ph) img = '<div class="item__img"><img src="photos/' + ph[0] + '-400.webp" width="400" height="' + Math.round(ph[2] / 2) + '" loading="lazy" decoding="async" alt="' + esc(ph[3]) + '"></div>';
      var sizeNote = Array.isArray(it.p) && it.p.length === 1 ? ' <span class="muted small">(' + esc(it.p[0][0].toLowerCase()) + ')</span>' : '';
      return '<li><article class="item' + (ph ? ' item--photo' : '') + '">' + img +
        '<div class="item__body"><div class="item__top"><h3 class="item__name">' + esc(it.n) + sizeNote + '</h3>' + priceHtml(it) + '</div>' +
        (it.v ? '<span class="veg">Vegetarian</span>' : '') +
        (it.d ? '<p class="item__desc">' + noteHtml(it.d) + '</p>' : '') + varsHtml(it) + '</div></article></li>';
    }

    function render() {
      var cats = MENU[state.loc], loc = KK.locations[state.loc];
      var q = norm(state.q.trim()), shown = 0, html = '', bar = '';
      cats.forEach(function (c) {
        if (!q && groupOf(c) !== state.grp) return;
        var items = c.items.filter(function (it) {
          if (state.veg && !it.v) return false;
          if (!q) return true;
          return norm(it.n + ' ' + (it.d || '') + ' ' + c.t + ' ' + (Array.isArray(it.p) ? it.p.map(function (v) { return v[0]; }).join(' ') : '')).indexOf(q) !== -1;
        });
        var isEmpty = !c.items.length;
        if (isEmpty && (q || state.veg)) return;
        if (!isEmpty && !items.length) return;
        shown += items.length;
        html += '<section class="menu-cat' + (c.bar ? ' menu-cat--bar' : '') + '" id="cat-' + c.id + '" aria-labelledby="h-' + c.id + '">' +
          '<h2 class="menu-cat__title" id="h-' + c.id + '">' + esc(c.t) + '</h2>' +
          (c.note ? '<p class="menu-cat__note">' + noteHtml(c.note) + '</p>' : '') +
          (isEmpty ? '<div class="menu-ph">' + noteHtml(c.empty || '[Coming soon: client to supply]') + '</div>' : '<ul class="items" role="list">' + items.map(itemHtml).join('') + '</ul>') + '</section>';
        bar += '<li><a class="catbar__link" href="#cat-' + c.id + '">' + esc(c.t) + '</a></li>';
      });
      panel.innerHTML = '<div class="menu-cats">' + html + '</div>'; catbar.innerHTML = bar;
      panel.setAttribute('aria-labelledby', 'tab-' + state.loc);
      empty.hidden = shown > 0 || (!q && !state.veg && html !== '');
      var where = q ? 'in every section' : 'in ' + GRP_NAMES[state.grp];
      count.textContent = shown + (shown === 1 ? ' item' : ' items') + (state.veg ? ', vegetarian only,' : '') + (q ? ' matching "' + state.q.trim() + '"' : '') + ' ' + where + ' at ' + loc.short + '.';
      document.querySelectorAll('[data-menu-where]').forEach(function (el) { el.textContent = loc.short; });
      document.querySelectorAll('[data-menu-order]').forEach(function (el) {
        var m = el.getAttribute('data-menu-order'), conf = loc.deliveryConfirmed;
        el.href = m === 'delivery' ? loc.orderDeliveryUrl : loc.orderPickupUrl; el.setAttribute('data-track-loc', state.loc); el.setAttribute('data-mode', conf ? m : 'online');
        if (m === 'delivery') el.hidden = !conf; else el.textContent = (conf ? 'Pickup, ' : 'Order online, ') + loc.short;
      });
      document.querySelectorAll('[data-menu-pdf]').forEach(function (el) { el.href = KK.menuPdf[state.loc]; el.textContent = 'Download PDF (' + loc.short + ')'; });
      tabs.forEach(function (t) { var on = t.getAttribute('data-menu-tab') === state.loc; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
      grpBtns.forEach(function (b) { var g = b.getAttribute('data-grp'); b.hidden = !hasGrp(state.loc, g); b.setAttribute('aria-pressed', !q && g === state.grp ? 'true' : 'false'); });
      current = null; locked = null; spy();
    }

    /* scroll spy for the category bar */
    var locked = null, current = null, ticking = false;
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
      var cbr = document.querySelector('.catbar').getBoundingClientRect(), line = cbr.bottom + 24, id = null;
      var hdr = document.querySelector('.site-header').getBoundingClientRect().bottom;
      if (cbr.top <= hdr + 2) panel.querySelectorAll('.menu-cat').forEach(function (s) { if (s.getBoundingClientRect().top <= line) id = s.id; });
      if (locked) { mark(locked); return; }
      mark(id);
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (!e.target.closest || !e.target.closest('.catbar')) { locked = null; onScroll(); } }, { passive: true }); });
    catbar.addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a) return;
      locked = a.getAttribute('href').slice(1); current = null; mark(locked);
    });

    function syncUrl() {
      try { var u = new URL(location.href); u.searchParams.set('loc', state.loc); u.searchParams.set('grp', state.grp); u.hash = ''; history.replaceState(null, '', u); } catch (e) { /* ignore */ }
    }
    function setLoc(k, focus) {
      if (!MENU[k]) return; state.loc = k; store.set('kk-loc', k);
      if (!hasGrp(k, state.grp)) state.grp = 'food';
      syncUrl(); render(); if (focus) document.getElementById('tab-' + k).focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { setLoc(t.getAttribute('data-menu-tab')); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (e.key === 'Home') d = -i; if (e.key === 'End') d = tabs.length - 1 - i;
        if (!d) return; e.preventDefault();
        var n = tabs[(i + d + tabs.length) % tabs.length]; setLoc(n.getAttribute('data-menu-tab'), true);
      });
    });
    grpBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        state.grp = b.getAttribute('data-grp');
        if (state.q) { state.q = ''; search.value = ''; }
        syncUrl(); render();
      });
    });
    var timer;
    search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { state.q = search.value; render(); }, 120); });
    vegBtn.addEventListener('click', function () { state.veg = !state.veg; vegBtn.setAttribute('aria-pressed', state.veg ? 'true' : 'false'); render(); });

    render();
    if (location.hash && location.hash.indexOf('#cat-') === 0) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) setTimeout(function () { target.scrollIntoView(); }, 0);
    }
    var cb = document.querySelector('.catbar');
    function setH() { document.documentElement.style.setProperty('--catbar-h', cb.offsetHeight + 'px'); }
    setH(); window.addEventListener('resize', setH);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
