/* Order page (Tandoor Fire layout: giant-numeral steps 01 Restaurant, 02 Pickup or delivery, 03 Continue): 3-step guide (location -> pickup or delivery -> review) that hands off to the location's
   own Toast or Clover ordering page. No cart, no payment on this site.
   Preselect with ?loc=dallas&mode=delivery; remembered in localStorage (try/catch via KKStore). */
(function () {
  'use strict';
  function start() {
    var KK = window.KK, root = document.querySelector('[data-order]'); if (!KK || !root) return;
    var store = window.KKStore || { get: function () { return null; }, set: function () {} };
    var L = KK.locations, DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var state = { loc: null, mode: null, step: 1 };
    var qs = {}; try { var u = new URLSearchParams(location.search); qs.loc = u.get('loc'); qs.mode = u.get('mode'); } catch (e) { /* old browser */ }
    var remembered = store.get('kk-loc'), rememberedMode = store.get('kk-mode');
    if (qs.loc && L[qs.loc]) state.loc = qs.loc;
    else if (!qs.loc && remembered && L[remembered]) { state.loc = remembered; if (rememberedMode === 'pickup' || rememberedMode === 'delivery' || rememberedMode === 'online') state.mode = rememberedMode; }
    if (qs.mode === 'pickup' || qs.mode === 'delivery' || qs.mode === 'online') state.mode = qs.mode;
    else if (qs.loc) state.mode = null;
    if (qs.loc && L[qs.loc]) store.set('kk-loc', qs.loc);
    if (qs.mode === 'pickup' || qs.mode === 'delivery') store.set('kk-mode', qs.mode);
    // a location without confirmed delivery has one plain 'online' order mode
    function fixMode() { if (state.loc && !L[state.loc].deliveryConfirmed && state.mode) state.mode = 'online'; if (state.loc && L[state.loc].deliveryConfirmed && state.mode === 'online') state.mode = null; }
    fixMode();
    state.step = state.loc ? (state.mode ? 3 : 2) : 1;

    function $(sel) { return root.querySelector(sel); }
    function set(sel, txt) { root.querySelectorAll('[data-o="' + sel + '"]').forEach(function (el) { el.textContent = txt; }); }
    function url() { var l = L[state.loc]; return state.mode === 'delivery' ? l.orderDeliveryUrl : l.orderPickupUrl; }

    function show(step, focus) {
      state.step = step;
      root.querySelectorAll('[data-step]').forEach(function (s) { s.hidden = +s.getAttribute('data-step') !== step; });
      root.querySelectorAll('[data-step-ind]').forEach(function (li) {
        var n = +li.getAttribute('data-step-ind'), btn = li.querySelector('button');
        if (n === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
        li.classList.toggle('is-done', n < step);
        if (btn) { btn.disabled = n >= step; btn.setAttribute('aria-label', (n < step ? 'Go back to step ' : 'Step ') + n + ': ' + btn.textContent.replace(/^\s*\d+\s*/, '')); }
      });
      if (state.loc) {
        var l = L[state.loc], n = (window.KKStatus ? window.KKStatus(l) : null);
        set('short', l.short); set('name', l.name);
        set('address', l.street + ', ' + l.city + ', ' + l.region + ' ' + l.zip); set('phone', l.phone); set('provider', l.orderProvider);
        var day = new Date().getDay(); try { day = DAYS.indexOf(new Intl.DateTimeFormat('en-US', { timeZone: KK.timeZone, weekday: 'long' }).format(new Date())); } catch (e) { /* fallback */ }
        set('today', (window.KKFmtHours ? window.KKFmtHours(l.hours[day]) : ''));
        var st = root.querySelector('[data-o-status]'); if (st && n) { st.setAttribute('data-state', n.state); st.textContent = n.text + (n.note ? ' · ' + n.note : ''); }
        var conf = !!l.deliveryConfirmed;
        root.querySelector('[data-modes]').hidden = !conf; root.querySelector('[data-online-only]').hidden = conf;
        set('step2title', conf ? 'Pickup or delivery from ' + l.short + '?' : 'Order online from ' + l.short + ' on ' + l.orderProvider);
        set('changeMode', conf ? 'Change pickup or delivery' : 'Back to step 2');
      }
      root.querySelectorAll('[data-pick-loc]').forEach(function (b) { var k = b.getAttribute('data-pick-loc'); b.setAttribute('aria-pressed', k === state.loc ? 'true' : 'false'); });
      root.querySelectorAll('[data-pick-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-pick-mode') === state.mode ? 'true' : 'false'); });
      if (step === 3) {
        set('mode', state.mode === 'delivery' ? 'Delivery' : state.mode === 'online' ? 'Order online' : 'Pickup at the restaurant');
        set('cta', 'Continue to ' + L[state.loc].orderProvider);
        var go = root.querySelector('[data-o-go]'); go.href = url(); go.setAttribute('data-track-loc', state.loc); go.setAttribute('data-mode', state.mode);
        root.querySelector('[data-o="alcohol"]').hidden = state.mode !== 'delivery';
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
      if (b.hasAttribute('data-pick-loc')) { state.loc = b.getAttribute('data-pick-loc'); store.set('kk-loc', state.loc); state.mode = null; show(2, true); }
      else if (b.hasAttribute('data-pick-mode')) { state.mode = b.getAttribute('data-pick-mode'); store.set('kk-mode', state.mode); show(3, true); }
      else if (b.hasAttribute('data-go')) { show(+b.getAttribute('data-go'), true); }
    });
    show(state.step, false);
  }
  if (document.readyState === 'complete') start(); else document.addEventListener('DOMContentLoaded', start);
})();
