/* Menu page: location tabs (remembered; ?loc=dallas wins), category jump bar, search, Vegetarian filter.
   Renders from menu-data.js (window.KK_MENU) with the selected location's prices only. */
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

    function priceHtml(it) {
      if (it.p === null) return '<span class="item__ask">Ask for price</span>';
      if (Array.isArray(it.p)) {
        if (it.p.length === 1) return '<span class="item__price">' + money(it.p[0][1]) + '</span>';
        return '';
      }
      return '<span class="item__price">' + money(it.p) + '</span>';
    }
    function varsHtml(it) {
      if (!Array.isArray(it.p) || it.p.length < 2) return '';
      return '<ul class="item__vars" aria-label="Prices">' + it.p.map(function (v) { return '<li>' + esc(v[0]) + ' <b>' + money(v[1]) + '</b></li>'; }).join('') + '</ul>';
    }
    function itemHtml(it) {
      var ph = it.img && PH[it.img], img = '';
      if (ph) {
        img = '<div class="item__img' + (ph[4] ? ' item__img--light' : '') + '"><img src="photos/' + ph[0] + '-400.webp" srcset="photos/' + ph[0] + '-400.webp 400w, photos/' + ph[0] + '-' + ph[1] + '.webp ' + ph[1] + 'w" sizes="11rem" width="' + ph[1] + '" height="' + ph[2] + '" loading="lazy" decoding="async" alt="' + esc(ph[3]) + '"></div>';
      }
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
      panel.innerHTML = html; catbar.innerHTML = bar;
      var mb = document.querySelector('[data-menu-k]'); if (mb) mb.setAttribute('data-menu-k', state.loc);
      var mn = document.querySelector('[data-mnow]'); if (mn) mn.setAttribute('data-k', state.loc);
      panel.setAttribute('aria-labelledby', 'tab-' + state.loc);
      empty.hidden = shown > 0;
      count.textContent = shown + ' dishes and drinks' + (state.veg ? ', vegetarian only' : '') + (q ? ' matching "' + state.q.trim() + '"' : '') + ' in ' + loc.short + '.';
      document.querySelectorAll('[data-menu-where]').forEach(function (el) { el.textContent = loc.short; });
      document.querySelectorAll('[data-menu-order]').forEach(function (el) {
        var m = el.getAttribute('data-menu-order'), conf = loc.deliveryConfirmed;
        el.href = m === 'delivery' ? loc.orderDeliveryUrl : loc.orderPickupUrl; el.setAttribute('data-track-loc', state.loc); el.setAttribute('data-mode', conf ? m : 'online');
        if (m === 'delivery') el.hidden = !conf; else el.innerHTML = (window.KKOrderCtl ? '' : '') + (conf ? 'Pickup, ' : 'Order online, ') + esc(loc.short);
      });
      document.querySelectorAll('[data-menu-pdf]').forEach(function (el) { el.href = KK.menuPdf[state.loc]; el.textContent = 'Download PDF (' + loc.short + ')'; });
      tabs.forEach(function (t) { var on = t.getAttribute('data-menu-tab') === state.loc; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
      current = null; locked = null; spy();
    }
    function noteHtml(n) { return esc(n).replace(/\[([^\]]+)\]/g, '<span class="ph">[$1]</span>'); }

    /* scroll spy for the category bar: follows the scroll position; a clicked link stays current
       even when the page cannot scroll its section to the top (short sections at the end). */
    var locked = null, current = null, ticking = false;
    function mark(id) {
      if (id === current) return; current = id;
      catbar.querySelectorAll('a').forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) {
          a.setAttribute('aria-current', 'true');
          var left = a.offsetLeft - catbar.clientWidth / 2 + a.clientWidth / 2;
          catbar.scrollTo ? catbar.scrollTo({ left: left, behavior: 'auto' }) : (catbar.scrollLeft = left);
        } else a.removeAttribute('aria-current');
      });
    }
    function spy() {
      ticking = false;
      var cbr = document.querySelector('.catbar').getBoundingClientRect(), line = cbr.bottom + 24, id = null;
      var hdr = document.querySelector('.hdr').getBoundingClientRect().bottom;
      if (cbr.top <= hdr + 2) panel.querySelectorAll('.menu-cat').forEach(function (s) { if (s.getBoundingClientRect().top <= line) id = s.id; });
      if (locked) { mark(locked); return; }   // a clicked link stays current until the visitor scrolls by hand
      mark(id);
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    ['wheel', 'touchstart', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (!e.target.closest || !e.target.closest('.catbar')) { locked = null; onScroll(); } }, { passive: true }); });
    catbar.addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a) return;
      locked = a.getAttribute('href').slice(1); current = null; mark(locked);
    });

    function setLoc(k, focus) {
      if (!MENU[k]) return; state.loc = k; store.set('kk-loc', k);
      if (window.KKSetKitchen && window.KKKitchen && window.KKKitchen() !== k) window.KKSetKitchen(k);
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

    // the header switcher ('Grapevine · change') drives the tabs too
    document.addEventListener('kk:kitchen', function (e) { var k = e.detail && e.detail.loc; if (k && MENU[k] && k !== state.loc) setLoc(k); });
    render();
    // honour a #cat-... hash after rendering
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
