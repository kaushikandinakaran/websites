/* EMBER HOUSE order slip (F5): restaurant -> how -> continue, handing off to the restaurant's own Toast/Clover page.
   No cart, no payment here. ?loc=&mode= deep links; step 1 is skipped when the kitchen is known (?loc= or the
   remembered kitchen). Focus moves to each step heading; "Step n of 3" is announced; the live summary updates. */
(function () {
  'use strict';
  function start() {
    var KK = window.KK, root = document.querySelector('[data-order]'); if (!KK || !root) return;
    var L = KK.locations, DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var sum = document.querySelector('[data-osum]');
    var st = { loc: null, mode: null, step: 1 };
    var qs = {}; try { var u = new URLSearchParams(location.search); qs.loc = u.get('loc'); qs.mode = u.get('mode'); } catch (e) { /* old */ }
    var known = window.KKKitchen ? window.KKKitchen() : '';
    if (qs.loc && L[qs.loc]) st.loc = qs.loc; else if (known && L[known]) st.loc = known;
    if (st.loc && (qs.mode === 'pickup' || qs.mode === 'delivery' || qs.mode === 'online')) st.mode = qs.mode;
    function fixMode() {
      if (!st.loc || !st.mode) return;
      var conf = !!L[st.loc].deliveryConfirmed;
      if (!conf) st.mode = 'online'; else if (st.mode === 'online') st.mode = null;
    }
    fixMode();
    st.step = st.loc ? (st.mode ? 3 : 2) : 1;
    function set(k, t) { document.querySelectorAll('[data-o="' + k + '"]').forEach(function (el) { el.textContent = t; }); }
    function modeText(m) { return m === 'delivery' ? 'Delivery' : m === 'online' ? 'Order online' : m === 'pickup' ? 'Pickup at the restaurant' : 'Not chosen yet'; }
    function show(step, focus) {
      if (step >= 2 && !st.loc) step = 1; if (step === 3 && !st.mode) step = 2;
      st.step = step;
      root.querySelectorAll('[data-step]').forEach(function (s) { s.hidden = +s.getAttribute('data-step') !== step; });
      root.querySelectorAll('[data-step-ind]').forEach(function (li) {
        var n = +li.getAttribute('data-step-ind'), b = li.querySelector('button'), t = b.querySelector('.osteps__t').textContent;
        if (n === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
        li.classList.toggle('is-done', n < step);
        var reach = n === 1 || (n === 2 && st.loc) || (n === 3 && st.loc && st.mode);
        b.disabled = !reach || n === step;
        b.setAttribute('aria-label', 'Step ' + n + ' of 3: ' + t + (n < step ? ', done, go back' : n === step ? ', current' : ''));
      });
      var l = st.loc ? L[st.loc] : null;
      if (l) {
        var n = window.KKNow ? window.KKNow() : { day: new Date().getDay() }, s = window.KKStatus ? window.KKStatus(l) : null;
        set('short', l.short); set('name', l.name); set('address', l.street + ', ' + l.city + ', ' + l.region + ' ' + l.zip); set('phone', l.phone); set('provider', l.orderProvider);
        set('today', 'Today (' + DAYS[n.day] + '): ' + (window.KKFmtHours ? window.KKFmtHours(l.hours[n.day]) : ''));
        var so = root.querySelector('[data-o-status]'); if (so && s) { so.setAttribute('data-state', s.state); so.textContent = s.text + (s.note ? ' · ' + s.note : ''); }
        var tel = root.querySelector('[data-o-tel]'); if (tel) tel.href = 'tel:' + l.tel;
        var conf = !!l.deliveryConfirmed;
        root.querySelector('[data-modes]').hidden = !conf; root.querySelector('[data-online-only]').hidden = conf;
      }
      root.querySelectorAll('[data-pick-loc]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pick-loc') === st.loc ? 'true' : 'false'); });
      root.querySelectorAll('[data-pick-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pick-mode') === st.mode ? 'true' : 'false'); });
      if (step === 3 && l) {
        set('mode', modeText(st.mode)); set('cta', 'Continue to ' + l.orderProvider);
        var go = root.querySelector('[data-o-go]'); go.href = st.mode === 'delivery' ? l.orderDeliveryUrl : l.orderPickupUrl; go.setAttribute('data-track-loc', st.loc); go.setAttribute('data-mode', st.mode);
        root.querySelector('[data-o="alcohol"]').hidden = st.mode !== 'delivery';
      }
      /* live "Your order" summary */
      if (sum) {
        sum.querySelector('[data-sum="loc"]').textContent = l ? l.name : 'Not chosen yet';
        sum.querySelector('[data-sum="mode"]').textContent = l && st.mode ? modeText(st.mode) : 'Not chosen yet';
        sum.querySelector('[data-sum="pay"]').textContent = l ? l.short + '’s ' + l.orderProvider + ' page' : 'The restaurant’s ordering page';
      }
      try { var q = new URL(location.href); q.search = ''; if (st.loc && step > 1) q.searchParams.set('loc', st.loc); if (st.mode && step > 2) q.searchParams.set('mode', st.mode); history.replaceState(null, '', q); } catch (e) { /* ignore */ }
      var live = root.querySelector('[data-o-live]'); if (live) live.textContent = 'Step ' + step + ' of 3';
      if (focus) { var h = root.querySelector('[data-step="' + step + '"] .ostep__h'); if (h) h.focus(); }
    }
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-pick-loc')) { st.loc = b.getAttribute('data-pick-loc'); st.mode = null; show(2, true); }
      else if (b.hasAttribute('data-pick-mode')) { st.mode = b.getAttribute('data-pick-mode'); show(3, true); }
      else if (b.hasAttribute('data-go')) show(+b.getAttribute('data-go'), true);
    });
    show(st.step, false);
  }
  if (document.readyState !== 'loading') start(); else document.addEventListener('DOMContentLoaded', start);
})();
