/* EMBER HOUSE menu page. Both menus are pre-rendered in the HTML from menu-data.js (readable without JS);
   this script only shows/hides. F11 location tabs (roving tabindex, Arrow/Home/End), prices strip, search
   (accent-insensitive), Vegetarian toggle, live count naming the section, sticky category bar/rail with scroll-spy,
   #cat- deep links. F12 Food / Bar / Happy hour / Hookah switch with ?grp=. */
(function () {
  'use strict';
  function start() {
    var KK = window.KK; if (!KK) return;
    var L = KK.locations, KEYS = ['grapevine', 'dallas'];
    var tabs = [].slice.call(document.querySelectorAll('[data-tab]')), locs = {}, nav = document.querySelector('[data-catnav]');
    var tools = document.querySelector('[data-mtools]'), input = document.getElementById('msearch'), vegBtn = document.querySelector('[data-veg]'), count = document.querySelector('[data-mcount]');
    var grpBtns = [].slice.call(document.querySelectorAll('[data-grp]')).filter(function (b) { return b.tagName === 'BUTTON'; });
    KEYS.forEach(function (k) { locs[k] = document.querySelector('[data-mloc="' + k + '"]'); });
    tools.hidden = false; document.documentElement.classList.add('menu-js');
    /* F6: the "Prices for X" buttons follow deliveryConfirmed (config.js), like every other Order button */
    document.querySelectorAll('[data-pstrip]').forEach(function (p) {
      var l = L[p.getAttribute('data-pstrip')], box = p.querySelector('[data-menu-order]'); if (!l || !box) return;
      box.innerHTML = l.deliveryConfirmed
        ? '<a class="btn btn--primary" href="' + l.orderPickupUrl + '" data-href="orderPickup" data-mode="pickup">Pickup, ' + l.short + '</a><a class="btn btn--ghost" href="' + l.orderDeliveryUrl + '" data-href="orderDelivery" data-mode="delivery">Delivery, ' + l.short + '</a>'
        : '<a class="btn btn--primary" href="' + l.orderPickupUrl + '" data-href="orderPickup" data-mode="online">Order online, ' + l.short + '</a>';
    });
    var GN = { food: 'Food', bar: 'Bar', hh: 'Happy hour', hookah: 'Hookah' };
    var st = { loc: 'grapevine', grp: 'food', q: '', veg: false };
    function fold(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
    var qs = {}; try { var u = new URLSearchParams(location.search); qs.loc = u.get('loc'); qs.grp = u.get('grp'); } catch (e) { /* old */ }
    var k0 = (qs.loc && L[qs.loc]) ? qs.loc : (window.KKKitchen && window.KKKitchen()) || 'grapevine';
    st.loc = L[k0] ? k0 : 'grapevine';
    if (qs.grp && GN[qs.grp]) st.grp = qs.grp;

    function cats(k) { return [].slice.call(locs[k].querySelectorAll('.mcat')); }
    function hasGrp(k, g) { return cats(k).some(function (c) { return c.getAttribute('data-grp') === g; }); }
    /* ids: the visible location owns cat-<id>; the other one is cat-<loc>-<id> */
    function setIds() {
      KEYS.forEach(function (k) { cats(k).forEach(function (c) { var id = c.getAttribute('data-cat'); var nid = k === st.loc ? 'cat-' + id : 'cat-' + k + '-' + id; c.id = nid; var h = c.querySelector('.mcat__h'); h.id = nid + '-h'; c.setAttribute('aria-labelledby', nid + '-h'); }); });
    }
    function buildNav() {
      var html = '', i = 0;
      cats(st.loc).forEach(function (c) { if (c.hidden) return; i++; html += '<li><a href="#' + c.id + '"><span aria-hidden="true">' + c.querySelector('.mcat__no').textContent + '</span>' + c.querySelector('.mcat__h').textContent + '</a></li>'; });
      nav.querySelector('ol').innerHTML = html || '<li><span class="catnav__none">No matching section</span></li>';
      spy();
    }
    function render(announce) {
      tabs.forEach(function (t) { var on = t.getAttribute('data-tab') === st.loc; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1; });
      KEYS.forEach(function (k) { locs[k].hidden = k !== st.loc; });
      document.querySelectorAll('[data-pstrip]').forEach(function (p) { p.hidden = p.getAttribute('data-pstrip') !== st.loc; });
      var hk = hasGrp(st.loc, 'hookah');
      grpBtns.forEach(function (b) { var g = b.getAttribute('data-grp'); b.hidden = g === 'hookah' && !hk; b.setAttribute('aria-pressed', g === st.grp && !st.q ? 'true' : 'false'); });
      if (st.grp === 'hookah' && !hk) st.grp = 'food';
      setIds();
      var q = fold(st.q.trim()), shown = 0, per = {};
      cats(st.loc).forEach(function (c) {
        var g = c.getAttribute('data-grp'), inGrp = q ? true : g === st.grp, vis = 0, rows = [].slice.call(c.querySelectorAll('.row'));
        rows.forEach(function (r) {
          var ok = inGrp && (!q || r.getAttribute('data-n').indexOf(q) !== -1) && (!st.veg || r.hasAttribute('data-veg'));
          r.hidden = !ok; if (ok) vis++;
        });
        var empty = !rows.length && inGrp && !q && !st.veg;  // placeholder sections stay visible in their group
        c.hidden = !(vis || empty);
        if (vis) { per[g] = (per[g] || 0) + vis; shown += vis; }
      });
      locs[st.loc].querySelectorAll('.chapter').forEach(function (ch) { ch.hidden = !ch.querySelector('.mcat:not([hidden])'); });
      var where = L[st.loc].short, txt;
      if (q) {
        var parts = Object.keys(per).map(function (g) { return per[g] + ' in ' + GN[g]; });
        txt = shown ? shown + ' result' + (shown === 1 ? '' : 's') + ' for "' + st.q.trim() + '" at ' + where + ': ' + parts.join(', ') + (st.veg ? ' (vegetarian only)' : '') + '.' : 'No dishes match "' + st.q.trim() + '" on the ' + where + ' menu' + (st.veg ? ' (vegetarian only)' : '') + '. Try another word, or switch restaurant above.';
      } else {
        txt = shown ? shown + (st.veg ? ' vegetarian' : '') + ' item' + (shown === 1 ? '' : 's') + ' in ' + GN[st.grp] + ' at ' + where + '.' : (st.veg ? 'No vegetarian items in ' + GN[st.grp] + ' at ' + where + '.' : GN[st.grp] + ' at ' + where + ': details to come.');
      }
      count.textContent = txt;
      buildNav();
      try { var u = new URL(location.href); u.searchParams.set('loc', st.loc); if (st.grp !== 'food') u.searchParams.set('grp', st.grp); else u.searchParams.delete('grp'); history.replaceState(null, '', u.pathname + u.search + location.hash); } catch (e) { /* ignore */ }
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { st.loc = t.getAttribute('data-tab'); render(true); });
      t.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % tabs.length; else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = tabs.length - 1;
        if (j === null) return; e.preventDefault(); tabs[j].focus(); st.loc = tabs[j].getAttribute('data-tab'); render(true);
      });
    });
    grpBtns.forEach(function (b) { b.addEventListener('click', function () { st.grp = b.getAttribute('data-grp'); st.q = ''; input.value = ''; render(true); var top = document.querySelector('.mbody'); if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView(); }); });
    vegBtn.addEventListener('click', function () { st.veg = !st.veg; vegBtn.setAttribute('aria-pressed', st.veg ? 'true' : 'false'); render(true); });
    var tmr; input.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(function () { st.q = input.value; render(true); }, 160); });

    /* sticky heights + scroll-spy */
    var wide = window.matchMedia('(min-width: 64em)');
    function setVar() { var h = wide.matches ? 0 : nav.getBoundingClientRect().height; document.documentElement.style.setProperty('--catbar-h', Math.round(h) + 'px'); }
    setVar(); if (window.ResizeObserver) new ResizeObserver(setVar).observe(nav); window.addEventListener('resize', setVar);
    var ticking = false;
    function spy() {
      var links = [].slice.call(nav.querySelectorAll('a')), off = (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hdr-h'), 10) || 72) + (wide.matches ? 0 : nav.getBoundingClientRect().height) + 40, cur = null;
      links.forEach(function (a) { var t = document.getElementById(a.getAttribute('href').slice(1)); if (t && t.getBoundingClientRect().top - off <= 0) cur = a; });
      if (!cur) cur = links[0];
      links.forEach(function (a) { if (a === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      if (cur && nav.scrollWidth > nav.clientWidth) { var r = cur.getBoundingClientRect(), n = nav.getBoundingClientRect(); if (r.left < n.left || r.right > n.right) nav.scrollLeft += r.left - n.left - 16; }
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; spy(); }); } }, { passive: true });
    document.addEventListener('kk:kitchen', function (e) { if (e.detail && e.detail.loc && L[e.detail.loc] && e.detail.loc !== st.loc) { st.loc = e.detail.loc; render(true); } });

    /* deep link #cat-<id>: switch to a restaurant that has it and to its section */
    function goHash(scroll) {
      var h = location.hash.replace('#', ''); if (h.indexOf('cat-') !== 0) return;
      var id = h.replace(/^cat-(grapevine-|dallas-)?/, ''), forced = (h.match(/^cat-(grapevine|dallas)-/) || [])[1];
      var k = forced || st.loc, c = locs[k].querySelector('[data-cat="' + id + '"]');
      if (!c) { k = KEYS.filter(function (x) { return x !== st.loc; })[0]; c = locs[k].querySelector('[data-cat="' + id + '"]'); }
      if (!c) return;
      st.loc = k; st.grp = c.getAttribute('data-grp'); st.q = ''; input.value = ''; render(false);
      if (scroll) requestAnimationFrame(function () { c.scrollIntoView(); });
    }
    render(false);
    if (location.hash) goHash(true);
    window.addEventListener('hashchange', function () { goHash(true); });
  }
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start);
})();
