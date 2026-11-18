/* Order page (Late Night Bar): live summary pinned in the left rail. Reads the choices order.js marks with
   aria-pressed (it does not change order.js logic, URLs or focus) and names from config.js. */
(function () {
  'use strict';
  function start() {
    var KK = window.KK, root = document.querySelector('[data-order]'); if (!KK || !root) return;
    var MODES = { pickup: 'Pickup at the restaurant', delivery: 'Delivery', online: 'Order online' };
    function set(k, t) { var el = root.querySelector('[data-sum="' + k + '"]'); if (el && el.textContent !== t) el.textContent = t; }
    function update() {
      var lb = root.querySelector('[data-pick-loc][aria-pressed="true"]'), mb = root.querySelector('[data-pick-mode][aria-pressed="true"]');
      var l = lb && KK.locations[lb.getAttribute('data-pick-loc')];
      set('loc', l ? l.name : 'Not chosen yet');
      set('mode', mb && l ? MODES[mb.getAttribute('data-pick-mode')] : 'Not chosen yet');
      set('provider', l ? l.orderProvider + ' (' + l.short + ')' : 'The restaurant\u2019s own ordering page');
    }
    update();
    new MutationObserver(update).observe(root, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'hidden'] });
  }
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
})();
