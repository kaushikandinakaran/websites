/* NIGHT SERVICE menu page.
   F11 location tabs (roving tabindex, Arrow/Home/End), prices strip with matching Order buttons, accent-insensitive search,
       Vegetarian toggle (aria-pressed), live count naming the section, sticky category bar/rail with scroll-spy, #cat- links.
   F12 section switch Food / Bar / Happy hour / Hookah (aria-pressed, ?grp=), Hookah only where the data has it.
   F13 printed rows (name, dotted leader, price, tabular numerals, "from $x" + options, Glass/Bottle), numbered heads, one thumb per category.
   F14 The Kitchen / The Bar chapters, Dallas happy-hour board from data, Grapevine placeholders.
   Renders from menu-data.js with the selected location's prices ONLY. */
(function () {
  'use strict';
  function start() {
    var KK = window.KK, MENU = window.KK_MENU, PH = window.KK_PHOTOS || {};
    var store = window.KKStore || { get: function () { return null; }, set: function () {} };
    var money = window.KKMoney || function (n) { return '$' + n; };
    if (!KK || !MENU) return;
    var panel = document.querySelector('[data-menu]'), catbar = document.querySelector('[data-catbar]');
    var tabs = Array.prototype.slice.call(document.querySelectorAll('[data-menu-tab]'));
    var grps = Array.prototype.slice.call(document.querySelectorAll('[data-grp]'));
    var search = document.getElementById('menu-search'), vegBtn = document.querySelector('[data-veg]');
    var count = document.getElementById('menu-count'), empty = document.querySelector('[data-menu-empty]');
    var GRPNAME = { food: 'The Kitchen (food)', bar: 'The Bar', hh: 'Happy hour', hookah: 'Hookah' };
    var state = { loc: 'grapevine', q: '', veg: false, grp: 'food' };

    var qs = {}; try { var u = new URLSearchParams(location.search); qs.loc = u.get('loc'); qs.grp = u.get('grp'); } catch (e) { /* old browser */ }
    if (qs.loc && MENU[qs.loc]) state.loc = qs.loc; else { var saved = store.get('kk-loc'); if (saved && MENU[saved]) state.loc = saved; }
    if (qs.grp && GRPNAME[qs.grp]) state.grp = qs.grp;
    // a #cat- deep link selects the group that holds the category
    var hashId = location.hash && location.hash.indexOf('#cat-') === 0 ? location.hash.slice(5) : '';
    if (hashId) { var hc = MENU[state.loc].filter(function (c) { return c.id === hashId; })[0]; if (hc) state.grp = grpOf(hc); }

    function grpOf(c) { return !c.bar ? 'food' : c.id === 'happy-hour' ? 'hh' : c.id === 'hookah' ? 'hookah' : 'bar'; }
    function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'"); }
    function noteHtml(n) { return esc(n).replace(/\[([^\]]+)\]/g, '<span class="ph">[$1]</span>'); }

    function priceHtml(it) {
      if (it.p === null) return '<span class="row__price row__price--ask">Ask for price</span>';
      if (Array.isArray(it.p)) {
        if (it.p.length === 1) return '<span class="row__price">' + money(it.p[0][1]) + '</span>';
        var gb = it.p.length === 2 && it.p[0][0] === 'Glass' && it.p[1][0] === 'Bottle';
        if (gb) return '<span class="row__price">' + money(it.p[0][1]) + ' / ' + money(it.p[1][1]) + '</span>';
        return '<span class="row__price"><small>from </small>' + money(Math.min.apply(null, it.p.map(function (v) { return v[1]; }))) + '</span>';
      }
      return '<span class="row__price">' + money(it.p) + '</span>';
    }
    function rowHtml(it) {
      var p = it.p, extra = '';
      if (Array.isArray(p) && p.length === 1) extra = ' <span class="row__size">(' + esc(p[0][0].toLowerCase()) + ')</span>';
      if (Array.isArray(p) && p.length === 2 && p[0][0] === 'Glass' && p[1][0] === 'Bottle') extra = ' <span class="row__size">(glass / bottle)</span>';
      var opts = Array.isArray(p) && p.length > 1 && !(p.length === 2 && p[0][0] === 'Glass') ? '<p class="row__opts">' + p.map(function (v) { return noteHtml(v[0]) + ' ' + money(v[1]); }).join(' · ') + '</p>' : '';
      return '<li class="row"><div class="row__top"><h4 class="row__name">' + esc(it.n) + extra + '</h4><span class="row__lead" aria-hidden="true"></span>' + priceHtml(it) + '</div>' +
        (it.v ? '<span class="veg">Vegetarian</span>' : '') + (it.d ? '<p class="row__desc">' + noteHtml(it.d) + '</p>' : '') + opts + '</li>';
    }
    function thumb(c) {
      for (var i = 0; i < c.items.length; i++) { var ph = c.items[i].img && PH[c.items[i].img]; if (ph) return '<img class="cat__thumb" src="photos/' + ph[0] + '-400.webp" width="' + ph[1] + '" height="' + ph[2] + '" loading="lazy" fetchpriority="low" decoding="async" alt="' + esc(ph[3]) + '">'; }
      return '';
    }
    function hhBoard(loc) {
      var hh = loc.happyHour; if (!hh) return '';
      var a = +hh.from.split(':')[0], b = +hh.to.split(':')[0], s = window.KKHH ? window.KKHH(loc) : null;
      function h12(h) { return h % 12 === 0 ? 12 : h % 12; }
      return '<div class="hhboard" data-loc="' + loc.key + '"><p class="hhboard__k">Happy hour, ' + esc(loc.short) + '</p>' +
        '<p class="hhboard__big" aria-hidden="true">' + h12(a) + '<span>to</span>' + h12(b) + '<small>' + (b >= 12 ? 'PM' : 'AM') + '</small></p>' +
        '<p class="vh">Happy hour ' + esc(hh.label) + '</p>' +
        (s ? '<p class="hhboard__now" data-hh-state="' + s.key + '">' + esc(s.text) + '</p>' : '') +
        '<p class="hhboard__days"><span class="ph">[Happy hour days: client to confirm]</span></p>' + tilesHtml(loc.key) + '</div>';
    }
    function tilesHtml(k) { return window.KKHHTiles ? window.KKHHTiles(k) : ''; }

    function render() {
      var cats = MENU[state.loc], loc = KK.locations[state.loc];
      var q = norm(state.q.trim()), shown = 0, html = '', bar = '', n = 0;
      var hasHookah = cats.some(function (c) { return c.id === 'hookah'; });
      if (state.grp === 'hookah' && !hasHookah) state.grp = 'bar';
      var chapter = q ? 'Search results' : state.grp === 'food' ? 'The Kitchen' : 'The Bar';
      html += '<header class="chapter"><p class="chapter__k">' + esc(loc.short) + ' menu' + (q ? ', all sections' : '') + '</p><h2 class="chapter__t">' + chapter + (q ? '' : state.grp === 'hh' ? ': happy hour' : state.grp === 'hookah' ? ': hookah' : '') + '</h2></header>';
      if (state.grp === 'hh' && !q) html += loc.happyHour ? hhBoard(loc) : '';
      cats.forEach(function (c) {
        if (!q && grpOf(c) !== state.grp) return; // a search covers every section of this location's menu
        var items = c.items.filter(function (it) {
          if (state.veg && !it.v) return false;
          if (!q) return true;
          return norm(it.n + ' ' + (it.d || '') + ' ' + c.t + ' ' + (Array.isArray(it.p) ? it.p.map(function (v) { return v[0]; }).join(' ') : '')).indexOf(q) !== -1;
        });
        var isEmpty = !c.items.length;
        if (isEmpty && (q || state.veg)) return;
        if (!isEmpty && !items.length) return;
        n++; shown += items.length;
        var num = (n < 10 ? '0' : '') + n;
        html += '<section class="cat' + (c.bar ? ' cat--bar' : '') + '" id="cat-' + c.id + '" aria-labelledby="h-' + c.id + '">' +
          '<div class="cat__head">' + thumb(c) + '<h3 class="cat__title" id="h-' + c.id + '"><span class="cat__num" aria-hidden="true">' + num + '</span>' + esc(c.t) + '</h3></div>' +
          (c.note ? '<p class="cat__note">' + noteHtml(c.note) + '</p>' : '') +
          (isEmpty ? '<div class="menu-ph">' + noteHtml(c.empty || '[Coming soon: client to supply]') + '</div>' : '<ul class="rows" role="list">' + items.map(rowHtml).join('') + '</ul>') + '</section>';
        bar += '<li><a class="catbar__link" href="#cat-' + c.id + '"><span class="catbar__num" aria-hidden="true">' + num + '</span>' + esc(c.t) + '</a></li>';
      });
      panel.innerHTML = html; catbar.innerHTML = bar;
      panel.setAttribute('aria-labelledby', 'tab-' + state.loc);
      empty.hidden = shown > 0 || (!q && !state.veg);
      count.textContent = shown + (shown === 1 ? ' item' : ' items') + ' in ' + (q ? 'all sections' : GRPNAME[state.grp]) + ', ' + loc.short + (state.veg ? ', vegetarian only' : '') + (q ? ', matching "' + state.q.trim() + '"' : '') + '.';
      document.querySelectorAll('[data-menu-where]').forEach(function (el) { el.textContent = loc.short; });
      document.querySelectorAll('[data-menu-order]').forEach(function (el) {
        var m = el.getAttribute('data-menu-order'), conf = loc.deliveryConfirmed;
        el.href = m === 'delivery' ? loc.orderDeliveryUrl : loc.orderPickupUrl; el.setAttribute('data-track-loc', state.loc); el.setAttribute('data-mode', conf ? m : 'online');
        if (m === 'delivery') { el.hidden = !conf; el.innerHTML = 'Delivery<span class="vh">, ' + esc(loc.short) + '</span>'; } else el.innerHTML = (conf ? 'Pickup, ' : 'Order online, ') + esc(loc.short);
      });
      document.querySelectorAll('[data-menu-provider]').forEach(function (el) { el.textContent = 'You order and pay on ' + loc.short + '’s ' + loc.orderProvider + ' page.'; });
      document.querySelectorAll('[data-menu-pdf]').forEach(function (el) { el.href = KK.menuPdf[state.loc]; el.textContent = 'Printed menu, PDF (' + loc.short + ')'; });
      tabs.forEach(function (t) { var on = t.getAttribute('data-menu-tab') === state.loc; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
      grps.forEach(function (g) { var k = g.getAttribute('data-grp'); g.setAttribute('aria-pressed', k === state.grp ? 'true' : 'false'); if (k === 'hookah') g.hidden = !hasHookah; });
      document.documentElement.setAttribute('data-menu-loc', state.loc);
      current = null; locked = null; spy();
    }

    /* scroll spy: a clicked link stays current until the visitor scrolls by hand */
    var locked = null, current = null, ticking = false;
    function mark(id) {
      if (id === current) return; current = id;
      catbar.querySelectorAll('a').forEach(function (a) {
        if (a.getAttribute('href') === '#' + id) {
          a.setAttribute('aria-current', 'true');
          if (catbar.scrollWidth > catbar.clientWidth + 2) { var left = a.offsetLeft - catbar.clientWidth / 2 + a.clientWidth / 2; catbar.scrollLeft = left; }
        } else a.removeAttribute('aria-current');
      });
    }
    function spy() {
      ticking = false;
      var line = (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h'), 10) || 64) + (window.innerWidth >= 1024 ? 40 : (catbar.offsetHeight + 40)), id = null;
      panel.querySelectorAll('.cat').forEach(function (s) { if (s.getBoundingClientRect().top <= line) id = s.id; });
      if (locked) { mark(locked); return; }
      mark(id);
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    ['wheel', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (!e.target.closest || !e.target.closest('.catbar')) { locked = null; } }, { passive: true }); });
    catbar.addEventListener('click', function (e) { var a = e.target.closest('a'); if (!a) return; locked = a.getAttribute('href').slice(1); current = null; mark(locked); });

    function setUrl() { try { var u = new URL(location.href); u.searchParams.set('loc', state.loc); if (state.grp !== 'food') u.searchParams.set('grp', state.grp); else u.searchParams.delete('grp'); u.hash = ''; history.replaceState(null, '', u); } catch (e) { /* ignore */ } }
    function setLoc(k, focus) {
      if (!MENU[k]) return; state.loc = k;
      setUrl(); render(); if (focus) document.getElementById('tab-' + k).focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { setLoc(t.getAttribute('data-menu-tab')); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (e.key === 'Home') d = -i; if (e.key === 'End') d = tabs.length - 1 - i;
        if (!d) return; e.preventDefault();
        var nx = tabs[(i + d + tabs.length) % tabs.length]; setLoc(nx.getAttribute('data-menu-tab'), true);
      });
    });
    grps.forEach(function (g) { g.addEventListener('click', function () { state.grp = g.getAttribute('data-grp'); setUrl(); render(); }); });
    var timer;
    search.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { state.q = search.value; render(); }, 120); });
    vegBtn.addEventListener('click', function () { state.veg = !state.veg; vegBtn.setAttribute('aria-pressed', state.veg ? 'true' : 'false'); render(); });
    // an explicit header kitchen change moves the tabs too (the tabs themselves do not overwrite the saved kitchen)
    document.addEventListener('kk:kitchen', function (e) { var k = e.detail && e.detail.loc; if (k && MENU[k] && k !== state.loc) setLoc(k); });
    document.documentElement.classList.add('menu-ready');
    render();
    if (hashId) { var target = document.getElementById('cat-' + hashId); if (target) setTimeout(function () { target.scrollIntoView(); }, 0); }
    var cb = document.querySelector('.catbar');
    function setH() { document.documentElement.style.setProperty('--catbar-h', cb.offsetHeight + 'px'); }
    setH(); window.addEventListener('resize', setH); if (window.ResizeObserver) new ResizeObserver(setH).observe(cb);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
