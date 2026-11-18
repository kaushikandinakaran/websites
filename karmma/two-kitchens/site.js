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
    within(root, '[data-hours-table]').forEach(function (el) {
      var l = locOf(el); if (!l) return; var n = nowCentral();
      var rows = ORDER.map(function (d) {
        return '<tr' + (d === n.day ? ' data-today' : '') + '><th scope="row">' + DAYS[d] + '</th><td>' + rangeText(l.hours[d]) + '</td></tr>';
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
    /* Compact nav (below 1360px): opening moves focus to the first link; Tab/Shift+Tab cycle between the links and the
       toggle only (nothing hidden under the panel can take focus); Esc, outside click or a link click closes and returns focus. */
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
      else if (!e.shiftKey && a === btn) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && a === first) { e.preventDefault(); btn.focus(); }
      else if (e.shiftKey && a === btn) { e.preventDefault(); last.focus(); }
      else if (l.indexOf(a) === -1 && a !== btn) { e.preventDefault(); first.focus(); }
    });
    document.addEventListener('click', function (e) { if (isOpen() && !nav.contains(e.target) && !btn.contains(e.target)) set(false, false); });
    window.addEventListener('resize', function () { if (isOpen() && getComputedStyle(btn).display === 'none') set(false, false); });
    links().forEach(function (a) { a.addEventListener('click', function () { set(false, false); }); });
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

  /* ---------- money + menu lookup ---------- */
  function money(n) { return Number.isInteger(n) ? '$' + n : '$' + n.toFixed(2); }
  window.KKMoney = money;
  function findDish(locKey, name) {
    var cats = (window.KK_MENU || {})[locKey] || [];
    for (var i = 0; i < cats.length; i++) for (var j = 0; j < cats[i].items.length; j++) if (cats[i].items[j].n === name || cats[i].items[j].n.indexOf(name + ' /') === 0) return cats[i].items[j];
    return null;
  }
  window.KKFindDish = findDish;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- TWO KITCHENS: the remembered location ("your kitchen") ----------
     Source of truth: ?loc= in the URL (wins and is remembered), else localStorage 'kk-loc' (try/catch via store).
     '' = no choice: both kitchens shown neutrally. [data-set-kitchen="grapevine|dallas|"] buttons change it anywhere. */
  var kitchen = '';
  function readKitchen() {
    var q = null; try { q = new URLSearchParams(location.search).get('loc'); } catch (e) { /* old browser */ }
    if (q && LOCS[q]) { store.set('kk-loc', q); return q; }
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
    renderSigs();
    var live = document.querySelector('[data-kitchen-live]');
    if (announce && live) live.textContent = kitchen ? LOCS[kitchen].short + ' is now your kitchen. Prices and buttons show ' + LOCS[kitchen].short + ' first.' : 'Showing both kitchens.';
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
      try { var u = new URL(location.href); if (u.searchParams.has('loc')) { if (k) u.searchParams.set('loc', k); else u.searchParams.delete('loc'); history.replaceState(null, '', u); } } catch (err) { /* ignore */ }
      applyKitchen(k, true);
      var d = b.closest('details'); if (d) { d.open = false; var s = d.querySelector('summary'); if (s) s.focus(); }
    });
  }

  /* signature dishes for the chosen kitchen (home); neutral = no prices, an invitation to choose */
  function renderSigs() {
    var box = document.querySelector('[data-k-sigs]'), D = window.KK_DESIGN; if (!box || !D || !window.KK_MENU) return;
    var k = kitchen, html = '';
    D.signatures.forEach(function (s, i) {
      var price = '', opts = '';
      if (k) {
        var it = findDish(k, s.n);
        if (!it) price = 'Not on this menu';
        else if (Array.isArray(it.p)) {
          price = '<small>from </small>' + money(Math.min.apply(null, it.p.map(function (v) { return v[1]; })));
          opts = it.p.map(function (v) { return esc(v[0]) + ' ' + money(v[1]); }).join(' · ');
        } else price = money(it.p);
      }
      var img = s.img ? '<div class="sig__img"><img src="photos/' + s.img + '-400.webp" srcset="photos/' + s.img + '-400.webp 400w, photos/' + s.img + '-' + s.w + '.webp ' + s.w + 'w" sizes="(min-width: 64em) 22rem, 112px" width="' + s.w + '" height="' + s.h + '" loading="lazy" decoding="async" alt="' + esc(s.alt) + '"></div>' : '<div class="sig__img sig__img--text" aria-hidden="true"><span>' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span></div>';
      html += '<li class="sig"><article>' + img + '<div class="sig__body"><p class="sig__label">' + esc(s.label) + '</p><h3 class="sig__name">' + esc(s.n) + '</h3>' +
        (k ? '<p class="sig__price">' + price + '</p>' + (opts ? '<p class="sig__opts">' + opts + '</p>' : '') : '<p class="sig__ask">Choose a kitchen to see its price</p>') + '</div></article></li>';
    });
    box.innerHTML = html;
  }

  /* hub favorites: prices of THIS hub's location only (static fallback = names only) */
  function initHubPicks() {
    document.querySelectorAll('[data-hub-picks]').forEach(function (ul) {
      var l = locOf(ul); if (!l || !window.KK_MENU) return;
      ul.querySelectorAll('li').forEach(function (li) {
        var b = li.querySelector('b'), it = b && findDish(l.key, b.textContent.trim()); if (!it || li.querySelector('span')) return;
        var s = document.createElement('span');
        s.textContent = Array.isArray(it.p) ? 'from ' + money(Math.min.apply(null, it.p.map(function (v) { return v[1]; }))) : (it.p === null ? 'Ask for price' : money(it.p));
        li.appendChild(s);
      });
    });
  }

  /* ---------- Find my nearest: geolocation ONLY on click; nothing sent, nothing stored ---------- */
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
      if (!navigator.geolocation || !D) { say('Your browser cannot share a location. Pick the kitchen you prefer above.'); return; }
      btn.disabled = true; btn.setAttribute('aria-busy', 'true'); say('Asking your browser for your location...');
      navigator.geolocation.getCurrentPosition(function (pos) {
        var me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        var d = { grapevine: miles(me, D.coords.grapevine), dallas: miles(me, D.coords.dallas) };
        var near = d.grapevine <= d.dallas ? 'grapevine' : 'dallas', far = near === 'grapevine' ? 'dallas' : 'grapevine';
        var tie = Math.abs(d.grapevine - d.dallas) < 1;
        function mi(x) { return x < 1 ? 'under 1 mi' : 'about ' + Math.round(x) + ' mi'; }
        btn.disabled = false; btn.removeAttribute('aria-busy');
        document.querySelectorAll('[data-near]').forEach(function (el) { el.removeAttribute('data-near'); });
        if (tie) { say('<span>You are about the same distance from both kitchens (Grapevine: ' + mi(d.grapevine) + ', Dallas: ' + mi(d.dallas) + ' in a straight line). Pick the one you prefer above; your location stays in your browser.</span>'); return; }
        var half = document.querySelector('.gate__half[data-loc="' + near + '"]'); if (half) half.setAttribute('data-near', '');
        say('<span><strong>' + LOCS[near].short + '</strong> looks closer: ' + mi(d[near]) + ' in a straight line (' + LOCS[far].short + ': ' + mi(d[far]) + '). The choice is yours; your location stays in your browser.</span> ' +
          '<button class="btn btn--sm btn--primary" type="button" data-set-kitchen="' + near + '">Make ' + LOCS[near].short + ' my kitchen</button>');
      }, function (err) {
        btn.disabled = false; btn.removeAttribute('aria-busy');
        say(err && err.code === 1 ? 'No problem: your location was not shared. Pick the kitchen you prefer above.' : 'We could not get your location just now. Pick the kitchen you prefer above.');
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 });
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
      var src = a.closest('.mbar') ? 'mobile_bar' : a.closest('.hdr') ? 'header' : a.closest('.ftr') ? 'footer' : (a.closest('[data-src]') ? a.closest('[data-src]').getAttribute('data-src') : (document.body.getAttribute('data-page') || 'page'));
      var props = { location: key || a.getAttribute('data-track-loc') || '', source: src };
      if (ev === 'order_click') props.mode = mode;
      track(ev, props);
    }, true);
  }
  /* real header height for sticky offsets (header can change height; never assume 64px) */
  function initHeaderVar() {
    var h = document.querySelector('.hdr'); if (!h) return;
    function set() { document.documentElement.style.setProperty('--hdr-h', Math.round(h.getBoundingClientRect().height) + 'px'); }
    set(); window.addEventListener('resize', set);
    if (window.ResizeObserver) new ResizeObserver(set).observe(h);
  }
  function init() {
    initHeaderVar();
    fill(document);
    initChoosers(); initNav(); initCopy(); initKitchen(); initNearest(); initHubPicks(); initTracking();
    // a visit to a location page remembers that location for the menu
    // viewing a location page does NOT change the saved kitchen; only an explicit choice does
    // refresh open-now status every minute
    setInterval(function () { fill(document); }, 60000);
  }
  if (document.readyState === 'complete') init(); else document.addEventListener('DOMContentLoaded', init);
})();
