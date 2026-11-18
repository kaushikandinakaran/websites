/* Menu page (THE EDITORIAL): location tabs (remembered; ?loc= wins), sticky category tabs with scroll spy, search,
   Vegetarian filter. Renders a typographic list from menu-data.js (window.KK_MENU) with the selected location's prices only.
   Without JavaScript the page shows the same list for Grapevine, pre-rendered in the HTML. */
(function () {
  'use strict';
  function start() {
    var KK = window.KK, MENU = window.KK_MENU, PH = window.KK_PHOTOS || {};
    var store = window.KKStore || { get: function () { return null; }, set: function () {} };
    var money = window.KKMoney || function (n) { return '$' + n; };
    if (!KK || !MENU) return;
    var panel = document.querySelector('[data-menu]'), catbar = document.querySelector('[data-catbar]');
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-menu-tab]'));
    var search = document.getElementById('menu-search'), vegBtn = document.querySelector('[data-veg]');
    var count = document.getElementById('menu-count'), empty = document.querySelector('[data-menu-empty]');
    var state = { loc: 'grapevine', q: '', veg: false };

    var qs = null; try { qs = new URLSearchParams(location.search).get('loc'); } catch (e) { /* old browser */ }
    if (qs && MENU[qs]) { state.loc = qs; store.set('kk-loc', qs); } else { var saved = store.get('kk-loc'); if (saved && MENU[saved]) state.loc = saved; }

    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'"); }
    function noteHtml(n) { return esc(n).replace(/\[([^\]]+)\]/g, '<span class="ph">[$1]</span>'); }
    var DOTS = '<span class="lead__dots" aria-hidden="true"></span>';

    function itemHtml(it) {
      var top, vars = '';
      if (it.p === null) top = DOTS + '<span class="lead__price lead__price--ask">Ask for price</span>';
      else if (Array.isArray(it.p) && it.p.length > 1) {
        top = '';
        vars = '<ul class="drow__vars" aria-label="Prices">' + it.p.map(function (v) { return '<li><span>' + noteHtml(v[0]) + '</span>' + DOTS + '<b>' + money(v[1]) + '</b></li>'; }).join('') + '</ul>';
      } else top = DOTS + '<span class="lead__price">' + money(Array.isArray(it.p) ? it.p[0][1] : it.p) + '</span>';
      var size = Array.isArray(it.p) && it.p.length === 1 ? ' <span class="drow__size">(' + esc(it.p[0][0].toLowerCase()) + ')</span>' : '';
      return '<li class="drow"><div class="lead"><h3 class="lead__name">' + esc(it.n) + size + '</h3>' + top + '</div>' +
        (it.v ? '<span class="veg">Vegetarian</span>' : '') + (it.d ? '<p class="drow__desc">' + noteHtml(it.d) + '</p>' : '') + vars + '</li>';
    }
    function catPhoto(c) {
      for (var i = 0; i < c.items.length; i++) {
        var ph = c.items[i].img && PH[c.items[i].img];
        if (ph) return '<figure class="mcat__fig plate--tone"><img src="photos/' + ph[0] + '-tone-400.webp" width="' + ph[1] + '" height="' + ph[2] + '" loading="lazy" decoding="async" alt="' + esc(ph[3]) + '"></figure>';
      }
      return '';
    }

    function render() {
      var cats = MENU[state.loc], loc = KK.locations[state.loc];
      var q = norm(state.q.trim()), shown = 0, html = '', bar = '', n = 0;
      cats.forEach(function (c) {
        var items = c.items.filter(function (it) {
          if (state.veg && !it.v) return false;
          if (!q) return true;
          return norm(it.n + ' ' + (it.d || '') + ' ' + c.t + ' ' + (Array.isArray(it.p) ? it.p.map(function (v) { return v[0]; }).join(' ') : '')).indexOf(q) !== -1;
        });
        var isEmpty = !c.items.length;
        if (isEmpty && (q || state.veg)) return;
        if (!isEmpty && !items.length) return;
        shown += items.length; n++;
        var num = (n < 10 ? '0' : '') + n;
        html += '<section class="mcat' + (c.bar ? ' mcat--bar' : '') + '" id="cat-' + c.id + '" aria-labelledby="h-' + c.id + '">' +
          '<div class="mcat__head"><span class="mcat__num" aria-hidden="true">' + num + '</span><h2 class="mcat__title" id="h-' + c.id + '">' + esc(c.t) + '</h2>' +
          (c.note ? '<p class="mcat__note">' + noteHtml(c.note) + '</p>' : '') + (q || state.veg ? '' : catPhoto(c)) + '</div>' +
          (isEmpty ? '<div class="menu-ph">' + noteHtml(c.empty || '[Coming soon: client to supply]') + '</div>' : '<ul class="mcat__list" role="list">' + items.map(itemHtml).join('') + '</ul>') + '</section>';
        bar += '<li><a class="catbar__link" href="#cat-' + c.id + '">' + esc(c.t) + '</a></li>';
      });
      panel.innerHTML = html; catbar.innerHTML = bar;
      panel.setAttribute('aria-labelledby', 'tab-' + state.loc);
      empty.hidden = shown > 0;
      count.textContent = shown + ' dishes and drinks' + (state.veg ? ', vegetarian only' : '') + (q ? ' matching "' + state.q.trim() + '"' : '') + ', with ' + loc.short + ' prices.';
      document.querySelectorAll('[data-menu-where]').forEach(function (el) { el.textContent = loc.short; });
      document.querySelectorAll('[data-menu-order]').forEach(function (el) {
        var m = el.getAttribute('data-menu-order'), conf = loc.deliveryConfirmed;
        el.href = m === 'delivery' ? loc.orderDeliveryUrl : loc.orderPickupUrl; el.setAttribute('data-track-loc', state.loc); el.setAttribute('data-mode', conf ? m : 'online');
        if (m === 'delivery') el.hidden = !conf;
        else el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>' + (conf ? 'Pickup, ' : 'Order online, ') + esc(loc.short);
      });
      document.querySelectorAll('[data-menu-pdf]').forEach(function (el) { el.href = KK.menuPdf[state.loc]; el.textContent = 'Download PDF (' + loc.short + ')'; });
      tabs.forEach(function (t) { var on = t.getAttribute('data-menu-tab') === state.loc; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
      current = null; locked = null; spy();
    }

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
      var hdr = document.querySelector('.mast').getBoundingClientRect().bottom;
      if (cbr.top <= hdr + 2) panel.querySelectorAll('.mcat').forEach(function (s) { if (s.getBoundingClientRect().top <= line) id = s.id; });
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
        var n = tabs[(i + d + tabs.length) % tabs.length]; setLoc(n.getAttribute('data-menu-tab'), true);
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
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
