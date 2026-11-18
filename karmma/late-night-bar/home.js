/* Late Night Bar 'Tonight' behaviour, shared by index, grapevine, dallas, order and catering pages.
   - pins the left rail (.split__rail) without ever hiding its content
   - live Central Time clock line
   - happy hour state per location, computed ONLY from config.js happyHour {from, to} (Dallas 16:00-19:00).
     Locations without happyHour data keep their visible placeholder. Days are not in the data, so the
     '[Happy hour days: client to confirm]' placeholder always stays next to the state. */
(function () {
  'use strict';
  function start() {
    var KK = window.KK; if (!KK) return;
    var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    function toMin(t) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
    function fmt(m) { m = m % 1440; var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'PM' : 'AM', h12 = h % 12 === 0 ? 12 : h % 12; return h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap; }
    function now() {
      try {
        var o = {}; (window.__kkFmt || (window.__kkFmt = new Intl.DateTimeFormat('en-US', { timeZone: KK.timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }))).formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
        return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday), min: ((+o.hour) % 24) * 60 + (+o.minute) };
      } catch (e) { var d = new Date(); return { day: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
    }
    function hhState(loc, n) {
      var hh = loc.happyHour; if (!hh || !hh.from || !hh.to) return null;
      var a = toMin(hh.from), b = toMin(hh.to);
      if (n.min >= a && n.min < b) return { key: 'now', text: 'Happy hour now, until ' + fmt(b) };
      if (n.min < a) return { key: 'later', text: 'Happy hour starts at ' + fmt(a) };
      return { key: 'done', text: 'Happy hour is ' + fmt(a) + ' to ' + fmt(b) };
    }
    function render() {
      var n = now();
      document.querySelectorAll('[data-clock]').forEach(function (el) { el.textContent = DAYS[n.day] + ' · ' + fmt(n.min) + ' Texas time'; });
      Object.keys(KK.locations).forEach(function (k) {
        var loc = KK.locations[k], s = hhState(loc, n);
        if (!s) return;
        document.querySelectorAll('[data-loc="' + k + '"] [data-hh-line]').forEach(function (el) {
          var badge = el.querySelector('.tn-hh__badge'), ph = el.querySelector('.ph');
          el.textContent = ''; badge.setAttribute('data-hh', s.key); badge.textContent = s.key === 'now' ? 'Happy hour now' : 'Happy hour';
          el.appendChild(badge);
          var t = document.createElement('span'); var a = toMin(loc.happyHour.from), b = toMin(loc.happyHour.to);
          t.textContent = s.key === 'now' ? 'until ' + fmt(b) : s.key === 'later' ? 'starts at ' + fmt(a) : fmt(a) + ' to ' + fmt(b);
          el.appendChild(t); if (ph) el.appendChild(ph);
        });
        document.querySelectorAll('[data-loc="' + k + '"] [data-hh-board]').forEach(function (el) {
          el.querySelector('.hhboard__dot').setAttribute('data-hh', s.key);
          el.querySelector('[data-hh-text]').textContent = s.text;
        });
      });
    }
    render();
    setInterval(function () { render(); pin(); }, 30000);
    /* sticky rail that never hides content: it scrolls with the page until its bottom meets the
       viewport bottom, then stays (top = min(header height, viewport height - rail height)). */
    var rail = document.querySelector('.split__rail'), hdr = document.querySelector('.site-header');
    function pin() {
      if (!rail) return;
      if (window.innerWidth < 1024) { rail.classList.remove('is-sticky'); rail.style.top = ''; return; }
      rail.classList.add('is-sticky');
      rail.style.top = Math.min(hdr ? hdr.offsetHeight : 64, window.innerHeight - rail.offsetHeight) + 'px';
    }
    pin(); window.addEventListener('resize', pin);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
