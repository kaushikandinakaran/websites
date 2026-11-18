/* Feast Table: 'service times' day cards. [data-hours-cards] inside [data-loc] is rebuilt from config.js (window.KK)
   and today's card is marked (Central Time). The HTML holds the same hours as a no-JavaScript fallback. */
(function () {
  'use strict';
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], ORDER = [1, 2, 3, 4, 5, 6, 0];
  function fmt(hhmm) {
    var p = hhmm.split(':'), m = ((+p[0]) * 60 + (+p[1])) % 1440, h = Math.floor(m / 60), mm = m % 60;
    return (h % 12 === 0 ? 12 : h % 12) + ':' + (mm < 10 ? '0' : '') + mm + ' ' + (h >= 12 ? 'PM' : 'AM');
  }
  function today(tz) {
    try { return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short' }).format(new Date())); }
    catch (e) { return new Date().getDay(); }
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function run() {
    var KK = window.KK; if (!KK) return;
    var t = today(KK.timeZone);
    document.querySelectorAll('[data-hours-cards]').forEach(function (el) {
      var s = el.closest('[data-loc]'), l = s && KK.locations[s.getAttribute('data-loc')]; if (!l) return;
      el.innerHTML = ORDER.map(function (d) {
        var r = l.hours[d], now = d === t;
        var time = r ? '<span class="service__open">' + fmt(r[0]) + '</span> <span class="service__to">to</span> <span class="service__close">' + fmt(r[1]) + '</span>' : '<span class="service__open">Closed</span>';
        return '<li class="service__day"' + (now ? ' data-now' : '') + '><span class="service__name">' + esc(DAYS[d]) + (now ? ' <span class="service__now">(today)</span>' : '') + '</span><span class="service__time">' + time + '</span></li>';
      }).join('');
    });
  }
  /* Feast cards (home): kicker and description come ONLY from the selected location's menu data; a location
     without a description shows none (never borrows the other location's wording). */
  function findItem(cats, name) {
    for (var i = 0; i < cats.length; i++) for (var j = 0; j < cats[i].items.length; j++) {
      var it = cats[i].items[j]; if (it.n === name || it.n.indexOf(name + ' /') === 0) return { it: it, cat: cats[i].t };
    }
    return null;
  }
  function feasts() {
    var btn = document.querySelector('[data-sig-loc][aria-pressed="true"]'), M = window.KK_MENU; if (!btn || !M) return;
    var cats = M[btn.getAttribute('data-sig-loc')] || [];
    document.querySelectorAll('[data-sig]').forEach(function (card) {
      var f = findItem(cats, card.getAttribute('data-sig')), d = card.querySelector('.feast__desc'), k = card.querySelector('.feast__kicker');
      if (d) { if (f && f.it.d) { d.textContent = f.it.d; d.hidden = false; } else { d.textContent = ''; d.hidden = true; } }
      if (k && f) k.textContent = f.cat;
    });
  }
  function init() {
    run(); setInterval(run, 60000);
    document.querySelectorAll('[data-sig-loc]').forEach(function (b) { b.addEventListener('click', function () { setTimeout(feasts, 0); }); });
    setTimeout(feasts, 0);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
