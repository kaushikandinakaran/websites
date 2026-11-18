/* TWO KITCHENS design data (NEW file; config.js and menu-data.js stay byte-identical to Design 1).
   coords: taken from the client's own Google Maps links (directionsUrl in config.js). [verify] with the client before launch.
   They are used ONLY in the visitor's browser for "Find my nearest" (straight-line distance). Nothing is sent or stored.
   signatures: dish names looked up in menu-data.js per location; prices always come from the chosen location's menu. */
window.KK_DESIGN = {
  coords: {
    grapevine: { lat: 32.9399382, lng: -97.0785316, verify: '[verify]' },
    dallas: { lat: 32.7794147, lng: -96.828361, verify: '[verify]' }
  },
  signatures: [
    { n: 'Himalayan Thakali Set', label: 'Himalayan Delights', img: 'thakali-set', w: 720, h: 720, alt: 'A Himalayan Thakali Set on a brass plate: rice, lentil soup, curry, sides and pickle' },
    { n: 'Steam Momo', label: 'Momo', img: 'momo', w: 800, h: 534, alt: 'Steamed momo in a bamboo steamer with a dipping sauce' },
    { n: 'Sekuwa Set', label: 'Himalayan Delights', img: 'sekuwa-set', w: 800, h: 531, alt: 'A Sekuwa Set on a steel plate: grilled meat, beaten rice, achar and sides' },
    { n: 'Butter Chicken', label: 'Curry', img: 'butter-chicken', w: 800, h: 534, alt: 'Butter chicken with a cream swirl in a copper bowl' },
    { n: 'Thukpa', label: 'Noodles', img: 'thukpa', w: 800, h: 623, alt: 'A bowl of thukpa noodle soup topped with chopped vegetables and lime' },
    { n: "Karma's Delight", label: 'From the tandoor' }
  ]
};
