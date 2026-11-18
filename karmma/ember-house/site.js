/* EMBER HOUSE (Design 9): shared behaviour. Every business detail comes from config.js (window.KK);
   prices from menu-data.js (KK_MENU); names/coords from design-data.js (KK_DESIGN).
   Feature map (DESIGNS-BRIEF-3 section 2):
   F1 choosers (details.chooser: one open, Esc + focus return, outside click; plain links without JS) + orderCtl()
   F2 mobile bar (.mbar)   F4 remembered kitchen + header switcher   F7 Tonight twin status + clock + happy hour
   F8 hours ledger/grouped list/table   F10 Find my nearest   F16 signatures + add-ons   F17 category counts
   F18 ticker pause   F21 gift/rewards slots   F22 copy address   F23 header var + Index overlay dialog   F24 track() */
(function () {
  'use strict';
  var KK = window.KK; if (!KK) return;
  var LOCS = KK.locations, KEYS = ['grapevine', 'dallas'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var ORDER = [1, 2, 3, 4, 5, 6, 0];

  /* ---------- storage (never throws) ---------- */
  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { if (v) window.localStorage.setItem(k, v); else window.localStorage.removeItem(k); } catch (e) { /* storage blocked */ } }
  };
  window.KKStore = store;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- time (Central Time, from config) ---------- */
  function toMin(t) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
  function fmt(t) { var m = toMin(t) % 1440, h = Math.floor(m / 60), mm = m % 60; return (h % 12 === 0 ? 12 : h % 12) + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (h >= 12 ? 'PM' : 'AM'); }
  function nowCentral() {
    try {
      var o = {}; new Intl.DateTimeFormat('en-US', { timeZone: KK.timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
      return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday), min: ((+o.hour) % 24) * 60 + (+o.minute) };
    } catch (e) { var d = new Date(); return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
  }
  window.KKNow = nowCentral;
  function rangeText(r) { return r ? fmt(r[0]) + ' to ' + fmt(r[1]) : 'Closed'; }
  function status(loc) {
    var n = nowCentral(), h = loc.hours, prev = h[(n.day + 6) % 7], today = h[n.day];
    function mk(left, close) { return left <= 60 ? { state: 'soon', text: 'Closing soon', note: 'closes at ' + fmt(close) } : { state: 'open', text: 'Open now', note: 'until ' + fmt(close) }; }
    if (prev && toMin(prev[1]) > 1440 && n.min < toMin(prev[1]) - 1440) return mk(toMin(prev[1]) - 1440 - n.min, prev[1]);
    if (today && n.min >= toMin(today[0]) && n.min < toMin(today[1])) return mk(toMin(today[1]) - n.min, today[1]);
    if (today && n.min < toMin(today[0])) return { state: 'closed', text: 'Closed now', note: 'opens today at ' + fmt(today[0]) };
    for (var i = 1; i <= 7; i++) { var d = (n.day + i) % 7; if (h[d]) return { state: 'closed', text: 'Closed now', note: 'opens ' + (i === 1 ? 'tomorrow' : DAYS[d]) + ' at ' + fmt(h[d][0]) }; }
    return { state: 'closed', text: 'Closed', note: '' };
  }
  window.KKStatus = status;
  window.KKFmtHours = rangeText;
  /* F7 happy hour from config times only; the days placeholder always sits beside it */
  var HH_DAYS = '<span class="ph">[Happy hour days: client to confirm]</span>';
  function hhState(loc) {
    var hh = loc.happyHour;
    if (!hh) return { state: 'none', html: '<span class="ph">[' + esc(loc.short) + ' happy hour times and menu: client to supply]</span>' };
    var n = nowCentral(), a = toMin(hh.from), b = toMin(hh.to);
    if (n.min < a) return { state: 'later', html: 'Starts at ' + fmt(hh.from) + ' ' + HH_DAYS };
    if (n.min < b) return { state: 'now', html: 'Now, until ' + fmt(hh.to) + ' ' + HH_DAYS };
    return { state: 'window', html: fmt(hh.from) + ' to ' + fmt(hh.to) + ' ' + HH_DAYS };
  }
  window.KKHappy = hhState;
  function clockText() {
    try { var d = new Date(), z = KK.timeZone; return new Intl.DateTimeFormat('en-US', { timeZone: z, weekday: 'long' }).format(d) + ', ' + new Intl.DateTimeFormat('en-US', { timeZone: z, hour: 'numeric', minute: '2-digit' }).format(d) + ' in Texas (Central Time)'; }
    catch (e) { var n = nowCentral(); return DAYS[n.day] + ' in Texas (Central Time)'; }
  }

  /* ---------- fields ---------- */
  function field(l, f) {
    switch (f) {
      case 'cityline': return l.city + ', ' + l.region + ' ' + l.zip;
      case 'address': return l.street + ', ' + l.city + ', ' + l.region + ' ' + l.zip;
      case 'provider': return l.orderProvider;
      case 'happyHour': return l.happyHour ? l.happyHour.label : '';
      default: return l[f] != null ? String(l[f]) : '';
    }
  }
  function href(l, f) {
    if (f === 'tel') return 'tel:' + l.tel;
    if (f === 'orderPickup') return l.orderPickupUrl;
    if (f === 'orderDelivery') return l.orderDeliveryUrl;
    if (f === 'orderPage') return 'order.html?loc=' + l.key;
    if (f === 'pdf') return KK.menuPdf[l.key];
    if (f === 'menu') return 'menu.html?loc=' + l.key;
    return l[f] || '#';
  }
  function within(root, sel) { var a = $$(sel, root); if (root.matches && root.matches(sel)) a.unshift(root); return a; }
  function locOf(el) { var s = el.closest('[data-loc]'); return s ? LOCS[s.getAttribute('data-loc')] : null; }

  /* F1 one orderCtl() for every Order button on every page; deliveryConfirmed decides (F6 one-line switch).
     variants: chooser | card | lg | sig | footer. Visually-hidden suffix names the location on repeated buttons. */
  function orderCtl(l, v) {
    var conf = !!l.deliveryConfirmed, who = '<span class="vh"> from ' + esc(l.short) + '</span>';
    if (v === 'footer') return conf ? '<a href="' + l.orderPickupUrl + '" data-href="orderPickup">Pickup' + who + '</a><a href="' + l.orderDeliveryUrl + '" data-href="orderDelivery">Delivery' + who + '</a>' : '<a href="' + l.orderPickupUrl + '" data-href="orderPickup">Order online' + who + '</a>';
    var sz = v === 'lg' ? ' btn--lg' : '';
    if (!conf) return '<a class="btn btn--primary btn--wide' + sz + '" href="' + l.orderPickupUrl + '" data-href="orderPickup">Order online' + who + '</a>';
    return '<a class="btn btn--primary' + sz + '" href="' + l.orderPickupUrl + '" data-href="orderPickup">' + (v === 'lg' ? 'Order pickup' : 'Pickup') + who + '</a>' +
           '<a class="btn btn--ghost' + sz + '" href="' + l.orderDeliveryUrl + '" data-href="orderDelivery">' + (v === 'lg' ? 'Order delivery' : 'Delivery') + who + '</a>';
  }
  window.KKOrderCtl = orderCtl;
  function providerLine(l) { return 'You order and pay on ' + esc(l.short) + '&rsquo;s ' + esc(l.orderProvider) + ' page. <a class="tlink" href="order.html?loc=' + l.key + '">How ordering works</a>'; }

  function groupHours(h) {
    var sh = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], out = [], cur = null;
    ORDER.forEach(function (d) {
      var t = rangeText(h[d]).replace(/:00/g, '').replace(' to ', '–');
      if (cur && cur.t === t) cur.end = sh[d]; else { cur = { s: sh[d], end: null, t: t }; out.push(cur); }
    });
    return out.map(function (g) { return [g.end ? g.s + '–' + g.end : g.s, g.t]; });
  }
  function fill(root) {
    root = root || document;
    var n = nowCentral();
    within(root, '[data-order-ctl]').forEach(function (el) { var l = locOf(el); if (l) el.innerHTML = orderCtl(l, el.getAttribute('data-order-ctl')); });
    within(root, '[data-provider-line]').forEach(function (el) { var l = locOf(el); if (l) el.innerHTML = providerLine(l); });
    within(root, '[data-if-delivery]').forEach(function (el) { var l = locOf(el); if (l) el.hidden = !l.deliveryConfirmed; });
    within(root, '[data-modes-text]').forEach(function (el) { var l = locOf(el); if (l) el.textContent = l.deliveryConfirmed ? '(pickup or delivery)' : '(order online)'; });
    within(root, '[data-if-nodelivery]').forEach(function (el) { var l = locOf(el); if (l) el.hidden = !!l.deliveryConfirmed; });
    within(root, '[data-f]').forEach(function (el) { var l = locOf(el); if (l) el.textContent = field(l, el.getAttribute('data-f')); });
    within(root, '[data-href]').forEach(function (el) { var l = locOf(el); if (l) el.setAttribute('href', href(l, el.getAttribute('data-href'))); });
    within(root, '[data-status]').forEach(function (el) {
      var l = locOf(el); if (!l) return; var s = status(l);
      el.setAttribute('data-state', s.state);
      el.innerHTML = '<strong>' + s.text + '</strong>' + (s.note ? ' <span class="status__note">' + s.note + '</span>' : '');
    });
    within(root, '[data-today]').forEach(function (el) { var l = locOf(el); if (l) el.textContent = 'Today (' + DAYS[n.day] + '): ' + rangeText(l.hours[n.day]); });
    within(root, '[data-today-short]').forEach(function (el) { var l = locOf(el); if (l) el.textContent = rangeText(l.hours[n.day]); });
    within(root, '[data-hh]').forEach(function (el) { var l = locOf(el); if (!l) return; var h = hhState(l); el.setAttribute('data-state', h.state); el.innerHTML = h.html; });
    within(root, '[data-clock]').forEach(function (el) { el.textContent = clockText(); });
    within(root, '[data-hours-table]').forEach(function (el) {
      var l = locOf(el); if (!l) return;
      el.innerHTML = '<table class="hours"><caption>Opening hours, ' + esc(l.short) + ' (Central Time)</caption><tbody>' + ORDER.map(function (d) {
        return '<tr' + (d === n.day ? ' class="is-today"' : '') + '><th scope="row">' + DAYS[d] + (d === n.day ? ' <span class="today-tag">(today)</span>' : '') + '</th><td>' + rangeText(l.hours[d]) + '</td></tr>';
      }).join('') + '</tbody></table>';
    });
    within(root, '[data-hours-list]').forEach(function (el) { var l = locOf(el); if (l) el.innerHTML = groupHours(l.hours).map(function (g) { return '<li><span>' + g[0] + '</span> ' + g[1] + '</li>'; }).join(''); });
    within(root, '[data-gift]').forEach(function (el) {
      var kind = el.getAttribute('data-gift'), url = kind === 'card' ? KK.giftCardUrl : KK.loyaltyUrl; if (!url) return;
      el.innerHTML = ''; var a = document.createElement('a'); a.className = 'btn btn--ghost'; a.href = url; a.setAttribute('data-track', kind === 'card' ? 'giftcard_click' : 'rewards_click');
      a.textContent = kind === 'card' ? 'Buy a gift card' : 'Join rewards'; el.appendChild(a);
    });
    within(root, '[data-email]').forEach(function (el) { if (KK.email) { el.innerHTML = ''; var a = document.createElement('a'); a.href = 'mailto:' + KK.email; a.textContent = KK.email; el.appendChild(a); } });
    within(root, '[data-g="instagram"]').forEach(function (el) { el.setAttribute('href', KK.instagram); });
  }
  window.KKFill = fill;
  /* M1: the 30 s refresh never rebuilds nodes (order controls, links), so keyboard focus is never lost.
     It only patches the text of status lines, happy-hour lines, the clock and today's hours. */
  function setText(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  var lastDay = nowCentral().day;
  function refresh() {
    var n = nowCentral();
    $$('[data-status]').forEach(function (el) {
      var l = locOf(el); if (!l) return; var s = status(l);
      el.setAttribute('data-state', s.state);
      var st = el.querySelector('strong'), no = el.querySelector('.status__note');
      if (!st) { el.textContent = ''; st = document.createElement('strong'); el.appendChild(st); }
      setText(st, s.text);
      if (s.note) { if (!no) { el.appendChild(document.createTextNode(' ')); no = document.createElement('span'); no.className = 'status__note'; el.appendChild(no); } setText(no, s.note); }
      else if (no) setText(no, '');
    });
    $$('[data-hh]').forEach(function (el) {
      var l = locOf(el); if (!l || !l.happyHour) return; var h = hhState(l);
      if (el.getAttribute('data-state') === h.state) return;
      el.setAttribute('data-state', h.state);
      var first = el.firstChild; if (first && first.nodeType === 3) first.nodeValue = h.html.replace(/ <span[\s\S]*$/, '') + ' ';
    });
    $$('[data-clock]').forEach(function (el) { setText(el, clockText()); });
    $$('[data-today]').forEach(function (el) { var l = locOf(el); if (l) setText(el, 'Today (' + DAYS[n.day] + '): ' + rangeText(l.hours[n.day])); });
    $$('[data-today-short]').forEach(function (el) { var l = locOf(el); if (l) setText(el, rangeText(l.hours[n.day])); });
    if (n.day !== lastDay) {
      lastDay = n.day;
      $$('[data-hours-table]').forEach(function (el) { if (!el.contains(document.activeElement)) fill(el); });
    }
  }

  /* ---------- F1 choosers ---------- */
  function initChoosers() {
    var all = $$('details.chooser');
    all.forEach(function (d) {
      d.addEventListener('toggle', function () { if (d.open) all.forEach(function (o) { if (o !== d) o.open = false; }); });
      d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.open) { e.stopPropagation(); d.open = false; d.querySelector('summary').focus(); } });
    });
    document.addEventListener('click', function (e) { all.forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; }); });
    document.addEventListener('focusin', function (e) { all.forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; }); });
  }

  /* ---------- F4 remembered kitchen ---------- */
  var kitchen = '';
  function readKitchen() {
    var q = null; try { q = new URLSearchParams(location.search).get('loc'); } catch (e) { /* old browser */ }
    if (q && LOCS[q]) return q;            // ?loc= wins for this view
    var s = store.get('kk-loc'); return s && LOCS[s] ? s : '';
  }
  function applyKitchen(k, announce) {
    kitchen = LOCS[k] ? k : '';
    var root = document.documentElement;
    if (kitchen) root.setAttribute('data-kitchen', kitchen); else root.removeAttribute('data-kitchen');
    $$('[data-kswitch-label]').forEach(function (el) { el.textContent = kitchen ? LOCS[kitchen].short : 'Choose kitchen'; });
    $$('[data-kswitch-change]').forEach(function (el) { el.hidden = !kitchen; });
    $$('[data-set-kitchen]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-set-kitchen') === kitchen ? 'true' : 'false'); });
    /* chosen kitchen listed first, with a TEXT tag (never colour alone) */
    $$('[data-korder]').forEach(function (box) {
      var items = $$(':scope > [data-loc]', box);
      items.sort(function (a, b) { return (b.getAttribute('data-loc') === kitchen) - (a.getAttribute('data-loc') === kitchen) || KEYS.indexOf(a.getAttribute('data-loc')) - KEYS.indexOf(b.getAttribute('data-loc')); });
      items.forEach(function (el) { box.appendChild(el); });
    });
    $$('[data-ktag]').forEach(function (el) { var l = locOf(el); el.hidden = !(l && l.key === kitchen); el.textContent = 'Your kitchen'; });
    $$('[data-kitchen-link]').forEach(function (el) { var b = el.getAttribute('data-kitchen-link'); el.setAttribute('href', kitchen ? b + (b.indexOf('?') === -1 ? '?' : '&') + 'loc=' + kitchen : b); });
    var live = document.querySelector('[data-kitchen-live]');
    if (announce && live) live.textContent = kitchen ? LOCS[kitchen].short + ' is now your kitchen. Prices and buttons show ' + LOCS[kitchen].short + ' first.' : 'Showing both kitchens.';
    sigShow(kitchen || sigLoc, !kitchen && !sigLoc);
    try { document.dispatchEvent(new CustomEvent('kk:kitchen', { detail: { loc: kitchen } })); } catch (e) { /* old browser */ }
  }
  window.KKKitchen = function () { return kitchen; };
  function initKitchen() {
    applyKitchen(readKitchen(), false);
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-set-kitchen]'); if (!b) return;
      var k = b.getAttribute('data-set-kitchen');
      store.set('kk-loc', k);   // explicit choice only
      try { var u = new URL(location.href); if (u.searchParams.has('loc') && document.body.getAttribute('data-page') !== 'order') { if (k) u.searchParams.set('loc', k); else u.searchParams.delete('loc'); history.replaceState(null, '', u); } } catch (err) { /* ignore */ }
      applyKitchen(k, true);
      var d = b.closest('details'); if (d) { d.open = false; var s = d.querySelector('summary'); if (s) s.focus(); }
    });
  }

  /* ---------- F16 signatures + add-ons (per-location price toggle) ---------- */
  function money(n) { return Number.isInteger(n) ? '$' + n : '$' + n.toFixed(2); }
  window.KKMoney = money;
  function findDish(k, name) {
    var cats = (window.KK_MENU || {})[k] || [];
    for (var i = 0; i < cats.length; i++) for (var j = 0; j < cats[i].items.length; j++) { var it = cats[i].items[j]; if (it.n === name || it.n.indexOf(name + ' /') === 0) return { cat: cats[i], it: it }; }
    return null;
  }
  window.KKFindDish = findDish;
  var sigLoc = '';
  function sigShow(k, neutral) {
    var rows = $$('[data-sig]'), adds = $$('[data-add]'); if (!rows.length && !adds.length) return;
    $$('[data-sig-loc]').forEach(function (b) { b.setAttribute('aria-pressed', !neutral && b.getAttribute('data-sig-loc') === k ? 'true' : 'false'); });
    rows.concat(adds).forEach(function (row) {
      var q = function (s) { return row.querySelector(s); }, price = q('[data-p]'), opts = q('[data-opts]'), tags = q('[data-tags]'), desc = q('[data-desc]');
      if (neutral || !LOCS[k]) { price.textContent = row.hasAttribute('data-add') ? 'Choose a kitchen' : 'Choose a kitchen to see its price'; price.className = 'price price--ask'; if (opts) opts.textContent = ''; if (tags) tags.innerHTML = ''; if (desc) desc.textContent = ''; return; }
      var f = findDish(k, row.getAttribute('data-sig') || row.getAttribute('data-add'));
      price.className = 'price';
      if (!f) { price.textContent = 'Not on this menu'; price.className = 'price price--ask'; if (opts) opts.textContent = ''; if (tags) tags.innerHTML = ''; if (desc) desc.textContent = ''; return; }
      var it = f.it;
      if (desc) desc.textContent = it.d || '';
      if (tags) tags.innerHTML = it.v ? '<span class="veg">Vegetarian</span>' : '';
      if (Array.isArray(it.p)) {
        price.innerHTML = '<small>from</small> ' + money(Math.min.apply(null, it.p.map(function (v) { return v[1]; })));
        if (opts) opts.textContent = it.p.map(function (v) { return v[0] + ' ' + money(v[1]); }).join(' · ');
      } else { price.textContent = it.p == null ? 'Ask for price' : money(it.p); if (opts) opts.textContent = ''; }
    });
    $$('[data-sig-where]').forEach(function (el) { el.textContent = neutral ? 'either kitchen' : LOCS[k].short; });
    $$('[data-sig-order]').forEach(function (box) {
      if (neutral) { box.innerHTML = '<a class="btn btn--primary" href="order.html">Choose a kitchen and order</a>'; return; }
      var l = LOCS[k];
      box.innerHTML = l.deliveryConfirmed
        ? '<a class="btn btn--primary" href="' + l.orderPickupUrl + '" data-track-loc="' + k + '" data-order-mode data-mode="pickup">Pickup, ' + esc(l.short) + '</a><a class="btn btn--ghost" href="' + l.orderDeliveryUrl + '" data-track-loc="' + k + '" data-order-mode data-mode="delivery">Delivery, ' + esc(l.short) + '</a>'
        : '<a class="btn btn--primary" href="' + l.orderPickupUrl + '" data-track-loc="' + k + '" data-order-mode data-mode="online">Order online, ' + esc(l.short) + '</a>';
      box.insertAdjacentHTML('beforeend', '<p class="provider">' + providerLine(l) + '</p>');
    });
  }
  function initSigs() {
    $$('[data-sig-loc]').forEach(function (b) { b.addEventListener('click', function () { sigLoc = b.getAttribute('data-sig-loc'); sigShow(sigLoc, false); }); });
  }

  /* ---------- F17 counts from data ---------- */
  function initCounts() {
    var M = window.KK_MENU; if (!M) return;
    $$('[data-count-dishes]').forEach(function (el) { var n = 0; (M[el.getAttribute('data-count-dishes')] || []).forEach(function (c) { if (!c.bar && c.id !== 'drinks') n += c.items.length; }); el.textContent = n; });
    $$('[data-count-bar]').forEach(function (el) { var n = 0; (M[el.getAttribute('data-count-bar')] || []).forEach(function (c) { if (c.bar && c.id !== 'happy-hour') n += c.items.length; }); el.textContent = n; });
    $$('[data-cat-count]').forEach(function (el) {
      var id = el.getAttribute('data-cat-count'), parts = [];
      KEYS.forEach(function (k) { (M[k] || []).forEach(function (c) { if (c.id === id && c.items.length) parts.push(c.items.length + ' in ' + LOCS[k].short); }); });
      el.textContent = parts.join(' · ');
    });
  }

  /* ---------- F23 Index overlay: dialog, focus trap, Esc, inert background, scroll lock ---------- */
  function initIndex() {
    var ov = document.querySelector('[data-index]'), btn = document.querySelector('[data-index-open]'), close = document.querySelector('[data-index-close]'), noJs = document.querySelector('[data-index-nojs]');
    if (!ov || !btn) return;
    btn.hidden = false; if (noJs) noJs.hidden = true;
    var others = $$('body > *').filter(function (el) { return el !== ov && el.tagName !== 'SCRIPT'; });
    ov.classList.add('idx--dialog'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'index-title'); ov.hidden = true;
    if (close) close.hidden = false;
    function focusables() { return $$('a[href], button:not([disabled]), summary', ov).filter(function (el) { return el.offsetParent !== null; }); }
    var savedY = 0;
    function set(open, ret) {
      if (open) savedY = window.scrollY;
      ov.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.documentElement.classList.toggle('is-locked', open);
      others.forEach(function (el) { if (open) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
      if (open) { fill(ov); (close || focusables()[0]).focus({ preventScroll: true }); }
      else { if (ret !== false) btn.focus({ preventScroll: true }); window.scrollTo(0, savedY); }
    }
    btn.addEventListener('click', function () { set(true); });
    if (close) close.addEventListener('click', function () { set(false); });
    ov.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); set(false); return; }
      if (e.key !== 'Tab') return;
      var f = focusables(); if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    });
    $$('.idx__link', ov).forEach(function (a) { a.addEventListener('click', function () { set(false, false); }); });
  }

  /* ---------- F22 copy address: Clipboard, then textarea, then show the text ---------- */
  function initCopy() {
    $$('[data-copy-address]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var l = locOf(btn); if (!l) return; var addr = field(l, 'address'), text = KK.brand + ', ' + addr;
        var msg = document.querySelector(btn.getAttribute('data-copy-address'));
        function done(ok) { if (msg) msg.textContent = ok ? 'Address copied.' : 'Copying is not available in this browser. The address is: ' + addr; }
        function fb() { try { var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; } }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fb()); });
        else done(fb());
      });
    });
  }

  /* ---------- F10 Find my nearest (click only; nothing sent or stored) ---------- */
  function initNearest() {
    var D = window.KK_DESIGN;
    $$('[data-nearest]').forEach(function (btn) {
      var out = document.querySelector(btn.getAttribute('data-nearest')); if (!out) return;
      btn.hidden = false;
      function say(h) { out.innerHTML = h; out.hidden = false; }
      function miles(a, b) { var R = 3958.8, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lng - a.lng) * r, h = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) * Math.sin(dn / 2); return 2 * R * Math.asin(Math.sqrt(h)); }
      btn.addEventListener('click', function () {
        if (!navigator.geolocation || !D) { say('This browser cannot share a location. Pick the kitchen you prefer.'); return; }
        btn.disabled = true; say('Asking your browser for your location...');
        navigator.geolocation.getCurrentPosition(function (pos) {
          btn.disabled = false;
          var me = { lat: pos.coords.latitude, lng: pos.coords.longitude }, d = { grapevine: miles(me, D.coords.grapevine), dallas: miles(me, D.coords.dallas) };
          var near = d.grapevine <= d.dallas ? 'grapevine' : 'dallas', far = near === 'grapevine' ? 'dallas' : 'grapevine';
          function mi(x) { return x < 1 ? 'under 1 mi' : 'about ' + Math.round(x) + ' mi'; }
          if (Math.abs(d.grapevine - d.dallas) < 1) { say('You are about the same distance from both (Grapevine ' + mi(d.grapevine) + ', Dallas ' + mi(d.dallas) + ', straight line). Pick the one you prefer; your location stays in your browser.'); return; }
          say('<span><strong>' + LOCS[near].short + '</strong> looks closer: ' + mi(d[near]) + ' in a straight line (' + LOCS[far].short + ': ' + mi(d[far]) + '). The choice is yours; your location stays in your browser.</span> <button class="btn btn--primary" type="button" data-set-kitchen="' + near + '">Make ' + LOCS[near].short + ' my kitchen</button>');
        }, function (err) {
          btn.disabled = false;
          say(err && err.code === 1 ? 'No problem: your location was not shared. Pick the kitchen you prefer.' : 'We could not get your location just now. Pick the kitchen you prefer.');
        }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 });
      });
    });
  }

  /* ---------- F18 ticker ---------- */
  function initTicker() {
    var btn = document.querySelector('[data-ticker-toggle]'), t = document.querySelector('[data-ticker]'); if (!btn || !t) return;
    btn.addEventListener('click', function () {
      var p = t.classList.toggle('is-paused'); btn.setAttribute('aria-pressed', p ? 'true' : 'false'); btn.querySelector('span').textContent = p ? 'Play' : 'Pause';
    });
  }

  /* ---------- F24 first-party click tracking (no cookies, no IDs, no third parties; GPC/DNT respected) ---------- */
  function privacyOn() { try { return navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1'; } catch (e) { return false; } }
  function track(name, props) {
    if (privacyOn()) return false;
    var detail = { event: name, props: props || {}, page: location.pathname.split('/').pop() || 'index.html', t: Date.now() };
    try { document.dispatchEvent(new CustomEvent('kk:track', { detail: detail })); } catch (e) { /* old browser */ }
    var ep = KK.analytics && KK.analytics.endpoint;
    if (ep && navigator.sendBeacon) { try { navigator.sendBeacon(ep, new Blob([JSON.stringify(detail)], { type: 'application/json' })); } catch (e) { /* ignore */ } }
    return true;
  }
  window.KKTrack = track;
  function initTracking() {
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      var l = locOf(a), key = l ? l.key : (a.getAttribute('data-track-loc') || ''), h = a.getAttribute('data-href') || '', ev = a.getAttribute('data-track'), mode = a.getAttribute('data-mode') || '';
      if (!ev) {
        if (h === 'orderPickup' || h === 'orderDelivery' || a.hasAttribute('data-order-mode')) { ev = 'order_click'; mode = mode || (h === 'orderDelivery' ? 'delivery' : (l && !l.deliveryConfirmed ? 'online' : 'pickup')); }
        else if (h === 'reserveUrl') ev = 'reserve_click';
        else if (h === 'tel' || /^tel:/.test(a.getAttribute('href'))) ev = 'call_click';
        else if (h === 'directionsUrl') ev = 'directions_click';
        else if (a.hasAttribute('data-menu-pdf')) ev = 'menu_pdf_click';
      }
      if (!ev) return;
      var src = a.closest('.mbar') ? 'mobile_bar' : a.closest('.hdr') ? 'header' : a.closest('.idx') ? 'index' : a.closest('.ftr') ? 'footer' : (a.closest('[data-src]') ? a.closest('[data-src]').getAttribute('data-src') : (document.body.getAttribute('data-page') || 'page'));
      var props = { location: key, source: src }; if (ev === 'order_click') props.mode = mode;
      track(ev, props);
    }, true);
  }

  /* ---------- F23 real header / mobile bar heights ---------- */
  function initHeights() {
    var h = document.querySelector('.hdr'), m = document.querySelector('.mbar');
    function set() {
      if (h) document.documentElement.style.setProperty('--hdr-h', Math.round(h.getBoundingClientRect().height) + 'px');
      if (m) document.documentElement.style.setProperty('--mbar-h', (getComputedStyle(m).display === 'none' ? 0 : Math.round(m.getBoundingClientRect().height)) + 'px');
    }
    set(); window.addEventListener('resize', set);
    if (window.ResizeObserver) { var ro = new ResizeObserver(set); if (h) ro.observe(h); if (m) ro.observe(m); }
  }

  function init() {
    initHeights(); fill(document);
    initChoosers(); initIndex(); initCopy(); initNearest(); initCounts(); initSigs(); initKitchen(); initTicker(); initTracking();
    setInterval(refresh, 30000);
  }
  if (document.readyState !== 'loading') init(); else document.addEventListener('DOMContentLoaded', init);
})();
