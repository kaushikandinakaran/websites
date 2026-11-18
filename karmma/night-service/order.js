/* NIGHT SERVICE order page (F5): 3 steps (restaurant -> how -> continue) that hand off to the location's own
   Toast or Clover page. No cart, no payment on this site. ?loc=&mode= deep links; step 1 is skipped when the kitchen
   is known; focus moves to the step heading; live "Step n of 3"; indicators are real buttons; live "Your order" summary. */
(function () {
  'use strict';
  function start() {
    var KK = window.KK, root = document.querySelector('[data-order]'); if (!KK || !root) return;
    var store = window.KKStore || { get: function () { return null; }, set: function () {} };
    var L = KK.locations, DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var state = { loc: null, mode: null, step: 1 };
    var qs = {}; try { var u = new URLSearchParams(location.search); qs.loc = u.get('loc'); qs.mode = u.get('mode'); } catch (e) { /* old browser */ }
    var remembered = store.get('kk-loc');
    if (qs.loc && L[qs.loc]) state.loc = qs.loc; else if (remembered && L[remembered]) state.loc = remembered;
    if (qs.mode === 'pickup' || qs.mode === 'delivery' || qs.mode === 'online') state.mode = qs.mode;
    function fixMode() {
      if (!state.loc) { state.mode = null; return; }
      var conf = !!L[state.loc].deliveryConfirmed;
      if (!conf && state.mode) state.mode = 'online';
      if (conf && state.mode === 'online') state.mode = null;
    }
    fixMode();
    state.step = state.loc ? (state.mode ? 3 : 2) : 1;
    root.classList.add('is-live');

    function set(sel, txt) { document.querySelectorAll('[data-o="' + sel + '"]').forEach(function (el) { el.textContent = txt; }); }
    function modeText(m) { return m === 'delivery' ? 'Delivery' : m === 'online' ? 'Order online' : m === 'pickup' ? 'Pickup at the restaurant' : 'Not chosen yet'; }
    function url() { var l = L[state.loc]; return state.mode === 'delivery' ? l.orderDeliveryUrl : l.orderPickupUrl; }

    function show(step, focus) {
      state.step = step;
      root.querySelectorAll('[data-step]').forEach(function (s) { s.hidden = +s.getAttribute('data-step') !== step; });
      root.querySelectorAll('[data-step-ind]').forEach(function (li) {
        var n = +li.getAttribute('data-step-ind'), btn = li.querySelector('button');
        if (n === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
        li.classList.toggle('is-done', n < step);
        var reach = n === 1 || (n === 2 && state.loc) || (n === 3 && state.loc && state.mode);
        btn.disabled = !reach || n === step;
      });
      var l = state.loc ? L[state.loc] : null;
      set('sum-loc', l ? l.name : 'Not chosen yet');
      set('sum-mode', l ? modeText(state.mode) : 'Not chosen yet');
      set('sum-pay', l ? l.orderProvider + ' (' + l.short + '’s ordering page)' : 'The restaurant’s own ordering page');
      if (l) {
        var st = window.KKStatus ? window.KKStatus(l) : null, n = window.KKNow ? window.KKNow() : { day: new Date().getDay() };
        set('short', l.short); set('name', l.name); set('provider', l.orderProvider); set('phone', l.phone);
        set('address', l.street + ', ' + l.city + ', ' + l.region + ' ' + l.zip);
        set('today', 'Today (' + DAYS[n.day] + '): ' + (window.KKFmtHours ? window.KKFmtHours(l.hours[n.day]) : ''));
        root.querySelectorAll('[data-o-status]').forEach(function (el) { if (st) { el.setAttribute('data-state', st.state); el.textContent = st.text + (st.note ? ' · ' + st.note : ''); } });
        var conf = !!l.deliveryConfirmed;
        root.querySelector('[data-modes]').hidden = !conf; root.querySelector('[data-online-only]').hidden = conf;
        set('changeMode', conf ? 'Change how you order' : 'Back to step 2');
        var tel = root.querySelector('[data-o-tel]'); if (tel) tel.href = 'tel:' + l.tel;
      }
      root.querySelectorAll('[data-pick-loc]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pick-loc') === state.loc ? 'true' : 'false'); });
      root.querySelectorAll('[data-pick-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pick-mode') === state.mode ? 'true' : 'false'); });
      if (step === 3 && l) {
        set('mode', modeText(state.mode));
        set('cta', 'Continue to ' + l.orderProvider);
        var go = root.querySelector('[data-o-go]'); go.href = url(); go.setAttribute('data-track-loc', state.loc); go.setAttribute('data-mode', state.mode);
        root.querySelector('[data-o-alcohol]').hidden = state.mode !== 'delivery';
      }
      try {
        var q = new URL(location.href); q.search = '';
        if (state.loc && step > 1) q.searchParams.set('loc', state.loc);
        if (state.mode && step > 2) q.searchParams.set('mode', state.mode);
        history.replaceState(null, '', q);
      } catch (e) { /* ignore */ }
      var live = root.querySelector('[data-o-live]'); if (live) live.textContent = 'Step ' + step + ' of 3';
      if (focus) { var h = root.querySelector('[data-step="' + step + '"] .ostep__title'); if (h) h.focus(); }
    }

    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-pick-loc')) { state.loc = b.getAttribute('data-pick-loc'); state.mode = null; fixMode(); show(2, true); }
      else if (b.hasAttribute('data-pick-mode')) { state.mode = b.getAttribute('data-pick-mode'); show(3, true); }
      else if (b.hasAttribute('data-go')) { show(+b.getAttribute('data-go'), true); }
    });
    document.addEventListener('kk:kitchen', function (e) { var k = e.detail && e.detail.loc; if (k && L[k] && k !== state.loc) { state.loc = k; state.mode = null; fixMode(); show(2, false); } });
    show(state.step, false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
