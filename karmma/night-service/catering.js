/* Catering and events inquiry: live validation, then opens the visitor's email app (mailto:). No backend. */
(function () {
  'use strict';
  function start() {
    var KK = window.KK, form = document.getElementById('inquiry-form'); if (!form || !KK) return;
    // The email form is offered ONLY when config.js has a real address; until then calling is the way to book.
    var wrap = document.querySelector('[data-email-form]');
    if (!KK.email) return;
    if (wrap) wrap.hidden = false;
    var summary = form.querySelector('[data-error-summary]'), status = form.querySelector('[data-form-status]');
    var date = form.querySelector('#e-date');
    var today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    date.min = today.toISOString().slice(0, 10);
    try { var q = new URLSearchParams(location.search).get('loc'); if (q && KK.locations[q]) form.querySelector('#e-loc').value = q; } catch (e) { /* ignore */ }

    var rules = {
      name: function (v) { return v.trim().length >= 2 ? '' : 'Enter your name.'; },
      phone: function (v) { return v.replace(/\D/g, '').length >= 10 ? '' : 'Enter a phone number with at least 10 digits.'; },
      email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter an email address like name@example.com.'; },
      location: function (v) { return v ? '' : 'Choose Grapevine or Dallas.'; },
      date: function (v) { if (!v) return 'Choose the event date.'; return v < date.min ? 'Choose a date from today onwards.' : ''; },
      guests: function (v) { var n = Number(v); return v && n >= 1 && n <= 1000 && Math.floor(n) === n ? '' : 'Enter the number of guests (1 to 1000).'; }
    };
    var touched = {};
    function check(input) {
      var rule = rules[input.name]; if (!rule) return '';
      var msg = rule(input.value), err = document.getElementById(input.id + '-err');
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
      if (err) err.textContent = msg;
      return msg;
    }
    Object.keys(rules).forEach(function (name) {
      var input = form.elements[name];
      input.addEventListener('blur', function () { touched[name] = true; check(input); });
      input.addEventListener('input', function () { if (touched[name]) check(input); });
      input.addEventListener('change', function () { touched[name] = true; check(input); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var errors = [];
      Object.keys(rules).forEach(function (name) { touched[name] = true; var input = form.elements[name], m = check(input); if (m) errors.push([input.id, m]); });
      if (errors.length) {
        summary.innerHTML = '<p><strong>Please fix ' + (errors.length === 1 ? 'this' : 'these ' + errors.length) + ':</strong></p><ul>' +
          errors.map(function (x) { return '<li><a href="#' + x[0] + '">' + x[1] + '</a></li>'; }).join('') + '</ul>';
        summary.hidden = false; summary.focus(); status.hidden = true;
        summary.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function (ev) { ev.preventDefault(); document.getElementById(a.getAttribute('href').slice(1)).focus(); }); });
        return;
      }
      summary.hidden = true;
      var f = form.elements, loc = KK.locations[f.location.value];
      var subject = 'Event inquiry: ' + loc.short + ', ' + f.date.value + ', ' + f.guests.value + ' guests';
      var body = ['Name: ' + f.name.value.trim(), 'Phone: ' + f.phone.value.trim(), 'Email: ' + f.email.value.trim(), 'Location: ' + loc.name,
        'Event date: ' + f.date.value, 'Guests: ' + f.guests.value, '', 'Notes:', f.notes.value.trim() || '-'].join('\r\n');
      var href = 'mailto:' + KK.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      status.hidden = false;
      status.textContent = 'Your email app should open now, addressed to ' + KK.email + ' with your details filled in. Nothing is sent until you press send there. If it did not open, please call ' +
        KK.locations.grapevine.phone + ' (Grapevine) or ' + KK.locations.dallas.phone + ' (Dallas).';
      window.location.href = href;
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
