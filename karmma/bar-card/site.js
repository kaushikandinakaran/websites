/* Karmma & Kocktails: shared page behaviour. Reads every business detail from config.js (window.KK).
   Hooks:  [data-loc="grapevine|dallas"] scopes the hooks inside it (or on it):
             [data-f="name|short|area|phone|street|cityline|address|provider|happyHour"]  -> text
             [data-href="orderUrl|reserveUrl|directionsUrl|tel|page|instagram|pdf"]      -> href
             [data-status]  -> open-now status       [data-today] -> today's hours text
             [data-hours-table] -> per-day hours table  [data-hours-list] -> compact footer list
           [data-g="instagram"] -> href (global)   [data-email] -> email or visible placeholder
           details.chooser -> popover menus (order / reserve / call); work without JS, JS adds Esc + outside click.
           [data-sig-loc] buttons + [data-sig] cards -> signature dish prices per location (home). */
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

  /* ---------- time helpers (Central Time) ---------- */
  function toMin(hhmm) { var p = hhmm.split(':'); return (+p[0]) * 60 + (+p[1]); }
  function fmt(hhmm) {
    var m = toMin(hhmm) % 1440, h = Math.floor(m / 60), mm = m % 60;
    var ap = h >= 12 ? 'PM' : 'AM', h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
  }
  function nowCentral() {
    try {
      var parts = new Intl.DateTimeFormat('en-US', { timeZone: KK.timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      var o = {}; parts.forEach(function (p) { o[p.type] = p.value; });
      var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
      var h = (+o.hour) % 24;
      return { day: day, min: h * 60 + (+o.minute) };
    } catch (e) { var d = new Date(); return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
  }
  function rangeText(r) { return r ? fmt(r[0]) + ' to ' + fmt(r[1]) : 'Closed'; }
  function status(loc) {
    var n = nowCentral(), h = loc.hours;
    var prev = h[(n.day + 6) % 7], today = h[n.day];
    if (prev && toMin(prev[1]) > 1440 && n.min < toMin(prev[1]) - 1440) {
      return mk('open', toMin(prev[1]) - 1440 - n.min, prev[1]);
    }
    if (today && n.min >= toMin(today[0]) && n.min < toMin(today[1])) return mk('open', toMin(today[1]) - n.min, today[1]);
    if (today && n.min < toMin(today[0])) return { state: 'closed', text: 'Closed now', note: 'opens today at ' + fmt(today[0]) };
    for (var i = 1; i <= 7; i++) {
      var d = (n.day + i) % 7;
      if (h[d]) return { state: 'closed', text: 'Closed now', note: 'opens ' + (i === 1 ? 'tomorrow' : DAYS[d]) + ' at ' + fmt(h[d][0]) };
    }
    return { state: 'closed', text: 'Closed', note: '' };
    function mk(state, left, close) {
      return left <= 60 ? { state: 'soon', text: 'Closing soon', note: 'closes at ' + fmt(close) } : { state: 'open', text: 'Open now', note: 'until ' + fmt(close) };
    }
  }
  window.KKStatus = status;
  /* happy hour state from config times only (days not confirmed by the client: the page keeps that placeholder visible) */
  function hhState(loc) {
    var hh = loc.happyHour, n = nowCentral(), from = toMin(hh.from), to = toMin(hh.to);
    if (!loc.hours[n.day]) return { state: 'later', text: 'Happy hour', note: fmt(hh.from) + ' to ' + fmt(hh.to) };
    if (n.min >= from && n.min < to) return { state: 'now', text: 'Happy hour now', note: '· until ' + fmt(hh.to) };
    if (n.min < from) return { state: 'soon', text: 'Happy hour starts at ' + fmt(hh.from), note: '· until ' + fmt(hh.to) };
    return { state: 'later', text: 'Happy hour', note: fmt(hh.from) + ' to ' + fmt(hh.to) };
  }
  window.KKHappy = hhState;

  /* ---------- fill hooks from config ---------- */
  function field(loc, f) {
    switch (f) {
      case 'cityline': return loc.city + ', ' + loc.region + ' ' + loc.zip;
      case 'address': return loc.street + ', ' + loc.city + ', ' + loc.region + ' ' + loc.zip;
      case 'provider': return loc.orderProvider;
      case 'orderTarget': return 'Continue to ' + loc.orderProvider;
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

  /* Order buttons per location, driven by deliveryConfirmed (one-line switch in config.js).
     Confirmed: Pickup + Delivery. Not confirmed: one plain 'Order online'. Variants: chooser, card, sm, lg, footer. */
  var BAG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>';
  function orderCtl(l, v) {
    var conf = !!l.deliveryConfirmed, who = '<span class="vh"> from ' + l.short + '</span>';
    if (v === 'footer') return conf ? '<a href="" data-href="orderPickup">Order pickup</a><a href="" data-href="orderDelivery">Order delivery</a>' : '<a href="" data-href="orderPickup">Order online</a>';
    var sz = v === 'lg' ? ' btn--lg' : (v === 'sm' || v === 'chooser') ? ' btn--sm' : '', icon = (v === 'lg' || v === 'card') ? BAG : '', big = v === 'lg' || v === 'sm';
    if (!conf) return '<a class="btn btn--primary btn--wide' + sz + '" href="" data-href="orderPickup">' + icon + 'Order online' + who + '</a>';
    return '<a class="btn btn--primary' + sz + '" href="" data-href="orderPickup">' + icon + (big ? 'Order pickup' : 'Pickup') + who + '</a>' +
           '<a class="btn btn--primary btn--alt' + sz + '" href="" data-href="orderDelivery">' + (big ? 'Order delivery' : 'Delivery') + who + '</a>';
  }
  window.KKOrderCtl = orderCtl;
  function fill(root) {
    root = root || document;
    within(root, '[data-order-ctl]').forEach(function (el) { var l = locOf(el); if (l) el.innerHTML = orderCtl(l, el.getAttribute('data-order-ctl')); });
    within(root, '[data-if-delivery]').forEach(function (el) { var l = locOf(el); if (l) el.hidden = !(l.deliveryConfirmed && l.orderProvider === 'Toast'); });
    within(root, '[data-if-nodelivery]').forEach(function (el) { var l = locOf(el); if (l) el.hidden = !!l.deliveryConfirmed; });
    within(root, '[data-f]').forEach(function (el) { var l = locOf(el); if (l) el.textContent = field(l, el.getAttribute('data-f')); });
    within(root, '[data-href]').forEach(function (el) { var l = locOf(el); if (l) el.setAttribute('href', href(l, el.getAttribute('data-href'))); });
    within(root, '[data-status]').forEach(function (el) {
      var l = locOf(el); if (!l) return; var s = status(l);
      el.setAttribute('data-state', s.state);
      el.innerHTML = '<span><strong></strong> <span class="status__note"></span></span>';
      el.querySelector('strong').textContent = s.text;
      el.querySelector('.status__note').textContent = s.note ? '· ' + s.note : '';
    });
    within(root, '[data-today]').forEach(function (el) {
      var l = locOf(el); if (!l) return; var n = nowCentral();
      el.textContent = 'Today (' + DAYS[n.day] + '): ' + rangeText(l.hours[n.day]);
    });
    within(root, '[data-today-range]').forEach(function (el) {
      var l = locOf(el); if (!l) return; var n = nowCentral();
      el.textContent = DAYS[n.day] + ', ' + rangeText(l.hours[n.day]);
    });
    within(root, '[data-hours-table]').forEach(function (el) {
      var l = locOf(el); if (!l) return; var n = nowCentral();
      var rows = ORDER.map(function (d) {
        return '<tr' + (d === n.day ? ' data-today' : '') + '><th scope="row">' + DAYS[d] + (d === n.day ? '<span class="vh"> (today)</span>' : '') + '</th><td><span class="hrow"><span class="it__dots" aria-hidden="true"></span><span>' + rangeText(l.hours[d]) + '</span></span></td></tr>';
      }).join('');
      el.innerHTML = '<table class="hours"><caption>Opening hours, ' + l.short + '</caption><tbody>' + rows + '</tbody></table>';
    });
    within(root, '[data-hh]').forEach(function (el) {
      var l = locOf(el); if (!l || !l.happyHour) return; var s = hhState(l);
      el.innerHTML = '<strong></strong> <span class="status__note"></span>';
      el.querySelector('strong').textContent = s.text; el.querySelector('.status__note').textContent = s.note;
      el.setAttribute('data-hh-state', s.state);
    });
    within(root, '[data-hh-live]').forEach(function (el) {
      var l = locOf(el); if (!l || !l.happyHour) return; var s = hhState(l);
      el.hidden = false; el.setAttribute('data-hh-state', s.state);
      el.textContent = s.text + (s.note ? ' ' + s.note : '') + ' (Central Time)';
    });
    within(root, '[data-clock]').forEach(function (el) {
      var n = nowCentral(), h = Math.floor(n.min / 60), m = n.min % 60;
      el.textContent = DAYS[n.day] + ', ' + fmt((h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m) + ' in Texas (Central Time)';
    });
    within(root, '[data-hours-list]').forEach(function (el) {
      var l = locOf(el); if (!l) return;
      el.innerHTML = groupHours(l.hours).map(function (g) { return '<li><span>' + g[0] + '</span> ' + g[1] + '</li>'; }).join('');
    });
    within(root, '[data-gift]').forEach(function (el) {
      var kind = el.getAttribute('data-gift'), url = kind === 'card' ? KK.giftCardUrl : KK.loyaltyUrl;
      if (!url) return; // keep the visible placeholder
      el.innerHTML = ''; var a = document.createElement('a'); a.className = 'btn btn--secondary btn--sm'; a.href = url;
      a.setAttribute('data-track', kind === 'card' ? 'giftcard_click' : 'rewards_click');
      a.textContent = kind === 'card' ? 'Buy a gift card' : 'Join rewards'; el.appendChild(a);
    });
    within(root, '[data-apps]').forEach(function (el) {
      var l = locOf(el); if (!l || !l.deliveryApps) return; var names = { doordash: 'DoorDash', ubereats: 'Uber Eats', grubhub: 'Grubhub' }, links = [];
      Object.keys(names).forEach(function (k) { if (l.deliveryApps[k]) links.push('<a href="' + l.deliveryApps[k].replace(/"/g, '&quot;') + '" data-track="delivery_app_click">' + names[k] + '</a>'); });
      el.innerHTML = links.length ? 'Also on ' + links.join(' · ') : ''; el.hidden = !links.length;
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

  /* ---------- choosers (details popovers) ---------- */
  function initChoosers() {
    var all = Array.prototype.slice.call(document.querySelectorAll('details.chooser'));
    all.forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (d.open) all.forEach(function (o) { if (o !== d) o.open = false; });
      });
      d.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && d.open) { d.open = false; d.querySelector('summary').focus(); }
      });
    });
    document.addEventListener('click', function (e) {
      all.forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; });
    });
    document.addEventListener('focusin', function (e) {
      all.forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; });
    });
  }

  /* ---------- nav toggle ---------- */
  function initNav() {
    var header = document.querySelector('[data-header]'), btn = document.querySelector('[data-nav-toggle]');
    if (!header || !btn) return;
    function set(open) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) header.setAttribute('data-nav-open', ''); else header.removeAttribute('data-nav-open');
    }
    btn.addEventListener('click', function () { set(btn.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { set(false); btn.focus(); } });
    header.querySelectorAll('.site-nav a').forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
  }

  /* ---------- copy address ---------- */
  function initCopy() {
    document.querySelectorAll('[data-copy-address]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var l = locOf(btn); if (!l) return;
        var text = KK.brand + ', ' + field(l, 'address');
        var msg = document.querySelector(btn.getAttribute('data-copy-address'));
        function done(ok) { if (msg) msg.textContent = ok ? 'Address copied.' : 'Could not copy. Address: ' + field(l, 'address'); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallback(text)); });
        } else done(fallback(text));
      });
    });
    function fallback(t) {
      try { var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
    }
  }

  /* ---------- signature dishes: per-location prices ---------- */
  function money(n) { return Number.isInteger(n) ? '$' + n : '$' + n.toFixed(2); }
  window.KKMoney = money;
  function findDish(locKey, name) {
    var cats = (window.KK_MENU || {})[locKey] || [];
    for (var i = 0; i < cats.length; i++) for (var j = 0; j < cats[i].items.length; j++) if (cats[i].items[j].n === name || cats[i].items[j].n.indexOf(name + ' /') === 0) return cats[i].items[j];
    return null;
  }
  function initSignature() {
    var btns = document.querySelectorAll('[data-sig-loc]'); if (!btns.length || !window.KK_MENU) return;
    function show(key) {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-sig-loc') === key ? 'true' : 'false'); });
      document.querySelectorAll('[data-sig]').forEach(function (card) {
        var it = findDish(key, card.getAttribute('data-sig'));
        var priceEl = card.querySelector('[data-sig-price]'), optsEl = card.querySelector('[data-sig-opts]'), descEl = card.querySelector('[data-sig-desc]');
        if (descEl) { descEl.textContent = it && it.d ? it.d : ''; descEl.hidden = !(it && it.d); }
        if (!it) { priceEl.textContent = 'Not on this menu'; optsEl.textContent = ''; return; }
        if (Array.isArray(it.p)) {
          var min = Math.min.apply(null, it.p.map(function (v) { return v[1]; }));
          priceEl.innerHTML = '<small>from</small> ' + money(min);
          optsEl.textContent = it.p.map(function (v) { return (v[0] ? v[0] + ' ' : '') + money(v[1]); }).join(' · ');
        } else { priceEl.textContent = money(it.p); optsEl.textContent = ''; }
      });
      document.querySelectorAll('[data-sig-where]').forEach(function (el) { el.textContent = LOCS[key].short; });
      document.querySelectorAll('[data-sig-menu]').forEach(function (el) { el.setAttribute('href', 'menu.html?loc=' + key); });
      document.querySelectorAll('[data-sig-order]').forEach(function (el) {
        var m = el.getAttribute('data-sig-order'), conf = LOCS[key].deliveryConfirmed;
        el.setAttribute('href', m === 'delivery' ? LOCS[key].orderDeliveryUrl : LOCS[key].orderPickupUrl); el.setAttribute('data-track-loc', key); el.setAttribute('data-mode', conf ? m : 'online');
        if (m === 'delivery') el.hidden = !conf; else el.innerHTML = (conf ? 'Pickup, ' : 'Order online, ') + LOCS[key].short;
      });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-sig-loc'); store.set('kk-loc', k); show(k); }); });
    var pref = store.get('kk-loc'); show(LOCS[pref] ? pref : 'grapevine');
  }

  function initTicker() {
    var btn = document.querySelector('[data-ticker-toggle]'), t = document.querySelector('.ticker'); if (!btn || !t) return;
    btn.hidden = false;
    btn.addEventListener('click', function () {
      var paused = t.classList.toggle('is-paused');
      btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      btn.querySelector('span').textContent = paused ? 'Play' : 'Pause';
    });
  }
  /* ---------- first-party click tracking (no cookies, no IDs, no third parties) ---------- */
  function privacyOn() {
    try { return navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' || window.doNotTrack === '1'; } catch (e) { return false; }
  }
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
      var src = a.closest('.mbar') ? 'mobile_bar' : a.closest('.site-header') ? 'header' : a.closest('.site-footer') ? 'footer' : (a.closest('[data-src]') ? a.closest('[data-src]').getAttribute('data-src') : (document.body.getAttribute('data-page') || 'page'));
      var props = { location: key || a.getAttribute('data-track-loc') || '', source: src };
      if (ev === 'order_click') props.mode = mode;
      track(ev, props);
    }, true);
  }
  function headerH() {
    var h = document.querySelector('[data-header]'); if (!h) return;
    var bar = h.querySelector('.masthead__bar'), nav = h.querySelector('.toc');
    var px = h.hasAttribute('data-nav-open') && nav ? h.offsetHeight - nav.offsetHeight : h.offsetHeight;
    document.documentElement.style.setProperty('--header-h', px + 'px');
  }
  function init() {
    headerH(); window.addEventListener('resize', headerH);
    fill(document);
    initChoosers(); initNav(); initCopy(); initSignature(); initTicker(); initTracking();
    // a visit to a location page remembers that location for the menu
    var page = document.body.getAttribute('data-page-loc'); if (page && LOCS[page]) store.set('kk-loc', page);
    // refresh open-now status every minute
    setInterval(function () { fill(document); }, 60000);
  }
  if (document.readyState === 'complete') init(); else document.addEventListener('DOMContentLoaded', init);
})();
