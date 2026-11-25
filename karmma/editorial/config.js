/* Karmma & Kocktails: the ONE place for business details.
   Every page reads names, addresses, phones, hours and links from here (data-* hooks in site.js).
   To switch Dallas from Clover to Toast: edit the ONE line `order: [link, provider]` under dallas.
   Hours: one entry per weekday, index 0 = Sunday. Times are 24h "HH:MM"; a close time past midnight is written
   as 24:00 (midnight) or 26:00 (2 AM the next day). All times are Central Time (America/Chicago).
   NOTE: the JSON-LD blocks in index.html, grapevine.html and dallas.html, sitemap.xml and the no-JavaScript fallback
   text in the HTML repeat some of these values; update them too when a detail changes. */
window.KK = {
  brand: 'Karmma & Kocktails',
  alternateName: 'Karma & Kocktails',   // the Google listings use this spelling; keep both findable
  tagline: 'Nepali & Indian Restaurant & Bar',
  instagram: 'https://www.instagram.com/karmma_and_kocktails/',
  youtube: 'https://www.youtube.com/@karmmakocktails',   // linked from both Instagram bios; channel checked 2026-11-25
  email: '',                       // [email: client to supply] e.g. 'hello@example.com'
  timeZone: 'America/Chicago',
  analytics: { endpoint: '' },
  giftCardUrl: '',                 // '' = shows [Gift card link: client to supply]; set = plain 'Buy a gift card' link
  loyaltyUrl: '',                  // '' = shows [Rewards signup link: client to supply]; set = plain 'Join rewards' link     // optional first-party endpoint for click events (see TRACKING.md); '' = nothing is sent anywhere
  menuPdf: {
    grapevine: 'https://www.karmmankocktails.com/assets/menus/grapevine-menu.pdf',
    dallas: 'https://www.karmmankocktails.com/assets/menus/dallas-menu.pdf'
  },
  locations: {
    grapevine: {
      key: 'grapevine',
      name: 'Karmma & Kocktails Grapevine',
      short: 'Grapevine',
      area: 'Main Street, Grapevine',
      street: '120 S Main St, Suite 50',
      city: 'Grapevine', region: 'TX', zip: '76051',
      phone: '(682) 223-1123',
      tel: '+16822231123',
      // pickup = the existing takeout link; delivery = the same Toast page WITHOUT diningOption (the guest picks delivery there).
      // deliveryParam: leave '' until the client has tested e.g. 'diningOption=delivery' on Toast; it is then appended to the delivery link.
      order: { pickup: 'https://order.toasttab.com/online/teatro-karma-kocktails-120-s-main-st-suite-50?diningOption=takeout', delivery: 'https://order.toasttab.com/online/teatro-karma-kocktails-120-s-main-st-suite-50', provider: 'Toast', deliveryParam: '' },
      deliveryConfirmed: true,         // Toast delivery is part of Grapevine's Toast ordering
      deliveryApps: { doordash: '', ubereats: '', grubhub: '' }, // empty = nothing is shown
      reserveUrl: 'https://www.google.com/maps/reserve/v/dine/c/d2eosVQaoB0?hl=en-US',
      directionsUrl: 'https://maps.app.goo.gl/uTUKaAPoKi7F6Hhk7',
      instagram: 'https://www.instagram.com/karmma_and_kocktails/',
      instagramHandle: '@karmma_and_kocktails',
      page: 'grapevine.html',
      hours: [
        ['12:00', '24:00'], // Sun
        ['11:00', '24:00'], // Mon
        ['11:00', '24:00'], // Tue
        ['11:00', '24:00'], // Wed
        ['11:00', '24:00'], // Thu
        ['11:00', '26:00'], // Fri
        ['11:00', '26:00']  // Sat
      ],
      happyHour: null                  // Grapevine has a happy hour: [Grapevine happy hour times and menu: client to supply]
    },
    dallas: {
      key: 'dallas',
      name: 'Karmma & Kocktails Dallas',
      short: 'Dallas',
      area: 'Trinity Groves, West Dallas',
      street: '3011 Gulden Ln, Unit 102',
      city: 'Dallas', region: 'TX', zip: '75212',
      phone: '(469) 722-1100',
      tel: '+14697221100',
      // Dallas is moving to Toast. To switch, replace the ONE `order:` line below with:
      //   order: { pickup: '<Dallas Toast link>?diningOption=takeout', delivery: '<Dallas Toast link>', provider: 'Toast', deliveryParam: '' },
      // Until then both pickup and delivery go to the Clover page (Dallas delivery on Clover: client to confirm).
      order: { pickup: 'https://karmmaandkocktails.cloveronline.com', delivery: 'https://karmmaandkocktails.cloveronline.com', provider: 'Clover', deliveryParam: '' },
      deliveryConfirmed: false,        // ONE-LINE SWITCH: set true when Dallas moves to Toast (or the client confirms Clover delivery).
                                       // While false, Dallas shows one plain 'Order online' button and no delivery wording.
      deliveryApps: { doordash: '', ubereats: '', grubhub: '' },
      reserveUrl: 'https://www.google.com/maps/reserve/v/dine/c/3GkXYd-I7G0?hl=en-US',
      directionsUrl: 'https://maps.app.goo.gl/ALyZLgiMujUwfLEb9',
      instagram: 'https://www.instagram.com/karma_kocktails_dallas/',   // printed on the Dallas menu; verified 2026-11-25 (profile bio phone matches)
      instagramHandle: '@karma_kocktails_dallas', instagramVerify: false,
      facebookName: 'Karma & Kocktails Dallas', facebook: '',         // as printed; no confirmed page: [Facebook link: client to supply]
      page: 'dallas.html',
      hours: [
        ['12:00', '24:00'],
        ['11:00', '24:00'],
        ['11:00', '24:00'],
        ['11:00', '24:00'],
        ['11:00', '24:00'],
        ['11:00', '26:00'],
        ['11:00', '26:00']
      ],
      happyHour: { from: '16:00', to: '19:00', label: '4 PM to 7 PM' }
    }
  }
};
(function () { var L = window.KK.locations; Object.keys(L).forEach(function (k) {
  var o = L[k].order, d = o.delivery;
  if (o.deliveryParam) d += (d.indexOf('?') === -1 ? '?' : '&') + o.deliveryParam;
  L[k].orderPickupUrl = o.pickup; L[k].orderDeliveryUrl = d; L[k].orderUrl = o.pickup; L[k].orderProvider = o.provider;
}); })();
