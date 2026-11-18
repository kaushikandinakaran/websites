/* Karmma & Kocktails menus, per location. Dallas martini, cocktail and happy-hour descriptions come from the printed Dallas menu photos (source-pdfs/dallas-menu-p5..p7).
   Source: the client's current website and menu PDFs (Nov 2026).
   Prices: confirm with client before launch. Only tag used: v = Vegetarian (the client's own tag).
   Item: { n: name, p: price (number) OR [[label, price], ...] for variants OR null ("ask for price"),
           d: short description (client's wording), v: true if the client tags it Vegetarian, img: photo key } */
(function () {
  var I = function (n, p, d, v, img) { var o = { n: n, p: p }; if (d) o.d = d; if (v) o.v = true; if (img) o.img = img; return o; };

  var grapevine = [
    { id: 'veg-appetizers', t: 'Vegetarian Appetizers', items: [
      I('Vegetable Pakora', 10.99, 'Crispy vegetable fritters.', 1),
      I("Karma's Spicy Potatoes", 12.99, "Potato cubes stir-fried with the kitchen's spice blend.", 1),
      I('Samosa (3 pcs)', 10.99, '', 1, 'samosa'),
      I('Balsamic Sprouts', 12.99, 'Crispy roasted brussels sprouts with a glazed balsamic sauce.', 1),
      I('Baby Corn Chilli', 13.99, '', 1),
      I('Paneer Chilli', 15.99, '', 1),
      I('Gobi Manchurian', 14.99, 'Crispy cauliflower in a spicy Indo-Chinese garlic-soy sauce.', 1),
      I('Chips Chilli', 12.99, '', 1),
      I('Fries', [['Regular', 7.99], ['Masala', 9.99]], '', 1),
      I('Papadam', [['Plain', 1.99], ['Masala', 4.99]], '', 1)
    ]},
    { id: 'nonveg-appetizers', t: 'Non-Vegetarian Appetizers', items: [
      I('Chicken Lollipop (5 pcs)', [['Dry', 15.99], ['Gravy', 17.99]]),
      I('Dynamite Chicken', 14.99),
      I('Chicken Chilli', 14.99),
      I('Chicken 65', 14.99, 'In a yogurt-based sauce.', 0, 'chicken-65'),
      I('Mustang Chicken', 14.99, 'With Himalayan pepper.'),
      I('Sambal Lamb', 17.99),
      I('Shrimp Chilli', 17.99, '', 0, 'shrimp-chilli')
    ]},
    { id: 'chaat', t: 'Chaat & Munchies', items: [
      I('Samosa Chaat', 10.99, '', 1),
      I('Dahi Puri', 9.99, '', 1),
      I('Pani Puri', 9.99, '', 1),
      I('Chatpate', 7.99, '', 1)
    ]},
    { id: 'himalayan', t: 'Himalayan Delights', items: [
      I('Himalayan Thakali Set', [['Chicken', 24.99], ['Lamb', 24.99], ['Goat', 26.99], ['Vegetable', 24.99], ['Shrimp', 26.99]], 'Rice, lentil soup, curry, seasonal vegetables or protein, and pickle.', 0, 'thakali-set'),
      I('Sekuwa Set', [['Chicken', 19.99], ['Lamb', 21.99]], 'Spice-marinated meat grilled over an open flame, with beaten rice, achar and Nepali sides.', 0, 'sekuwa-set'),
      I('Choila Set', [['Chicken', 19.99], ['Lamb', 21.99]], 'Smoked, spiced meat with mustard oil, garlic and chilli, with beaten rice and pickle.')
    ]},
    { id: 'momo', t: 'Momo (Dumplings)', note: 'Chicken or vegetable.', items: [
      I('Steam Momo', 14.99, '', 0, 'momo'),
      I('Jhol Momo', 15.99),
      I('Fried Momo', 14.99),
      I('Chilli Momo', 16.99),
      I('Momo 555', 16.99),
      I('Choila Momo', 16.99),
      I('Butter/Tikka Momo', 16.99)
    ]},
    { id: 'specials', t: "Karma's Specials", items: [
      I('Jhatka Chicken', 14.99),
      I("Karma's Delight", 24.99, 'Tandoor platter: chicken tikka, lamb, shrimp and fish.'),
      I("Chef's Special Fried Rice", 16.99, 'Chicken, mutton, shrimp and vegetables.')
    ]},
    { id: 'tandoori', t: 'Tandoori & Sekuwa', items: [
      I('Chicken Tandoori', 21.99),
      I('Paneer Kebab', 21.99, '', 1),
      I('Tandoori Shrimp', 23.99),
      I('Achari Chicken', 21.99),
      I('Lamb Chops', 33.99, 'House spices, mint chutney.')
    ]},
    { id: 'veg-entrees', t: 'Vegetarian Entrées', note: 'Served with basmati rice.', items: [
      I('Paneer Tikka Masala', 21.99, '', 1),
      I('Butter Paneer', 21.99, '', 1),
      I('Malai Kofta', 22.99, '', 1),
      I('Dal Makhani', 20.99, '', 1),
      I('Dal Tadka', 19.99, '', 1),
      I('Aloo Gobi Masala', 20.99, '', 1),
      I('Okra Masala', 20.99, '', 1),
      I('Navarattan Korma', 21.99, '', 1),
      I('Palak Paneer', 21.99, '', 1),
      I('Kadhai Paneer', 21.99, '', 1),
      I('Matar Paneer', 21.99, '', 1),
      I('Mushroom Curry', 19.99, '', 1),
      I('Channa Masala', 19.99, '', 1)
    ]},
    { id: 'nonveg-entrees', t: 'Non-Vegetarian Entrées', note: 'Served with basmati rice.', items: [
      I('Butter Chicken', 21.99, '', 0, 'butter-chicken'),
      I('Chicken Tikka Masala', 21.99),
      I('Rogan Josh', 23.99, 'Bone-in goat.'),
      I('Egg Masala', 18.99),
      I('Korma', [['Chicken', 21.99], ['Lamb', 23.99], ['Shrimp', 23.99]]),
      I('Saag', [['Chicken', 21.99], ['Lamb', 23.99]]),
      I('Kadhai', [['Chicken', 21.99], ['Lamb', 23.99], ['Goat', 23.99], ['Shrimp', 23.99]]),
      I("Karma's Special Curry", [['Chicken', 21.99], ['Lamb', 23.99], ['Goat', 23.99], ['Shrimp', 23.99]]),
      I('Vindaloo', [['Chicken', 21.99], ['Lamb', 23.99], ['Shrimp', 23.99]], 'Spicy.'),
      I('Malabari Curry', [['Fish', 22.99], ['Shrimp', 23.99]], 'Coconut-infused.')
    ]},
    { id: 'biryani', t: 'Biryani', items: [
      I('Chicken Biryani', 19.99),
      I('Goat Biryani', 22.99),
      I('Lamb Biryani', 22.99),
      I('Vegetable Biryani', 18.99, '', 1)
    ]},
    { id: 'rice-noodles', t: 'Fried Rice & Noodles', note: 'Add egg $1.49.', items: [
      I('Egg Fried Rice', 13.99),
      I('Fried Rice', [['Chicken', 14.99], ['Goat', 16.99], ['Lamb', 16.99], ['Paneer', 14.99], ['Veg', 12.99]]),
      I('Hawaiian Fried Rice', 16.99),
      I('Egg Chowmein', 13.99),
      I('Chowmein', [['Chicken', 14.99], ['Goat', 16.99], ['Lamb', 16.99], ['Veg', 13.99]], '', 0, 'chowmein'),
      I('Shrimp Chowmein', 16.99),
      I('Thukpa', 16.99, 'Himalayan noodle soup.', 0, 'thukpa')
    ]},
    { id: 'wings', t: 'Wings (5 pcs)', items: [
      I('Spicy Garlic Wings', 15.99),
      I('Honey Garlic Wings', 15.99),
      I('Masala Wings', 15.99),
      I('Tandoori Wings', 15.99)
    ]},
    { id: 'breads', t: 'Naan & Breads', items: [
      I('Plain Naan', 3.99, '', 1),
      I('Butter Naan', 3.99, '', 1),
      I('Garlic Naan', 4.49, '', 1),
      I('Bullet Naan', 4.49, '', 1),
      I('Cheese Naan', 4.99, '', 1),
      I('Chef Special Naan', 6.49),
      I('Tandoori Roti', 3.99, '', 1),
      I('Naan Basket (choose 3)', 11.99, '', 1)
    ]},
    { id: 'kids', t: 'Kids', items: [
      I('Kids Delight', 12.99, 'Fries, butter chicken and rice.'),
      I('Chicken Tenders', 12.99, 'With fries and rice.')
    ]},
    { id: 'desserts', t: 'Desserts', items: [
      I('Gulab Jamun', 6.99, '', 0, 'desserts'),
      I('Kheer', 8.99, 'Rice pudding.'),
      I('Mithai Chaat', 9.99)
    ]},
    { id: 'drinks', t: 'Non-Alcoholic Drinks', items: [
      I('Iced Tea', 2.99),
      I('Plain Lassi', 7.99),
      I('Mango Lassi', 8.99),
      I('Masala Chai', 4.99),
      I('Thai Tea', 7.99, 'Add boba $1.49.')
    ]},
    /* Grapevine serves drinks and has a happy hour (client confirmed); content not received yet: fill these arrays. */
    { id: 'happy-hour', t: 'Happy Hour', bar: true, empty: '[Grapevine happy hour times and menu: client to supply]', items: [] },
    { id: 'bar', t: 'Cocktails, Wine & Beer', bar: true, empty: '[Grapevine drinks menu: client to supply]', items: [] }
  ];

  var dallas = [
    { id: 'veg-appetizers', t: 'Vegetarian Appetizers', items: [
      I('Vegetable Pakora', 8.99, '', 1),
      I('Samosa (3 pcs)', 8.99, '', 1, 'samosa'),
      I('Mustang Potatoes', 9.99, '', 1),
      I('Crispy Brussels Sprouts', 9.99, '', 1),
      I('Himalayan Chilli Corn', 9.99, '', 1),
      I('Gobi Manchurian', 10.99, '', 1),
      I('Paneer Chilli', 11.99, '', 1),
      I('Chips Chilli', 8.99, '', 1),
      I('Fries', [['Masala', 5.99], ['Regular', 4.99]], '', 1)
    ]},
    { id: 'nonveg-appetizers', t: 'Non-Vegetarian Appetizers', items: [
      I('Nitro', [['Chicken', 12.99], ['Shrimp', 14.99]]),
      I('Mustang Chicken', 12.99),
      I('Gunpowder Chicken', [['[label]', 12.99], ['[label]', 13.99]], 'Crispy chicken in explosive spices. [price options: client to confirm]'),
      I('Chicken Lollipop (5 pcs)', 13.99),
      I('Chicken 65', 12.99, '', 0, 'chicken-65'),
      I('Chicken Chilli', 12.99),
      I('Lamb Manchurian', 14.99),
      I('Shrimp Chilli', 14.99, '', 0, 'shrimp-chilli')
    ]},
    { id: 'chaat', t: 'Chaat', items: [
      I('Samosa Chaat', 8.99, '', 1),
      I('Dahi Puri', 6.99, '', 1),
      I('Pani Puri', 5.99, '', 1),
      I('Chatpate', 5.99, '', 1)
    ]},
    { id: 'soup-salad', t: 'Soup & Salad', items: [
      I('Egg Drop Soup', [['Small', 3.99], ['Large', 7.99]]),
      I('Lentil Soup', [['Small', 3.99], ['Large', 7.99]], '', 1),
      I('Tikka Salad', [['Chicken', 9.99], ['Paneer', 9.99]]),
      I('Mix Salad', 5.99, '', 1)
    ]},
    { id: 'himalayan', t: 'Himalayan Delights', items: [
      I('Himalayan Thakali Set', [['Veg', 20.99], ['Chicken', 20.99], ['Lamb', 22.99], ['Goat', 22.99], ['Shrimp', 22.99]], '', 0, 'thakali-set'),
      I('Sekuwa Set', [['Chicken', 20.99], ['Lamb', 22.99]], '', 0, 'sekuwa-set'),
      I('Choila Set', [['Chicken', 20.99], ['Lamb', 22.99]])
    ]},
    { id: 'momo', t: 'Momo (Dumplings)', items: [
      I('Steam Momo', 11.99, '', 0, 'momo'),
      I('Fried Momo', 11.99),
      I('Jhol Momo', 12.99),
      I('Chilli Momo', 13.99),
      I('Momo Reloaded', 13.99),
      I('Choila Momo', 13.99),
      I('Butter/Tikka Momo', 13.99)
    ]},
    { id: 'specials', t: "Chef's Specials", items: [
      I("Karma's Delight", 22.99),
      I('Blaze Chicken', 13.99),
      I("Chef's Special Fried Rice", 16.99)
    ]},
    { id: 'tandoori', t: 'Tandoor & Grill', items: [
      I('Lamb Chops', 29.99),
      I('Tandoori Shrimp', 22.99),
      I('Chicken Tandoori', [['Half', 13.99], ['Full', 21.99]]),
      I('Paneer Kebab', 20.99, '', 1)
    ]},
    { id: 'veg-entrees', t: 'Vegetarian Classics', note: 'Served with basmati rice.', items: [
      I('Malai Kofta', 15.99, '', 1),
      I('Paneer Tikka Masala', 15.99, '', 1),
      I('Butter Paneer', 15.99, '', 1),
      I('Palak Paneer', 15.99, '', 1),
      I('Kadhai Paneer', 15.99, '', 1),
      I('Matar Paneer', 15.99, '', 1),
      I('Imperial Korma', 17.99, '', 1),
      I('Dal Makhani', 14.99, '', 1),
      I('Dal Tadka', 14.99, '', 1),
      I('Channa Masala', 14.99, '', 1),
      I('Aloo Gobi Masala', 14.99, '', 1),
      I('Okra Masala', 14.99, '', 1)
    ]},
    { id: 'nonveg-entrees', t: 'Poultry, Meat & Seafood', note: 'Served with basmati rice.', items: [
      I('Butter Chicken / Shrimp', [['Chicken', 16.99], ['Shrimp', 18.99]], '', 0, 'butter-chicken'),
      I('Chicken Tikka Masala', 16.99),
      I('Rogan Josh', 18.99),
      I("Karma's Himalayan Curry", [['Chicken', 16.99], ['Goat', 18.99], ['Lamb', 18.99], ['Shrimp', 18.99]]),
      I('Korma', [['Chicken', 16.99], ['Lamb', 18.99], ['Shrimp', 18.99]]),
      I('Saag', [['Chicken', 16.99], ['Lamb', 18.99]]),
      I('Kadhai', [['Chicken', 16.99], ['Goat', 18.99], ['Lamb', 18.99], ['Shrimp', 18.99]]),
      I('Vindaloo', [['Chicken', 16.99], ['Lamb', 18.99], ['Shrimp', 18.99]]),
      I('Malabari Curry', [['Fish', 18.99], ['Shrimp', 19.99]]),
      I('Egg Masala', 15.99)
    ]},
    { id: 'rice-noodles', t: 'Biryani, Rice & Noodles', items: [
      I('Biryani', [['Veg', 14.99], ['Chicken', 15.99], ['Goat', 17.99], ['Lamb', 17.99], ['Shrimp', 17.99]]),
      I('Egg Fried Rice', 11.99),
      I('Hawaiian Fried Rice', [['Veg', 12.99], ['Chicken', 12.99], ['Goat', 14.99], ['Lamb', 14.99], ['Shrimp', 14.99]]),
      I('Noodles & Chowmein', [['Veg', 12.99], ['Egg', 12.99], ['Chicken', 13.99], ['Goat', 15.99], ['Lamb', 15.99], ['Shrimp', 15.99]], '', 0, 'chowmein'),
      I('Bhatti Style Buff Sukuti Chowmein', 16.99),
      I('Thukpa', [['Veg', 12.99], ['Chicken', 13.99], ['Lamb', 15.99]], '', 0, 'thukpa')
    ]},
    { id: 'breads', t: 'Naan & Breads', items: [
      I('Plain / Butter Naan', [['Plain', 2.99], ['Butter', 2.99]]),
      I('Garlic / Bullet Naan', [['Garlic', 3.49], ['Bullet', 3.49]]),
      I('Cheese Naan', 4.49),
      I('Keema Naan', 5.99),
      I('Tandoori Roti', 2.99),
      I('Naan Basket', 9.99)
    ]},
    { id: 'kids', t: 'Kids', items: [
      I('Kids Delight', 12.99),
      I('Kids Tikka Masala', 12.99),
      I('Chicken Tenders', 12.99)
    ]},
    { id: 'desserts', t: 'Desserts', items: [
      I('Fried Ice Cream', 8.99),
      I('Pistachio Cheesecake', 8.99),
      I('Kheer', 8.99),
      I('Gulab Jamun', 6.99, '', 0, 'desserts')
    ]},
    { id: 'drinks', t: 'Beverages', items: [
      I('Mango Lassi', 8.99),
      I('Plain Lassi', 7.99),
      I('Irani Chai', 3.49),
      I('Masala Chai', 2.99),
      I('Still Water', 2.99),
      I('Sparkling Water', 2.99),
      I('Iced Tea / Sodas', 2.99)
    ]},
    { id: 'happy-hour', t: 'Happy Hour', bar: true, note: '4 PM to 7 PM. [Happy hour days: client to confirm] Please drink responsibly.', items: [
      I('Tandoori Chicken Tacos', 9, 'Tandoori chicken, creamy sauce. Happy hour bite.'),
      I('Butter Chicken Loaded Fries', 9, 'Crispy fries, creamy butter chicken, melted cheese. Happy hour bite.'),
      I('Nitro Chicken', 9, 'Crispy chicken, signature nitro sauce. Happy hour bite.'),
      I('Chilli/Honey Garlic Wings (4 pcs)', 9, 'Choice of chilli garlic or honey garlic. Happy hour bite.'),
      I('Gunpowder Chicken', 9, 'Crispy chicken, house special gunpowder. Happy hour bite.'),
      I('Crispy Brussels Sprouts', 9, 'Crispy brussels, sweet and savory glaze. Happy hour bite.', 1),
      I('Mustang Spiced Potatoes', 9, 'Crispy potatoes, Nepali spices, house dip. Happy hour bite.', 1),
      I('Chilli Garlic Paneer', 9, 'Cottage cheese, house special chilli garlic sauce. Happy hour bite.', 1),
      I('Naan Chips', 9, 'Naan chips, house special dipping sauce. Happy hour bite.', 1),
      I('Tamarind-Rita', 8, 'Tequila, tamarind, lime, chilli salt. Happy hour cocktail.'),
      I('Lychee Martini', 8, 'Vodka, lychee, citrus. Happy hour cocktail.'),
      I('Himalayan Mule', 8, 'Vodka, ginger beer, lime. Happy hour cocktail.'),
      I('Guava Paloma', 8, 'Tequila, guava, grapefruit, lime. Happy hour cocktail.'),
      I('Classic Martini', 8, 'Gin or vodka, dry vermouth. Happy hour cocktail.'),
      I('Dirty Martini', 8, 'Gin or vodka, olive brine, vermouth. Happy hour cocktail.'),
      I('Strawberry Lemon Drop', 8, 'Vodka, strawberry, fresh lemon. Happy hour cocktail.'),
      I('House wine', 7, 'Cabernet Sauvignon, Merlot or Chardonnay.'),
      I('Happy hour shots', 6, 'Green Tea, Masala Candy, Mango Chilli, Lychee Drop, Tamarind Tequila.'),
      I('Beer', [['Domestic', 4], ['Imported', 5]])
    ]},
    { id: 'cocktails', t: 'Cocktails', bar: true, note: '$12 each.', items: [
      I('Karma Sutra', 12, 'Vodka, lychee liqueur, rose syrup, fresh lime, splash of soda/grenadine.'), I('Himalayan Mule', 12, 'Hanson vodka, ginger beer, peach puree and fresh lime juice.'), I('Mumbai Buzz', 12, 'Blend of house vodka, rum, gin, tequila, triple sec, splash of cola, hint of spice.'), I('Margarita / Tamarind-Rita', 12, 'Tres Agaves Organic Blanco Tequila, tamarind, fresh lime and a hint of spice.'),
      I("Karma's Punch", 12, 'Absolut Citron vodka, peach and strawberry schnapps, orange and pineapple juices.'), I('Sunny Mimosa', 12, 'Benvolio Prosecco with fresh orange juice.'), I("Gurkha's Old Fashioned", 12, 'Woodford Reserve bourbon, simple syrup, orange bitters, cinnamon burn.'), I('Mango Bliss', 12, 'Bacardi white rum, mango puree, fresh mint, lime juice and soda.'),
      I('Karma Colada', 12, 'Malibu rum, coconut cream, pineapple juice and a hint of cardamom.'), I('Himalayan Hot Rum Punch', 12, 'Myers dark rum, spiced tea, citrus and warm spices, served hot.'), I('Karma Velvet', 12, 'Whiskey, Baileys, lemon juice and silky egg foam.'), I('Karmahattan', 12, 'Blend of whiskey, sweet vermouth and bitters.'), I('Negroni', 12, 'House gin, Campari, sweet vermouth with an orange peel.'),
      I('Mocktails', 8, 'Including Virgin Mojito, Dragon Fruit Citrus Fizz and Peachy Pine. Ask us for available flavors.')
    ]},
    { id: 'martinis', t: 'Martinis', bar: true, items: [
      I('Classic Tini', 11, 'House gin or vodka, dry vermouth, served with an olive. Make it dirty?'), I('Cosmopolitan', 11, 'Hanson Organic vodka, cranberry juice, triple sec, fresh lime, shaken.'), I('Electric Tini', 12, 'House vodka, Blue Curacao and orange juice, shaken over ice.'), I("Karma's Tini", 12, 'X-Rated Fusion liqueur, Malibu rum and pineapple juice, shaken over ice.'), I('Lemon Drop Tini', 12, 'Absolut Citron vodka, fresh lemon juice and sugar rim.'),
      I('Strawberry Lemon Drop Tini', 12, 'Absolut Citron vodka, strawberry puree, lemon juice, sugar rim.'), I('Choco-Mocha Tini', 12, 'Hanson Organic vodka, chocolate liqueur and Kahlua coffee liqueur.'), I('Espresso Martini', 12, 'Hanson Espresso vodka, Kahlua, fresh espresso, shaken, up or on rocks.')
    ]},
    { id: 'wine', t: 'Wine', bar: true, note: 'Glass / bottle.', items: [
      I('Kendall Jackson Cabernet', [['Glass', 11], ['Bottle', 35]], 'Red.'),
      I('Iron and Sand Cabernet, Paso Robles', [['Glass', 13], ['Bottle', 45]], 'Red.'),
      I('Austin Hope Cabernet (1000 ml)', [['Bottle', 125]], 'Red.'),
      I('Kendall Jackson Merlot', [['Glass', 11], ['Bottle', 35]], 'Red.'),
      I('Carmel Road Pinot Noir', [['Glass', 10], ['Bottle', 30]], 'Red.'),
      I('Piattelli Malbec', [['Glass', 11], ['Bottle', 35]], 'Red.'),
      I('San Polo Rubio', [['Glass', 11], ['Bottle', 35]], 'Red.'),
      I('Kendall Jackson Chardonnay', [['Glass', 11], ['Bottle', 35]], 'White.'),
      I('Decoy Chardonnay', [['Glass', 12], ['Bottle', 40]], 'White.'),
      I('Kim Crawford Sauvignon Blanc', [['Glass', 11], ['Bottle', 35]], 'White.'),
      I('Ceretto Moscato', [['Glass', 12], ['Bottle', 40]], 'White.'),
      I('Seaglass Pinot Grigio', [['Glass', 10], ['Bottle', 35]], 'White.'),
      I('Benvolio Prosecco Split', 10),
      I('House Wine', 6)
    ]},
    { id: 'beer-shots', t: 'Beer & Shots', bar: true, items: [
      I('Local beer', 5, 'Miller Lite, Shiner Bock, Coors Light, Michelob Ultra.'),
      I('Imported beer', 6, 'Barasinghe Pilsner or IPA, Taj Mahal, Corona.'),
      I('Draft beer', 7, 'Miller Lite, Shiner Bock, Blue Moon, Dos Equis, Half-Life IPA.'),
      I('Karmaholic', 11), I('Green Tea Shot', 8), I('Karma Fuego', 9), I('Cupcake Shot', 8), I('Karma Sour', 8),
      I('Karma Fusion', 35, 'All five shots.')
    ]},
    /* Dallas hookah menu (client confirmed it exists); content not received yet: fill this array. */
    { id: 'hookah', t: 'Hookah', bar: true, empty: '[Hookah menu: client to supply] [Hookah age and availability policy: client to confirm]', items: [] }
  ];

  window.KK_MENU = { grapevine: grapevine, dallas: dallas };

  /* photos available for dishes: key -> [file stem, width, height of the 800 version, alt text] */
  window.KK_PHOTOS = {
    'samosa': ['samosa', 800, 528, 'Three samosas on a black slate with green and tamarind chutneys', 1],
    'chicken-65': ['chicken-65', 800, 534, 'Red, crisp-fried Chicken 65 pieces on a long black plate', 1],
    'shrimp-chilli': ['shrimp-chilli', 800, 534, 'Shrimp chilli in a red sauce with spring onion on a black plate', 1],
    'thakali-set': ['thakali-set', 720, 720, 'A Himalayan Thakali Set on a brass plate: rice, lentil soup, curry, sides and pickle'],
    'sekuwa-set': ['sekuwa-set', 800, 531, 'A Sekuwa Set on a steel plate: grilled meat, beaten rice, achar and sides', 1],
    'momo': ['momo', 800, 534, 'Steamed momo in a bamboo steamer with a dipping sauce', 1],
    'butter-chicken': ['butter-chicken', 800, 534, 'Butter chicken with a cream swirl in a copper bowl', 1],
    'chowmein': ['chowmein', 800, 640, 'Chowmein noodles lifted above a plate'],
    'thukpa': ['thukpa', 800, 623, 'A bowl of thukpa noodle soup topped with chopped vegetables and lime'],
    'desserts': ['desserts', 800, 244, 'Gulab jamun in syrup next to a bowl of kheer topped with nuts', 1]
  };
})();
