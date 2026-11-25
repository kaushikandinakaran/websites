/* Karmma & Kocktails, THE EDITORIAL: shared page behaviour. Reads every business detail from config.js (window.KK)
   and menu-data.js (window.KK_MENU) where loaded.
   Hooks:  [data-loc="grapevine|dallas"] scopes the hooks inside it (or on it):
             [data-f="name|short|area|phone|street|cityline|address|provider|happyHour"]  -> text
             [data-href="orderPickup|orderDelivery|reserveUrl|directionsUrl|tel|page|instagram|pdf"] -> href
             [data-status] -> open-now status   [data-today] -> today's hours   [data-hours-table] / [data-hours-list]
           [data-index] overlay navigation (focus trap, Esc, focus return; plain list without JS)
           [data-sig-loc] + [data-sig] signature dishes rendered from menu data for the chosen location
           [data-count-dishes] / [data-cat-count] / [data-today-num] numerals computed from the data at runtime */
(function () {
  'use strict';
  var KK = window.KK; if (!KK) return;
  var LOCS = KK.locations;
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var ORDER = [1, 2, 3, 4, 5, 6, 0];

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
      return { day: day, min: ((+o.hour) % 24) * 60 + (+o.minute) };
    } catch (e) { var d = new Date(); return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
  }
  function rangeText(r) { return r ? fmt(r[0]) + ' to ' + fmt(r[1]) : 'Closed'; }
  function status(loc) {
    var n = nowCentral(), h = loc.hours;
    var prev = h[(n.day + 6) % 7], today = h[n.day];
    if (prev && toMin(prev[1]) > 1440 && n.min < toMin(prev[1]) - 1440) return mk(toMin(prev[1]) - 1440 - n.min, prev[1]);
    if (today && n.min >= toMin(today[0]) && n.min < toMin(today[1])) return mk(toMin(today[1]) - n.min, today[1]);
    if (today && n.min < toMin(today[0])) return { state: 'closed', text: 'Closed now', note: 'opens today at ' + fmt(today[0]) };
    for (var i = 1; i <= 7; i++) {
      var d = (n.day + i) % 7;
      if (h[d]) return { state: 'closed', text: 'Closed now', note: 'opens ' + (i === 1 ? 'tomorrow' : DAYS[d]) + ' at ' + fmt(h[d][0]) };
    }
    return { state: 'closed', text: 'Closed', note: '' };
    function mk(left, close) {
      return left <= 60 ? { state: 'soon', text: 'Closing soon', note: 'closes at ' + fmt(close) } : { state: 'open', text: 'Open now', note: 'until ' + fmt(close) };
    }
  }
  window.KKStatus = status;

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

  /* Order buttons per location, driven by deliveryConfirmed (one-line switch in config.js). */
  var BAG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg>';
  function orderCtl(l, v) {
    var conf = !!l.deliveryConfirmed, who = '<span class="vh"> from ' + l.short + '</span>';
    if (v === 'footer') return conf ? '<a href="" data-href="orderPickup">Order pickup</a><a href="" data-href="orderDelivery">Order delivery</a>' : '<a href="" data-href="orderPickup">Order online</a>';
    var sz = v === 'lg' ? ' btn--lg' : v === 'chooser' ? ' btn--sm' : '', icon = v === 'lg' ? BAG : '', big = v === 'lg';
    if (!conf) return '<a class="btn btn--primary btn--wide' + sz + '" href="" data-href="orderPickup">' + icon + 'Order online' + who + '</a>';
    return '<a class="btn btn--primary' + sz + '" href="" data-href="orderPickup">' + icon + (big ? 'Order pickup' : 'Pickup') + who + '</a>' +
           '<a class="btn btn--primary btn--alt' + sz + '" href="" data-href="orderDelivery">' + (big ? 'Order delivery' : 'Delivery') + who + '</a>';
  }
  window.KKOrderCtl = orderCtl;
  function hoursShort(r) { return r ? fmt(r[0]).replace(':00', '') + '–' + fmt(r[1]).replace(':00', '') : 'Closed'; }
  function fill(root) {
    root = root || document;
    var n = nowCentral();
    within(root, '[data-order-ctl]').forEach(function (el) { var l = locOf(el); if (l) el.innerHTML = orderCtl(l, el.getAttribute('data-order-ctl')); });
    within(root, '[data-f]').forEach(function (el) { var l = locOf(el); if (l) el.textContent = field(l, el.getAttribute('data-f')); });
    within(root, '[data-href]').forEach(function (el) { var l = locOf(el); if (l) el.setAttribute('href', href(l, el.getAttribute('data-href'))); });
    within(root, '[data-status]').forEach(function (el) {
      var l = locOf(el); if (!l) return; var s = status(l);
      el.setAttribute('data-state', s.state);
      el.innerHTML = '<span class="status__dot" aria-hidden="true"></span><span><strong></strong> <span class="status__note"></span></span>';
      el.querySelector('strong').textContent = s.text;
      el.querySelector('.status__note').textContent = s.note ? '· ' + s.note : '';
    });
    within(root, '[data-today]').forEach(function (el) {
      var l = locOf(el); if (l) el.textContent = 'Today (' + DAYS[n.day] + '): ' + rangeText(l.hours[n.day]);
    });
    within(root, '[data-today-num]').forEach(function (el) {
      var g = LOCS.grapevine.hours[n.day], d = LOCS.dallas.hours[n.day], same = JSON.stringify(g) === JSON.stringify(d);
      el.textContent = hoursShort(g);
      var lab = el.parentNode.querySelector('[data-today-label]');
      if (lab) lab.textContent = 'hours today, ' + DAYS[n.day] + (same ? ', at both locations' : ' (Grapevine)');
    });
    within(root, '[data-hours-table]').forEach(function (el) {
      var l = locOf(el); if (!l) return;
      var rows = ORDER.map(function (d) {
        return '<tr' + (d === n.day ? ' class="is-today"' : '') + '><th scope="row">' + DAYS[d] + (d === n.day ? ' <span class="today-tag">today</span>' : '') + '</th><td>' + rangeText(l.hours[d]) + '</td></tr>';
      }).join('');
      el.innerHTML = '<table class="hours"><caption>Opening hours, ' + l.short + '</caption><tbody>' + rows + '</tbody></table>';
    });
    within(root, '[data-hours-list]').forEach(function (el) {
      var l = locOf(el); if (!l) return;
      el.innerHTML = groupHours(l.hours).map(function (g) { return '<li><span>' + g[0] + '</span> ' + g[1] + '</li>'; }).join('');
    });
    within(root, '[data-gift]').forEach(function (el) {
      var kind = el.getAttribute('data-gift'), url = kind === 'card' ? KK.giftCardUrl : KK.loyaltyUrl;
      if (!url) return;
      el.innerHTML = ''; var a = document.createElement('a'); a.className = 'btn btn--secondary'; a.href = url;
      a.setAttribute('data-track', kind === 'card' ? 'giftcard_click' : 'rewards_click');
      a.textContent = kind === 'card' ? 'Buy a gift card' : 'Join rewards'; el.appendChild(a);
    });
    within(root, '[data-apps]').forEach(function (el) {
      var l = locOf(el); if (!l || !l.deliveryApps) return; var names = { doordash: 'DoorDash', ubereats: 'Uber Eats', grubhub: 'Grubhub' }, links = [];
      Object.keys(names).forEach(function (k) { if (l.deliveryApps[k]) links.push('<a href="' + l.deliveryApps[k].replace(/"/g, '&quot;') + '" data-track="delivery_app_click">' + names[k] + '</a>'); });
      el.innerHTML = links.length ? 'Also on ' + links.join(' · ') : ''; el.hidden = !links.length;
    });
    within(root, '[data-g="instagram"]').forEach(function (el) { el.setAttribute('href', KK.instagram); });
    if (KK.youtube) within(root, '[data-g="youtube"]').forEach(function (el) { el.setAttribute('href', KK.youtube); });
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
      d.addEventListener('toggle', function () { if (d.open) all.forEach(function (o) { if (o !== d) o.open = false; }); });
      d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.open) { d.open = false; d.querySelector('summary').focus(); } });
    });
    document.addEventListener('click', function (e) { all.forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; }); });
    document.addEventListener('focusin', function (e) { all.forEach(function (d) { if (d.open && !d.contains(e.target)) d.open = false; }); });
  }

  /* ---------- numbered overlay index: dialog with focus trap, Esc, focus return ---------- */
  function initIndex() {
    var ov = document.querySelector('[data-index]'), btn = document.querySelector('[data-index-open]'), close = document.querySelector('[data-index-close]');
    if (!ov || !btn) return;
    var others = ['.mast', 'main', '.colo', '.mbar', '.skip-link'].map(function (s) { return document.querySelector(s); }).filter(Boolean);
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'index-label');
    var k = ov.querySelector('.index__kicker'); if (k) k.id = 'index-label';
    function focusables() { return Array.prototype.slice.call(ov.querySelectorAll('a[href], button:not([disabled])')).filter(function (el) { return el.offsetParent !== null; }); }
    function set(open, ret) {
      ov.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.documentElement.classList.toggle('index-open', open);
      others.forEach(function (el) { if (open) el.setAttribute('inert', ''); else el.removeAttribute('inert'); });
      if (open) { fill(ov); (close || focusables()[0]).focus(); }
      else if (ret !== false) btn.focus();
    }
    btn.addEventListener('click', function () { set(true); });
    if (close) close.addEventListener('click', function () { set(false); });
    ov.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); set(false); return; }
      if (e.key !== 'Tab') return;
      var f = focusables(); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    ov.querySelectorAll('.index__link').forEach(function (a) {
      a.addEventListener('click', function () { if (a.getAttribute('href').charAt(0) === '#') set(false, false); });
    });
  }

  /* ---------- copy address ---------- */
  function initCopy() {
    document.querySelectorAll('[data-copy-address]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var l = locOf(btn); if (!l) return;
        var text = KK.brand + ', ' + field(l, 'address');
        var msg = document.querySelector(btn.getAttribute('data-copy-address'));
        function done(ok) { if (msg) msg.textContent = ok ? 'Address copied.' : 'Could not copy. Address: ' + field(l, 'address'); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallback(text)); });
        else done(fallback(text));
      });
    });
    function fallback(t) {
      try { var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return ok; } catch (e) { return false; }
    }
  }

  /* ---------- data-driven numerals and signature dishes ---------- */
  function money(n) { return Number.isInteger(n) ? '$' + n : '$' + n.toFixed(2); }
  window.KKMoney = money;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function findDish(locKey, name) {
    var cats = (window.KK_MENU || {})[locKey] || [];
    for (var i = 0; i < cats.length; i++) for (var j = 0; j < cats[i].items.length; j++) {
      var it = cats[i].items[j]; if (it.n === name || it.n.indexOf(name + ' /') === 0) return { cat: cats[i], it: it };
    }
    return null;
  }
  function initNumbers() {
    var M = window.KK_MENU; if (!M) return;
    document.querySelectorAll('[data-count-dishes]').forEach(function (el) {
      var cats = M[el.getAttribute('data-count-dishes')] || [], n = 0;
      cats.forEach(function (c) { if (!c.bar && c.id !== 'drinks') n += c.items.length; });
      el.textContent = n;
    });
    document.querySelectorAll('[data-cat-count]').forEach(function (el) {
      var id = el.getAttribute('data-cat-count'), parts = [];
      ['grapevine', 'dallas'].forEach(function (k) {
        (M[k] || []).forEach(function (c) { if (c.id === id && c.items.length) parts.push(c.items.length + ' in ' + LOCS[k].short); });
      });
      el.textContent = parts.join(' · ');
    });
  }
  function initSignature() {
    var btns = document.querySelectorAll('[data-sig-loc]'); if (!btns.length || !window.KK_MENU) return;
    function show(key) {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-sig-loc') === key ? 'true' : 'false'); });
      document.querySelectorAll('[data-sig]').forEach(function (row) {
        var f = findDish(key, row.getAttribute('data-sig'));
        var q = function (s) { return row.querySelector(s); };
        if (!f) { q('[data-sig-price]').textContent = 'Not on this menu'; q('[data-sig-opts]').textContent = ''; q('[data-sig-desc]').textContent = ''; q('[data-sig-tags]').innerHTML = ''; return; }
        var it = f.it;
        q('[data-sig-kicker]').textContent = f.cat.t;
        q('[data-sig-desc]').textContent = it.d || '';
        q('[data-sig-tags]').innerHTML = it.v ? '<span class="veg">Vegetarian</span>' : '';
        if (Array.isArray(it.p)) {
          var min = Math.min.apply(null, it.p.map(function (v) { return v[1]; }));
          q('[data-sig-price]').innerHTML = '<small>from</small> ' + money(min);
          q('[data-sig-opts]').textContent = it.p.map(function (v) { return v[0] + ' ' + money(v[1]); }).join(' · ');
        } else { q('[data-sig-price]').textContent = money(it.p); q('[data-sig-opts]').textContent = ''; }
      });
      document.querySelectorAll('[data-sig-where]').forEach(function (el) { el.textContent = LOCS[key].short; });
      document.querySelectorAll('[data-sig-menu]').forEach(function (el) { el.setAttribute('href', 'menu.html?loc=' + key); });
      document.querySelectorAll('[data-sig-order]').forEach(function (el) {
        var m = el.getAttribute('data-sig-order'), conf = LOCS[key].deliveryConfirmed;
        el.setAttribute('href', m === 'delivery' ? LOCS[key].orderDeliveryUrl : LOCS[key].orderPickupUrl); el.setAttribute('data-track-loc', key); el.setAttribute('data-mode', conf ? m : 'online');
        if (m === 'delivery') el.hidden = !conf; else el.innerHTML = (conf ? 'Pickup, ' : 'Order online, ') + esc(LOCS[key].short);
      });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-sig-loc'); store.set('kk-loc', k); show(k); }); });
    var pref = store.get('kk-loc'); show(LOCS[pref] ? pref : 'grapevine');
  }

  function initTicker() {
    var btn = document.querySelector('[data-ticker-toggle]'), t = document.querySelector('[data-ticker]'); if (!btn || !t) return;
    btn.addEventListener('click', function () {
      var paused = t.classList.toggle('is-paused');
      btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      btn.querySelector('span').textContent = paused ? 'Play' : 'Pause';
    });
  }

  /* ---------- first-party click tracking (no cookies, no IDs, no third parties) ---------- */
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
      var src = a.closest('.mbar') ? 'mobile_bar' : a.closest('.mast') ? 'header' : a.closest('.index') ? 'index' : a.closest('.colo') ? 'footer' : (a.closest('[data-src]') ? a.closest('[data-src]').getAttribute('data-src') : (document.body.getAttribute('data-page') || 'page'));
      var props = { location: key || a.getAttribute('data-track-loc') || '', source: src };
      if (ev === 'order_click') props.mode = mode;
      track(ev, props);
    }, true);
  }
  function init() {
    fill(document);
    initChoosers(); initIndex(); initCopy(); initNumbers(); initSignature(); initTicker(); initTracking();
    // home: menu data is loaded after the page has painted (static Grapevine values are in the HTML until then)
    if (document.body.hasAttribute('data-needs-menu') && !window.KK_MENU) {
      var go = function () { var s = document.createElement('script'); s.src = 'menu-data.js'; s.onload = function () { initNumbers(); initSignature(); }; document.body.appendChild(s); };
      if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
    }
    var page = document.body.getAttribute('data-page-loc'); if (page && LOCS[page]) store.set('kk-loc', page);
    setInterval(function () { fill(document); }, 60000);
  }
  // run after the first frame so the page paints before the hooks are filled (static HTML is already complete)
  function later() { init(); }
  if (document.readyState === 'complete') later(); else document.addEventListener('DOMContentLoaded', later);
})();
