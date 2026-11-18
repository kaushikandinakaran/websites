/* NIGHT SERVICE (Design 8): shared page behaviour. Every business detail comes from config.js (window.KK),
   every price from menu-data.js (window.KK_MENU), extra design data from design-data.js (window.KK_DESIGN).
   Feature map (see FEATURES-IMPLEMENTED.md):
   F1 choosers + orderCtl()   F2 .mbar   F4 remembered kitchen   F7 Tonight (status, clock, happy hour)
   F8 hours rows/lists   F10 Find my nearest   F16 signatures + add-ons   F17 category counts   F18 ticker pause
   F22 copy address + rail   F23 header height var + compact nav   F24 track() */
(function () {
  'use strict';
  var KK = window.KK; if (!KK) return;
  var LOCS = KK.locations;
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var ORDER = [1, 2, 3, 4, 5, 6, 0];

  /* ---------- storage (never throws) ---------- */
  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  };
  window.KKStore = store;

  /* ---------- time helpers (America/Chicago from config) ---------- */
  function toMin(hhmm) { var p = hhmm.split(':'); return (+p[0]) * 60 + (+p[1]); }
  function fmtMin(m) { m = m % 1440; var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'PM' : 'AM', h12 = h % 12 === 0 ? 12 : h % 12; return h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap; }
  function fmt(hhmm) { return fmtMin(toMin(hhmm)); }
  var fmtr = null;
  function nowCentral() {
    try {
      fmtr = fmtr || new Intl.DateTimeFormat('en-US', { timeZone: KK.timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
      var o = {}; fmtr.formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
      return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday), min: ((+o.hour) % 24) * 60 + (+o.minute) };
    } catch (e) { var d = new Date(); return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
  }
  window.KKNow = nowCentral;
  function rangeText(r) { return r ? fmt(r[0]) + ' to ' + fmt(r[1]) : 'Closed'; }
  function status(loc) {
    var n = nowCentral(), h = loc.hours;
    var prev = h[(n.day + 6) % 7], today = h[n.day];
    function mk(left, close) { return left <= 60 ? { state: 'soon', text: 'Closing soon', note: 'closes at ' + fmt(close) } : { state: 'open', text: 'Open now', note: 'until ' + fmt(close) }; }
    if (prev && toMin(prev[1]) > 1440 && n.min < toMin(prev[1]) - 1440) return mk(toMin(prev[1]) - 1440 - n.min, prev[1]);
    if (today && n.min >= toMin(today[0]) && n.min < toMin(today[1])) return mk(toMin(today[1]) - n.min, today[1]);
    if (today && n.min < toMin(today[0])) return { state: 'closed', text: 'Closed now', note: 'opens today at ' + fmt(today[0]) };
    for (var i = 1; i <= 7; i++) { var d = (n.day + i) % 7; if (h[d]) return { state: 'closed', text: 'Closed now', note: 'opens ' + (i === 1 ? 'tomorrow' : DAYS[d]) + ' at ' + fmt(h[d][0]) }; }
    return { state: 'closed', text: 'Closed', note: '' };
  }
  window.KKStatus = status;
  /* happy hour from config times ONLY; days unknown, so the page keeps the days placeholder beside it */
  function hhState(loc) {
    var hh = loc.happyHour; if (!hh || !hh.from || !hh.to) return null;
    var n = nowCentral(), a = toMin(hh.from), b = toMin(hh.to);
    if (n.min >= a && n.min < b) return { key: 'now', text: 'Happy hour now, until ' + fmtMin(b) };
    if (n.min < a) return { key: 'later', text: 'Happy hour starts at ' + fmtMin(a) };
    return { key: 'done', text: 'Happy hour ' + fmtMin(a) + ' to ' + fmtMin(b) };
  }
  window.KKHH = hhState;

  /* ---------- fill hooks from config ---------- */
  function field(loc, f) {
    switch (f) {
      case 'cityline': return loc.city + ', ' + loc.region + ' ' + loc.zip;
      case 'address': return loc.street + ', ' + loc.city + ', ' + loc.region + ' ' + loc.zip;
      case 'provider': return loc.orderProvider;
      case 'happyHour': return loc.happyHour ? loc.happyHour.label : '';
      default: return loc[f] != null ? String(loc[f]) : '';
    }
  }
  function href(loc, f) {
    if (f === 'tel') return 'tel:' + loc.tel;
    if (f === 'orderPickup') return loc.orderPickupUrl;
    if (f === 'orderDelivery') return loc.orderDeliveryUrl;
    if (f === 'orderPage') return 'order.html?loc=' + loc.key;
    if (f === 'pdf') return KK.menuPdf[loc.key];
    if (f === 'menu') return 'menu.html?loc=' + loc.key;
    return loc[f] || '#';
  }
  function within(scope, sel) {
    var list = Array.prototype.slice.call(scope.querySelectorAll(sel));
    if (scope.matches && scope.matches(sel)) list.unshift(scope);
    return list;
  }
  function locOf(el) { var s = el.closest('[data-loc]'); return s ? LOCS[s.getAttribute('data-loc')] : null; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* F1: ONE order control for every order button on every page, driven by deliveryConfirmed (one-line switch).
     Confirmed: Pickup + Delivery. Not confirmed: a single 'Order online'. Variants: chooser, card, lg, footer. */
  var BAG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>';
  function orderCtl(l, v) {
    var conf = !!l.deliveryConfirmed, who = '<span class="vh"> from ' + l.short + '</span>';
    if (v === 'footer') return conf ? '<a href="' + l.orderPickupUrl + '" data-href="orderPickup">Order pickup' + who + '</a><a href="' + l.orderDeliveryUrl + '" data-href="orderDelivery">Order delivery' + who + '</a>' : '<a href="' + l.orderPickupUrl + '" data-href="orderPickup">Order online' + who + '</a>';
    var sz = v === 'lg' ? ' btn--lg' : v === 'chooser' ? ' btn--sm' : '', icon = v === 'chooser' ? '' : BAG, big = v === 'lg';
    if (!conf) return '<a class="btn btn--primary btn--wide' + sz + '" href="' + l.orderPickupUrl + '" data-href="orderPickup">' + icon + 'Order online' + who + '</a>';
    return '<a class="btn btn--primary' + sz + '" href="' + l.orderPickupUrl + '" data-href="orderPickup">' + icon + (big ? 'Order pickup' : 'Pickup') + who + '</a>' +
           '<a class="btn btn--primary btn--alt' + sz + '" href="' + l.orderDeliveryUrl + '" data-href="orderDelivery">' + (big ? 'Order delivery' : 'Delivery') + who + '</a>';
  }
  window.KKOrderCtl = orderCtl;
  function orderLabel(l) { return (l.deliveryConfirmed ? 'Pickup, ' : 'Order online, ') + l.short; }
  window.KKOrderLabel = orderLabel;

  function fill(root) {
    root = root || document;
    var n = nowCentral();
    within(root, '[data-order-ctl]').forEach(function (el) { var l = locOf(el); if (l) el.innerHTML = orderCtl(l, el.getAttribute('data-order-ctl')); });
    within(root, '[data-order-desc]').forEach(function (el) { var l = locOf(el); if (l) el.textContent = (l.deliveryConfirmed ? 'Pickup or delivery on ' : 'Order online on ') + l.orderProvider; });
    within(root, '[data-if-delivery]').forEach(function (el) { var l = locOf(el); if (l) el.hidden = !l.deliveryConfirmed; });
    within(root, '[data-if-nodelivery]').forEach(function (el) { var l = locOf(el); if (l) el.hidden = !!l.deliveryConfirmed; });
    within(root, '[data-f]').forEach(function (el) { var l = locOf(el); if (l) el.textContent = field(l, el.getAttribute('data-f')); });
    within(root, '[data-href]').forEach(function (el) { var l = locOf(el); if (l) el.setAttribute('href', href(l, el.getAttribute('data-href'))); });
    within(root, '[data-status]').forEach(function (el) {
      var l = locOf(el); if (!l) return; var s = status(l);
      el.setAttribute('data-state', s.state);
      el.innerHTML = '<span class="dot" aria-hidden="true"></span><span><strong></strong> <span class="status__note"></span></span>';
      el.querySelector('strong').textContent = s.text;
      el.querySelector('.status__note').textContent = s.note ? (el.classList.contains('svc__status') ? s.note : '· ' + s.note) : '';
    });
    within(root, '[data-today]').forEach(function (el) { var l = locOf(el); if (l) el.textContent = 'Today (' + DAYS[n.day] + '): ' + rangeText(l.hours[n.day]); });
    within(root, '[data-today-short]').forEach(function (el) { var l = locOf(el); if (l) el.textContent = rangeText(l.hours[n.day]); });
    within(root, '[data-hh]').forEach(function (el) {
      var l = locOf(el); if (!l) return; var s = hhState(l); if (!s) return; // no times in config: keep the visible placeholder
      var t = el.querySelector('[data-hh-text]'); if (t) t.textContent = s.key === 'now' ? 'now, until ' + fmt(l.happyHour.to) : s.key === 'later' ? 'starts at ' + fmt(l.happyHour.from) : fmt(l.happyHour.from) + ' to ' + fmt(l.happyHour.to);
      el.setAttribute('data-hh-state', s.key);
    });
    within(root, '[data-clock]').forEach(function (el) { el.textContent = DAYS[n.day] + ', ' + fmtMin(n.min) + ' in Texas (Central Time)'; });
    within(root, '[data-hours-table]').forEach(function (el) {
      var l = locOf(el); if (!l) return;
      var rows = ORDER.map(function (d) {
        return '<tr' + (d === n.day ? ' data-today' : '') + '><th scope="row">' + DAYS[d] + (d === n.day ? ' <span class="today-tag">(today)</span>' : '') + '</th><td>' + rangeText(l.hours[d]) + '</td></tr>';
      }).join('');
      el.innerHTML = '<table class="hours"><caption>Opening hours, ' + l.short + '</caption><tbody>' + rows + '</tbody></table>';
    });
    within(root, '[data-hours-list]').forEach(function (el) {
      var l = locOf(el); if (!l) return;
      el.innerHTML = groupHours(l.hours).map(function (g) { return '<li><span>' + g[0] + '</span> ' + g[1] + '</li>'; }).join('');
    });
    within(root, '[data-gift]').forEach(function (el) {
      var kind = el.getAttribute('data-gift'), url = kind === 'card' ? KK.giftCardUrl : KK.loyaltyUrl;
      if (!url) return; // keep the visible placeholder
      el.innerHTML = ''; var a = document.createElement('a'); a.className = 'btn btn--ghost'; a.href = url;
      a.setAttribute('data-track', kind === 'card' ? 'giftcard_click' : 'rewards_click');
      a.textContent = kind === 'card' ? 'Buy a gift card' : 'Join rewards'; el.appendChild(a);
    });
    within(root, '[data-g="instagram"]').forEach(function (el) { el.setAttribute('href', KK.instagram); });
    within(root, '[data-email]').forEach(function (el) {
      if (KK.email) { el.innerHTML = ''; var a = document.createElement('a'); a.href = 'mailto:' + KK.email; a.textContent = KK.email; el.appendChild(a); }
    });
  }
  function groupHours(h) {
    var short = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], out = [], cur = null;
    ORDER.forEach(function (d) {
      var t = rangeText(h[d]).replace(/:00/g, '').replace(' to ', '–');
      if (cur && cur.t === t) { cur.end = short[d]; } else { cur = { start: short[d], end: null, t: t }; out.push(cur); }
    });
    return out.map(function (g) { return [g.end ? g.start + '–' + g.end : g.start, g.t]; });
  }
  window.KKFill = fill;
  window.KKFmtHours = rangeText;

  /* ---------- F1 choosers (details popovers): only one open, Esc returns focus, outside click closes ---------- */
  function initChoosers() {
    var all = Array.prototype.slice.call(document.querySelectorAll('details.chooser'));
    all.forEach(function (d) {
      d.addEventListener('toggle', function () { if (d.open) all.forEach(function (o) { if (o !== d) o.open = false; }); });
      d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.open) { e.stopPropagation(); d.open = false; d.querySelector('summary').focus(); } });
    });
    document.addEventListener('click', function (e) { all.forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; }); });
    document.addEventListener('focusin', function (e) { all.forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; }); });
  }

  /* ---------- F23 compact nav: the nav follows its toggle in DOM order; open moves focus in; Esc closes + returns focus ---------- */
  function initNav() {
    var header = document.querySelector('[data-header]'), btn = document.querySelector('[data-nav-toggle]'), nav = document.getElementById('site-nav');
    if (!header || !btn || !nav) return;
    function links() { return Array.prototype.slice.call(nav.querySelectorAll('a')); }
    function isOpen() { return btn.getAttribute('aria-expanded') === 'true'; }
    function set(open, focusBack) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) { header.setAttribute('data-nav-open', ''); var l = links(); if (l.length) l[0].focus(); }
      else { header.removeAttribute('data-nav-open'); if (focusBack) btn.focus(); }
    }
    btn.addEventListener('click', function () { set(!isOpen(), true); });
    document.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') { e.preventDefault(); set(false, true); return; }
      if (e.key !== 'Tab') return;
      var l = links(), first = l[0], last = l[l.length - 1], a = document.activeElement;
      if (!e.shiftKey && a === last) { e.preventDefault(); btn.focus(); }
      else if (e.shiftKey && a === btn) { e.preventDefault(); last.focus(); }
      else if (e.shiftKey && a === first) { e.preventDefault(); btn.focus(); }
    });
    document.addEventListener('click', function (e) { if (isOpen() && !nav.contains(e.target) && !btn.contains(e.target)) set(false, false); });
    window.addEventListener('resize', function () { if (isOpen() && getComputedStyle(btn).display === 'none') set(false, false); });
  }

  /* ---------- F22 copy address: Clipboard API, then textarea, then show the text with an honest message ---------- */
  function initCopy() {
    document.querySelectorAll('[data-copy-address]').forEach(function (btn) {
      btn.hidden = false;
      btn.addEventListener('click', function () {
        var l = locOf(btn); if (!l) return;
        var text = KK.brand + ', ' + field(l, 'address');
        var msg = document.querySelector(btn.getAttribute('data-copy-address'));
        function done(ok) { if (msg) msg.textContent = ok ? 'Address copied.' : 'Copying is blocked in this browser. The address is: ' + field(l, 'address'); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallback(text)); });
        else done(fallback(text));
      });
    });
    function fallback(t) {
      try { var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
    }
  }

  /* ---------- money + menu lookup (per location only) ---------- */
  function money(n) { return Number.isInteger(n) ? '$' + n : '$' + n.toFixed(2); }
  window.KKMoney = money;
  /* exact name, or the same name followed by ' /' (paired dishes) or ' (' (a note such as '(choose 3)').
     The happy-hour category is NEVER used here: its prices are happy-hour prices, shown only on the happy-hour board. */
  function nameMatch(n, name) { return n === name || n.indexOf(name + ' /') === 0 || n.indexOf(name + ' (') === 0; }
  function findDish(locKey, name) {
    var cats = (window.KK_MENU || {})[locKey] || [];
    for (var i = 0; i < cats.length; i++) { if (cats[i].id === 'happy-hour') continue; for (var j = 0; j < cats[i].items.length; j++) if (nameMatch(cats[i].items[j].n, name)) return cats[i].items[j]; }
    return null;
  }
  function findIn(locKey, catId, name) {
    var c = ((window.KK_MENU || {})[locKey] || []).filter(function (x) { return x.id === catId; })[0];
    if (!c) return null; for (var j = 0; j < c.items.length; j++) if (nameMatch(c.items[j].n, name)) return c.items[j]; return null;
  }
  window.KKFindDish = findDish;
  function priceOf(it) {
    if (!it) return 'Not on this menu';
    if (it.p === null) return 'Ask for price';
    if (Array.isArray(it.p)) return it.p.length === 1 ? money(it.p[0][1]) : 'from ' + money(Math.min.apply(null, it.p.map(function (v) { return v[1]; })));
    return money(it.p);
  }

  /* ---------- F4 remembered kitchen ----------
     ?loc= wins (and is remembered), else localStorage 'kk-loc' (try/catch). '' = neutral: both shown, no fake default.
     Only explicit buttons [data-set-kitchen] change it; location pages never overwrite it silently. */
  var kitchen = '';
  function readKitchen() {
    var q = null; try { q = new URLSearchParams(location.search).get('loc'); } catch (e) { /* old browser */ }
    if (q && LOCS[q] && document.body.getAttribute('data-page') !== 'grapevine' && document.body.getAttribute('data-page') !== 'dallas') { store.set('kk-loc', q); return q; }
    var s = store.get('kk-loc'); return s && LOCS[s] ? s : '';
  }
  function applyKitchen(k, announce) {
    kitchen = LOCS[k] ? k : '';
    var root = document.documentElement;
    if (kitchen) root.setAttribute('data-kitchen', kitchen); else root.removeAttribute('data-kitchen');
    document.querySelectorAll('[data-kswitch-label]').forEach(function (el) { el.textContent = kitchen ? LOCS[kitchen].short : 'Choose a kitchen'; });
    document.querySelectorAll('[data-set-kitchen]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-set-kitchen') === kitchen ? 'true' : 'false'); });
    document.querySelectorAll('[data-kitchen-name]').forEach(function (el) { el.textContent = kitchen ? LOCS[kitchen].short : 'both kitchens'; });
    document.querySelectorAll('[data-kitchen-link]').forEach(function (el) {
      var base = el.getAttribute('data-kitchen-link'); el.setAttribute('href', kitchen ? base + (base.indexOf('?') === -1 ? '?' : '&') + 'loc=' + kitchen : base);
    });
    renderSigs(); renderAddons();
    var live = document.querySelector('[data-kitchen-live]');
    if (announce && live) live.textContent = kitchen ? LOCS[kitchen].short + ' is now your kitchen. It is listed first and its prices are shown.' : 'Showing both kitchens.';
    try { document.dispatchEvent(new CustomEvent('kk:kitchen', { detail: { loc: kitchen } })); } catch (e) { /* old browser */ }
  }
  window.KKKitchen = function () { return kitchen; };
  window.KKSetKitchen = function (k) { store.set('kk-loc', k); applyKitchen(k, false); };
  function initKitchen() {
    applyKitchen(readKitchen(), false);
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-set-kitchen]'); if (!b) return;
      var k = b.getAttribute('data-set-kitchen');
      store.set('kk-loc', k);
      try { var u = new URL(location.href); if (u.searchParams.has('loc') && document.body.getAttribute('data-page') !== 'menu') { if (k) u.searchParams.set('loc', k); else u.searchParams.delete('loc'); history.replaceState(null, '', u); } } catch (err) { /* ignore */ }
      applyKitchen(k, true);
      var d = b.closest('details'); if (d) { d.open = false; var s = d.querySelector('summary'); if (s) s.focus(); }
    });
  }

  /* ---------- F16 signature dishes, prices of the chosen kitchen ONLY ---------- */
  function renderSigs() {
    var box = document.querySelector('[data-k-sigs]'), D = window.KK_DESIGN; if (!box || !D || !window.KK_MENU) return;
    var k = kitchen, L = LOCS[k], html = '';
    D.signatures.forEach(function (s, i) {
      var it = k ? findDish(k, s.n) : null, body = '';
      if (!k) body = '<p class="sig__ask">Choose a kitchen to see its price</p>';
      else if (!it) body = '<p class="sig__price sig__price--na">Not on this menu</p>';
      else {
        body = '<p class="sig__price">' + priceOf(it) + '</p>' +
          (Array.isArray(it.p) && it.p.length > 1 ? '<p class="sig__opts">' + it.p.map(function (v) { return esc(v[0]) + ' ' + money(v[1]); }).join(' · ') + '</p>' : '') +
          (it.v ? '<p><span class="veg">Vegetarian</span></p>' : '') +
          '<a class="btn btn--primary btn--sm" href="' + L.orderPickupUrl + '" data-track-loc="' + k + '" data-order-mode data-mode="' + (L.deliveryConfirmed ? 'pickup' : 'online') + '">' + esc(orderLabel(L)) + '<span class="vh">: ' + esc(s.n) + '</span></a>' +
          '<p class="sig__via">You order and pay on ' + esc(L.short) + '&rsquo;s ' + esc(L.orderProvider) + ' page.</p>';
      }
      var img = s.img ? '<div class="sig__img"><img src="photos/' + s.img + '-400.webp" width="' + s.w + '" height="' + s.h + '" loading="lazy" fetchpriority="low" decoding="async" alt="' + esc(s.alt) + '"></div>' : '<div class="sig__img sig__img--num" aria-hidden="true"><span>0' + (i + 1) + '</span></div>';
      html += '<li class="sig"><article>' + img + '<div class="sig__body"><p class="sig__label"><span class="num">0' + (i + 1) + '</span> ' + esc(s.label) + '</p><h3 class="sig__name">' + esc(s.n) + '</h3>' + body + '</div></article></li>';
    });
    box.innerHTML = html;
  }
  function renderAddons() {
    var box = document.querySelector('[data-addons]'), D = window.KK_DESIGN; if (!box || !D || !window.KK_MENU) return;
    var k = kitchen;
    box.innerHTML = D.addons.map(function (name) {
      var it = k ? findDish(k, name) : null; // show the menu's own full name, e.g. 'Naan Basket (choose 3)'
      return '<li><span class="addon__n">' + esc(it ? it.n : name) + '</span><span class="addon__p">' + (k ? priceOf(it) : 'Choose a kitchen') + '</span></li>';
    }).join('');
  }
  /* F17 category counts computed from the data per location */
  function renderCatCounts() {
    if (!window.KK_MENU) return;
    document.querySelectorAll('[data-cat-count]').forEach(function (el) {
      var id = el.getAttribute('data-cat-count'), parts = [];
      ['grapevine', 'dallas'].forEach(function (k) {
        var c = (window.KK_MENU[k] || []).filter(function (x) { return x.id === id; })[0];
        parts.push(LOCS[k].short + ' ' + (c ? c.items.length : 0));
      });
      el.textContent = parts.join(' · ') + ' dishes';
    });
    document.querySelectorAll('[data-count-all]').forEach(function (el) {
      var k = el.getAttribute('data-count-all'), n = 0; (window.KK_MENU[k] || []).forEach(function (c) { n += c.items.length; }); el.textContent = n;
    });
  }

  /* F14 six happy-hour price tiles, computed from the location's 'happy-hour' category (data prices only) */
  function hhTiles(k) {
    var c = ((window.KK_MENU || {})[k] || []).filter(function (x) { return x.id === 'happy-hour'; })[0];
    if (!c || !c.items.length) return '';
    var t = [], bite = [], ck = [];
    c.items.forEach(function (it) {
      var d = it.d || '';
      if (/Happy hour bite/.test(d)) bite.push(it.p); else if (/Happy hour cocktail/.test(d)) ck.push(it.p);
    });
    function lo(a) { return a.length ? money(Math.min.apply(null, a)) : null; }
    if (bite.length) t.push([lo(bite), 'Bites']);
    if (ck.length) t.push([lo(ck), 'Cocktails']);
    var w = findIn(k, 'happy-hour', 'House wine'); if (w && typeof w.p === 'number') t.push([money(w.p), 'House wine']);
    var s = findIn(k, 'happy-hour', 'Happy hour shots'); if (s && typeof s.p === 'number') t.push([money(s.p), 'Shots']);
    var b = findIn(k, 'happy-hour', 'Beer'); if (b && Array.isArray(b.p)) b.p.forEach(function (v) { t.push([money(v[1]), v[0] + ' beer']); });
    return '<ul class="tiles" role="list">' + t.map(function (x) { return '<li><b>' + x[0] + '</b><span>' + esc(x[1]) + '</span></li>'; }).join('') + '</ul>';
  }
  window.KKHHTiles = hhTiles;
  function renderTiles() { document.querySelectorAll('[data-hh-tiles]').forEach(function (el) { var h = hhTiles(el.getAttribute('data-hh-tiles')); if (h) el.innerHTML = h; }); }

  /* hub favorites: prices of THIS hub's location only */
  function initHubPicks() {
    document.querySelectorAll('[data-hub-picks]').forEach(function (ul) {
      var l = locOf(ul); if (!l || !window.KK_MENU) return;
      ul.querySelectorAll('li').forEach(function (li) {
        var b = li.querySelector('b'), it = b && findDish(l.key, b.textContent.trim()); if (!b || li.querySelector('.pr')) return;
        var s = document.createElement('span'); s.className = 'pr'; s.textContent = priceOf(it); li.appendChild(s);
      });
    });
  }

  /* ---------- F18 ticker with a visible pause button (stops itself under reduced motion via CSS) ---------- */
  function initTicker() {
    document.querySelectorAll('[data-ticker]').forEach(function (t) {
      var btn = t.querySelector('[data-ticker-toggle]'); if (!btn) return;
      btn.hidden = false;
      btn.addEventListener('click', function () {
        var paused = t.classList.toggle('is-paused');
        btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
        btn.querySelector('span').textContent = paused ? 'Play' : 'Pause';
      });
    });
  }

  /* ---------- sticky rails that never hide content: top = min(header, innerHeight - railHeight) ---------- */
  function initRails() {
    var rails = document.querySelectorAll('[data-rail]'); if (!rails.length) return;
    function pin() {
      var hh = (document.querySelector('.hdr') || { offsetHeight: 64 }).offsetHeight;
      rails.forEach(function (r) {
        if (window.innerWidth < 1024) { r.style.top = ''; return; }
        r.style.top = Math.min(hh + 16, window.innerHeight - r.offsetHeight - 8) + 'px';
      });
    }
    pin(); window.addEventListener('resize', pin); setInterval(pin, 30000);
    if (window.ResizeObserver) rails.forEach(function (r) { new ResizeObserver(pin).observe(r); });
  }

  /* ---------- F10 Find my nearest: geolocation ONLY on click; nothing sent, nothing stored ---------- */
  function initNearest() {
    var btn = document.querySelector('[data-nearest]'), out = document.querySelector('[data-nearest-out]'), D = window.KK_DESIGN;
    if (!btn || !out) return;
    btn.hidden = false;
    function say(html) { out.innerHTML = html; out.hidden = false; }
    function miles(a, b) {
      var R = 3958.8, r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
      var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
      return 2 * R * Math.asin(Math.sqrt(h));
    }
    btn.addEventListener('click', function () {
      if (!navigator.geolocation || !D) { say('Your browser cannot share a location. Pick the kitchen you prefer.'); return; }
      btn.disabled = true; say('Asking your browser for your location...');
      navigator.geolocation.getCurrentPosition(function (pos) {
        var me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        var d = { grapevine: miles(me, D.coords.grapevine), dallas: miles(me, D.coords.dallas) };
        var near = d.grapevine <= d.dallas ? 'grapevine' : 'dallas', far = near === 'grapevine' ? 'dallas' : 'grapevine';
        function mi(x) { return x < 1 ? 'under 1 mi' : 'about ' + Math.round(x) + ' mi'; }
        btn.disabled = false;
        if (Math.abs(d.grapevine - d.dallas) < 1) { say('You are about the same distance from both kitchens (Grapevine ' + mi(d.grapevine) + ', Dallas ' + mi(d.dallas) + ', straight line). Your location stayed in your browser.'); return; }
        say('<span><strong>' + LOCS[near].short + '</strong> looks closer: ' + mi(d[near]) + ' in a straight line (' + LOCS[far].short + ': ' + mi(d[far]) + '). The choice is yours; your location stayed in your browser.</span> ' +
          '<button class="btn btn--primary btn--sm" type="button" data-set-kitchen="' + near + '">Make ' + LOCS[near].short + ' my kitchen</button>');
      }, function (err) {
        btn.disabled = false;
        say(err && err.code === 1 ? 'No problem: your location was not shared. Pick the kitchen you prefer.' : 'We could not get your location just now. Pick the kitchen you prefer.');
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 });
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
      var src = a.closest('.mbar') ? 'mobile_bar' : a.closest('.hdr') ? 'header' : a.closest('.ftr') ? 'footer' : (a.closest('[data-src]') ? a.closest('[data-src]').getAttribute('data-src') : (document.body.getAttribute('data-page') || 'page'));
      var props = { location: key, source: src };
      if (ev === 'order_click') props.mode = mode;
      track(ev, props);
    }, true);
  }
  /* F23 real header height for sticky offsets */
  function initHeaderVar() {
    var h = document.querySelector('.hdr'); if (!h) return;
    function set() { document.documentElement.style.setProperty('--hdr-h', Math.round(h.getBoundingClientRect().height) + 'px'); }
    set(); window.addEventListener('resize', set);
    if (window.ResizeObserver) new ResizeObserver(set).observe(h);
  }
  function init() {
    initHeaderVar();
    fill(document);
    initChoosers(); initNav(); initCopy(); initKitchen(); renderCatCounts(); renderTiles(); initNearest(); initHubPicks(); initTicker(); initRails(); initTracking();
    setInterval(refresh, 30000); // F7 refresh every 30 s (status regions are not aria-live)
  }
  /* live parts only (status, today, happy hour, clock, hours highlight); buttons are not re-rendered so focus never jumps */
  function refresh() {
    var sel = '[data-status],[data-today],[data-today-short],[data-hh],[data-clock],[data-hours-table]';
    var parts = Array.prototype.slice.call(document.querySelectorAll(sel));
    parts.forEach(function (el) { fill(el); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
