/* NIGHT SERVICE (Design 8) design data. NEW file: config.js and menu-data.js stay byte-identical to Design 1.
   coords: from the client's own Google Maps links (directionsUrl in config.js). [verify] with the client before launch.
   Used ONLY in the visitor's browser for "Find my nearest" (straight-line distance). Nothing is sent or stored.
   Every name below is looked up in menu-data.js per location; prices ALWAYS come from that location's menu.
   A name missing from a location's menu shows "Not on this menu" (never a borrowed price). */
window.KK_DESIGN = {
  coords: {
    grapevine: { lat: 32.9399382, lng: -97.0785316, verify: '[verify]' },
    dallas: { lat: 32.7794147, lng: -96.828361, verify: '[verify]' }
  },
  signatures: [
    { n: 'Himalayan Thakali Set', label: 'Himalayan Delights', cat: 'himalayan', img: 'thakali-set', w: 720, h: 720, alt: 'A Himalayan Thakali Set on a brass plate: rice, lentil soup, curry, sides and pickle' },
    { n: 'Steam Momo', label: 'Momo', cat: 'momo', img: 'momo', w: 800, h: 534, alt: 'Steamed momo in a bamboo steamer with a dipping sauce' },
    { n: 'Sekuwa Set', label: 'Himalayan Delights', cat: 'himalayan', img: 'sekuwa-set', w: 800, h: 531, alt: 'A Sekuwa Set on a steel plate: grilled meat, beaten rice, achar and sides' },
    { n: 'Butter Chicken', label: 'Curry', cat: 'nonveg-entrees', img: 'butter-chicken', w: 800, h: 534, alt: 'Butter chicken with a cream swirl in a copper bowl' },
    { n: 'Thukpa', label: 'Noodles', cat: 'rice-noodles', img: 'thukpa', w: 800, h: 623, alt: 'A bowl of thukpa noodle soup topped with chopped vegetables and lime' },
    { n: "Karma's Delight", label: 'Specials', cat: 'specials' }
  ],
  /* "Add to the table": single items from the menus, data prices only (no bundles, no invented deals) */
  addons: ['Naan Basket', 'Cheese Naan', 'Papadam', 'Mango Lassi', 'Masala Chai', 'Gulab Jamun'],
  /* category cards on the home page: [menu category id, label, photo key or ''] ; counts computed per location at runtime */
  cats: [
    ['momo', 'Momo', 'momo'], ['himalayan', 'Himalayan Delights', 'thakali-set'], ['tandoori', 'Tandoor and grill', 'sekuwa-set'],
    ['veg-entrees', 'Vegetarian entrées', ''], ['nonveg-entrees', 'Curries and mains', 'butter-chicken'], ['rice-noodles', 'Rice and noodles', 'chowmein'],
    ['breads', 'Naan and breads', ''], ['desserts', 'Desserts', 'desserts']
  ],
  /* ticker: real dish names from both menus */
  ticker: ['Steam Momo', 'Jhol Momo', 'Himalayan Thakali Set', 'Sekuwa Set', 'Choila Set', 'Thukpa', 'Butter Chicken', 'Chicken 65', 'Gobi Manchurian', 'Samosa Chaat', "Karma's Delight", 'Biryani', 'Pani Puri', 'Kheer', 'Mango Lassi']
};
