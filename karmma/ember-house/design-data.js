/* EMBER HOUSE design data (NEW file; config.js and menu-data.js stay byte-identical to Design 1).
   coords: from the client's own Google Maps links (directionsUrl in config.js). [verify] with the client before launch.
   Used ONLY in the visitor's browser for "Find my nearest" (straight-line distance). Nothing is sent or stored.
   signatures / addons: dish NAMES only; every price is looked up in menu-data.js for the chosen location.
   glossary: menu category + dish whose OWN description (client wording, Grapevine menu) is quoted. */
window.KK_DESIGN = {
  coords: {
    grapevine: { lat: 32.9399382, lng: -97.0785316, verify: '[verify]' },
    dallas: { lat: 32.7794147, lng: -96.828361, verify: '[verify]' }
  },
  signatures: [
    { n: 'Himalayan Thakali Set', img: 'thakali-set', w: 720, h: 720, alt: 'A Himalayan Thakali Set on a brass plate: rice, lentil soup, curry, sides and pickle' },
    { n: 'Steam Momo', img: 'momo', w: 800, h: 534, alt: 'Steamed momo in a bamboo steamer with a dipping sauce' },
    { n: 'Sekuwa Set', img: 'sekuwa-set', w: 800, h: 531, alt: 'A Sekuwa Set on a steel plate: grilled meat, beaten rice, achar and sides' },
    { n: 'Butter Chicken', img: 'butter-chicken', w: 800, h: 534, alt: 'Butter chicken with a cream swirl in a copper bowl' },
    { n: 'Thukpa', img: 'thukpa', w: 800, h: 623, alt: 'A bowl of thukpa noodle soup topped with chopped vegetables and lime' },
    { n: "Karma's Delight" }
  ],
  addons: ['Samosa (3 pcs)', 'Cheese Naan', 'Mango Lassi', 'Masala Chai', 'Gulab Jamun', 'Kheer'],
  glossary: [
    { w: 'Momo', cat: 'momo', dish: null },
    { w: 'Sekuwa', cat: 'himalayan', dish: 'Sekuwa Set' },
    { w: 'Choila', cat: 'himalayan', dish: 'Choila Set' },
    { w: 'Thakali', cat: 'himalayan', dish: 'Himalayan Thakali Set' },
    { w: 'Thukpa', cat: 'rice-noodles', dish: 'Thukpa' }
  ],
  categories: [
    { id: 'momo', t: 'Momo', img: 'momo', w: 800, h: 534 },
    { id: 'himalayan', t: 'Himalayan Delights', img: 'sekuwa-set', w: 800, h: 531 },
    { id: 'tandoori', t: 'Tandoor', img: null },
    { id: 'nonveg-entrees', t: 'Curries', img: 'butter-chicken', w: 800, h: 534 },
    { id: 'veg-entrees', t: 'Vegetarian', img: null },
    { id: 'rice-noodles', t: 'Rice and noodles', img: 'chowmein', w: 800, h: 640 }
  ]
};
