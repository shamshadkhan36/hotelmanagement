function minutesAgo(mins) {
  return new Date(Date.now() - mins * 60 * 1000).toISOString();
}

function todayLunchHour(hourOffset = 0) {
  const d = new Date();
  const baseHour = d.getHours() >= 12 ? Math.min(22, Math.max(11, d.getHours() - hourOffset)) : 12;
  d.setHours(baseHour, 15, 0, 0);
  return d.toISOString();
}

function daysAgoAt(days, hour, minute = 20) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export const INITIAL_TABLES = Array.from({ length: 14 }, (_, idx) => {
  const id = idx + 1;
  const capacity = id <= 4 ? 2 : id <= 10 ? 4 : 6;
  const zone = id <= 5 ? 'Main Hall' : id <= 10 ? 'Family Lounge' : 'Courtyard';
  return {
    id,
    name: `Table ${id}`,
    capacity,
    zone,
  };
});

export const INITIAL_MENU = [
  {
    id: 'm-tandoori-tikka',
    name: 'Tandoori Tikka',
    description: 'Char-grilled smoky chicken chunks marinated in hung curd, Kashmiri chilli and garam masala.',
    category: 'Starters',
    course: 'starters',
    price: 320,
    isVeg: false,
    available: true,
    popular: true,
    spiceLevel: 'Medium',
  },
  {
    id: 'm-paneer-tikka',
    name: 'Achari Paneer Tikka',
    description: 'Cottage cheese cubes charred in clay tandoor with pickled spices and bell peppers.',
    category: 'Starters',
    course: 'starters',
    price: 280,
    isVeg: true,
    available: true,
    popular: true,
    spiceLevel: 'Medium',
  },
  {
    id: 'm-veg-manchurian',
    name: 'Veg Manchurian',
    description: 'Crisp vegetable dumplings tossed in aromatic garlic-soy wok sauce.',
    category: 'Starters',
    course: 'starters',
    price: 230,
    isVeg: true,
    available: true,
    popular: true,
    spiceLevel: 'Medium',
  },
  {
    id: 'm-chicken-lollipop',
    name: 'Crispy Chicken Lollipop',
    description: 'Frenched chicken winglets glazed in spicy Schezwan reduction.',
    category: 'Starters',
    course: 'starters',
    price: 295,
    isVeg: false,
    available: true,
    popular: false,
    spiceLevel: 'Spicy',
  },
  {
    id: 'm-hara-bhara',
    name: 'Hara Bhara Kabab',
    description: 'Spinach, green peas, and roasted chana patties stuffed with spiced cashew.',
    category: 'Starters',
    course: 'starters',
    price: 220,
    isVeg: true,
    available: true,
    popular: false,
    spiceLevel: 'Mild',
  },
  {
    id: 'm-mutton-biryani',
    name: 'Mutton Biryani',
    description: 'Slow-cooked dum gosht layered with aged basmati, saffron, mint and caramelized onions.',
    category: 'Main Course',
    course: 'main',
    price: 420,
    isVeg: false,
    available: true,
    popular: true,
    spiceLevel: 'Medium',
  },
  {
    id: 'm-veg-biryani',
    name: 'Veg Biryani',
    description: 'Fragrant saffron basmati dum-cooked with seasonal garden vegetables and whole spices.',
    category: 'Main Course',
    course: 'main',
    price: 290,
    isVeg: true,
    available: true,
    popular: true,
    spiceLevel: 'Medium',
  },
  {
    id: 'm-chicken-fried-rice',
    name: 'Chicken Fried Rice',
    description: 'Wok-tossed basmati rice with tender chicken, spring onions, and toasted sesame.',
    category: 'Main Course',
    course: 'main',
    price: 270,
    isVeg: false,
    available: true,
    popular: true,
    spiceLevel: 'Mild',
  },
  {
    id: 'm-butter-chicken',
    name: 'Old Delhi Butter Chicken',
    description: 'Tandoori pulled chicken simmered in velvety tomato-fenugreek makhani gravy.',
    category: 'Main Course',
    course: 'main',
    price: 380,
    isVeg: false,
    available: true,
    popular: true,
    spiceLevel: 'Mild',
  },
  {
    id: 'm-paneer-makhani',
    name: 'Paneer Butter Masala',
    description: 'Soft paneer cubes folded in rich roasted-cashew and tomato cream gravy.',
    category: 'Main Course',
    course: 'main',
    price: 310,
    isVeg: true,
    available: true,
    popular: false,
    spiceLevel: 'Mild',
  },
  {
    id: 'm-dal-makhani',
    name: 'Dawat Dal Makhani',
    description: '24-hour slow-simmered black urad lentils finished with white butter and cream.',
    category: 'Main Course',
    course: 'main',
    price: 260,
    isVeg: true,
    available: true,
    popular: false,
    spiceLevel: 'Mild',
  },
  {
    id: 'm-garlic-naan',
    name: 'Butter Garlic Naan',
    description: 'Crisp tandoori leavened flatbread brushed with roasted garlic and cultured butter.',
    category: 'Breads & Rice',
    course: 'main',
    price: 75,
    isVeg: true,
    available: true,
    popular: true,
    spiceLevel: 'Mild',
  },
  {
    id: 'm-tandoori-roti',
    name: 'Butter Tandoori Roti',
    description: 'Whole wheat clay-oven flatbread finished with melted desi ghee.',
    category: 'Breads & Rice',
    course: 'main',
    price: 45,
    isVeg: true,
    available: true,
    popular: false,
    spiceLevel: 'Mild',
  },
  {
    id: 'm-blue-lagoon',
    name: 'Blue Lagoon',
    description: 'Chilled citrus and blue curacao cooler topped with crushed mint and fizz.',
    category: 'Beverages',
    course: 'beverages',
    price: 150,
    isVeg: true,
    available: true,
    popular: true,
    spiceLevel: 'Mild',
  },
  {
    id: 'm-virgin-mojito',
    name: 'Virgin Mojito',
    description: 'Fresh muddled lime, garden mint leaves, cane sugar and sparkling soda.',
    category: 'Beverages',
    course: 'beverages',
    price: 140,
    isVeg: true,
    available: true,
    popular: true,
    spiceLevel: 'Mild',
  },
  {
    id: 'm-masala-chaas',
    name: 'Smoked Masala Chaas',
    description: 'Churned spiced buttermilk tempered with roasted cumin, ginger and coriander.',
    category: 'Beverages',
    course: 'beverages',
    price: 90,
    isVeg: true,
    available: true,
    popular: false,
    spiceLevel: 'Mild',
  },
  {
    id: 'm-gulab-jamun',
    name: 'Warm Gulab Jamun (2 pcs)',
    description: 'Golden khoya dumplings steeped in cardamom and rose-saffron syrup.',
    category: 'Desserts',
    course: 'beverages',
    price: 130,
    isVeg: true,
    available: true,
    popular: true,
    spiceLevel: 'Mild',
  },
  {
    id: 'm-shahi-tukda',
    name: 'Shahi Tukda',
    description: 'Crisp ghee-toasted brioche drenched in saffron rabri and toasted pistachios.',
    category: 'Desserts',
    course: 'beverages',
    price: 185,
    isVeg: true,
    available: true,
    popular: false,
    spiceLevel: 'Mild',
  },
];

export function computeOrderTotals(items, discountType = 'flat', discountValue = 0, gstRate = 0.05) {
  const subtotal = items.reduce((sum, it) => sum + Number(it.price) * Number(it.qty), 0);
  let discountAmount = 0;
  if (discountType === 'percent') {
    const pct = Math.max(0, Math.min(100, Number(discountValue) || 0));
    discountAmount = Math.round((subtotal * pct) / 100);
  } else {
    discountAmount = Math.max(0, Math.min(subtotal, Math.round(Number(discountValue) || 0)));
  }
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const gstAmount = Math.round(taxableAmount * gstRate);
  const totalInclGst = taxableAmount + gstAmount;
  return {
    subtotal,
    discountAmount,
    taxableAmount,
    gstAmount,
    totalInclGst,
  };
}

function buildOrder(raw) {
  const totals = computeOrderTotals(raw.items, raw.discountType, raw.discountValue, 0.05);
  return {
    gstRate: 0.05,
    billRequested: false,
    notes: '',
    customerName: '',
    discountType: 'flat',
    discountValue: 0,
    discountReason: '',
    paymentMode: null,
    paidAt: null,
    ...raw,
    ...totals,
  };
}

export function createSeedData() {
  const orders = [
    // 4 Open orders currently eating (matching "Open bills now: 4" & KDS screenshots)
    buildOrder({
      id: 'ord-1169',
      token: 'T-1169',
      tableId: 6,
      customerMobile: '9820144510',
      customerName: 'Aarav Mehta',
      status: 'open',
      createdAt: minutesAgo(52),
      updatedAt: minutesAgo(12),
      items: [
        { id: 'oi-1', menuItemId: 'm-tandoori-tikka', name: 'Tandoori Tikka', price: 320, qty: 1, course: 'starters', isVeg: false },
        { id: 'oi-2', menuItemId: 'm-veg-biryani', name: 'Veg Biryani', price: 290, qty: 1, course: 'main', isVeg: true },
        { id: 'oi-3', menuItemId: 'm-mutton-biryani', name: 'Mutton Biryani', price: 420, qty: 1, course: 'main', isVeg: false },
      ],
    }),
    buildOrder({
      id: 'ord-1171',
      token: 'T-1171',
      tableId: 7,
      customerMobile: '9811234509',
      customerName: 'Priya Nair',
      status: 'open',
      createdAt: minutesAgo(44),
      updatedAt: minutesAgo(44),
      items: [
        { id: 'oi-4', menuItemId: 'm-mutton-biryani', name: 'Mutton Biryani', price: 420, qty: 1, course: 'main', isVeg: false },
        { id: 'oi-5', menuItemId: 'm-veg-biryani', name: 'Veg Biryani', price: 290, qty: 1, course: 'main', isVeg: true },
      ],
    }),
    buildOrder({
      id: 'ord-1172',
      token: 'T-1172',
      tableId: 2,
      customerMobile: '9765401288',
      customerName: 'Rohan Kulkarni',
      status: 'open',
      billRequested: true,
      createdAt: minutesAgo(26),
      updatedAt: minutesAgo(5),
      items: [
        { id: 'oi-6', menuItemId: 'm-paneer-tikka', name: 'Achari Paneer Tikka', price: 280, qty: 1, course: 'starters', isVeg: true },
        { id: 'oi-7', menuItemId: 'm-dal-makhani', name: 'Dawat Dal Makhani', price: 260, qty: 1, course: 'main', isVeg: true },
        { id: 'oi-8', menuItemId: 'm-garlic-naan', name: 'Butter Garlic Naan', price: 75, qty: 3, course: 'main', isVeg: true },
        { id: 'oi-9', menuItemId: 'm-masala-chaas', name: 'Smoked Masala Chaas', price: 90, qty: 2, course: 'beverages', isVeg: true },
      ],
    }),
    buildOrder({
      id: 'ord-1173',
      token: 'T-1173',
      tableId: 11,
      customerMobile: '9930112244',
      customerName: 'Zoya Khan',
      status: 'open',
      createdAt: minutesAgo(8),
      updatedAt: minutesAgo(8),
      notes: 'Less oil on starters please',
      items: [
        { id: 'oi-10', menuItemId: 'm-chicken-lollipop', name: 'Crispy Chicken Lollipop', price: 295, qty: 1, course: 'starters', isVeg: false },
        { id: 'oi-11', menuItemId: 'm-butter-chicken', name: 'Old Delhi Butter Chicken', price: 380, qty: 1, course: 'main', isVeg: false },
        { id: 'oi-12', menuItemId: 'm-garlic-naan', name: 'Butter Garlic Naan', price: 75, qty: 2, course: 'main', isVeg: true },
      ],
    }),

    // Paid orders from Today (5 paid + 4 open = 9 orders today)
    buildOrder({
      id: 'ord-1164',
      token: 'T-1164',
      tableId: 1,
      customerMobile: '9845011122',
      customerName: 'Kabir Sharma',
      status: 'paid',
      paymentMode: 'UPI',
      discountType: 'flat',
      discountValue: 55,
      discountReason: 'Welcome promo',
      createdAt: todayLunchHour(1),
      updatedAt: todayLunchHour(1),
      paidAt: todayLunchHour(1),
      items: [
        { id: 'oi-13', menuItemId: 'm-mutton-biryani', name: 'Mutton Biryani', price: 420, qty: 2, course: 'main', isVeg: false },
        { id: 'oi-14', menuItemId: 'm-blue-lagoon', name: 'Blue Lagoon', price: 150, qty: 1, course: 'beverages', isVeg: true },
      ],
    }),
    buildOrder({
      id: 'ord-1165',
      token: 'T-1165',
      tableId: 4,
      customerMobile: '9822900311',
      customerName: 'Sneha Joshi',
      status: 'paid',
      paymentMode: 'Cash',
      discountType: 'flat',
      discountValue: 40,
      discountReason: 'Regular guest',
      createdAt: todayLunchHour(2),
      updatedAt: todayLunchHour(2),
      paidAt: todayLunchHour(2),
      items: [
        { id: 'oi-15', menuItemId: 'm-veg-manchurian', name: 'Veg Manchurian', price: 230, qty: 2, course: 'starters', isVeg: true },
        { id: 'oi-16', menuItemId: 'm-chicken-fried-rice', name: 'Chicken Fried Rice', price: 270, qty: 2, course: 'main', isVeg: false },
        { id: 'oi-17', menuItemId: 'm-virgin-mojito', name: 'Virgin Mojito', price: 140, qty: 1, course: 'beverages', isVeg: true },
      ],
    }),
    buildOrder({
      id: 'ord-1166',
      token: 'T-1166',
      tableId: 3,
      customerMobile: '9123456780',
      customerName: 'Vikram Patel',
      status: 'paid',
      paymentMode: 'UPI',
      discountType: 'flat',
      discountValue: 60,
      discountReason: 'Combo discount',
      createdAt: todayLunchHour(2),
      updatedAt: todayLunchHour(1),
      paidAt: todayLunchHour(1),
      items: [
        { id: 'oi-18', menuItemId: 'm-mutton-biryani', name: 'Mutton Biryani', price: 420, qty: 1, course: 'main', isVeg: false },
        { id: 'oi-19', menuItemId: 'm-veg-biryani', name: 'Veg Biryani', price: 290, qty: 1, course: 'main', isVeg: true },
        { id: 'oi-20', menuItemId: 'm-virgin-mojito', name: 'Virgin Mojito', price: 140, qty: 1, course: 'beverages', isVeg: true },
      ],
    }),
    buildOrder({
      id: 'ord-1167',
      token: 'T-1167',
      tableId: 8,
      customerMobile: '9988776655',
      customerName: 'Meera Iyer',
      status: 'paid',
      paymentMode: 'Card',
      createdAt: todayLunchHour(1),
      updatedAt: todayLunchHour(0),
      paidAt: todayLunchHour(0),
      items: [
        { id: 'oi-21', menuItemId: 'm-paneer-makhani', name: 'Paneer Butter Masala', price: 310, qty: 1, course: 'main', isVeg: true },
        { id: 'oi-22', menuItemId: 'm-garlic-naan', name: 'Butter Garlic Naan', price: 75, qty: 3, course: 'main', isVeg: true },
        { id: 'oi-23', menuItemId: 'm-blue-lagoon', name: 'Blue Lagoon', price: 150, qty: 1, course: 'beverages', isVeg: true },
      ],
    }),
    buildOrder({
      id: 'ord-1168',
      token: 'T-1168',
      tableId: 5,
      customerMobile: '9876501234',
      customerName: 'Farhan Ali',
      status: 'paid',
      paymentMode: 'UPI',
      createdAt: todayLunchHour(0),
      updatedAt: todayLunchHour(0),
      paidAt: todayLunchHour(0),
      items: [
        { id: 'oi-24', menuItemId: 'm-mutton-biryani', name: 'Mutton Biryani', price: 420, qty: 1, course: 'main', isVeg: false },
        { id: 'oi-25', menuItemId: 'm-gulab-jamun', name: 'Warm Gulab Jamun (2 pcs)', price: 130, qty: 1, course: 'beverages', isVeg: true },
      ],
    }),

    // Yesterday & earlier paid orders for multi-day analytics
    buildOrder({
      id: 'ord-1158',
      token: 'T-1158',
      tableId: 9,
      customerMobile: '9820998877',
      customerName: 'Devika Rao',
      status: 'paid',
      paymentMode: 'UPI',
      discountType: 'percent',
      discountValue: 10,
      discountReason: 'Corporate lunch',
      createdAt: daysAgoAt(1, 13, 25),
      updatedAt: daysAgoAt(1, 14, 15),
      paidAt: daysAgoAt(1, 14, 15),
      items: [
        { id: 'oi-26', menuItemId: 'm-butter-chicken', name: 'Old Delhi Butter Chicken', price: 380, qty: 2, course: 'main', isVeg: false },
        { id: 'oi-27', menuItemId: 'm-garlic-naan', name: 'Butter Garlic Naan', price: 75, qty: 4, course: 'main', isVeg: true },
        { id: 'oi-28', menuItemId: 'm-shahi-tukda', name: 'Shahi Tukda', price: 185, qty: 2, course: 'beverages', isVeg: true },
      ],
    }),
    buildOrder({
      id: 'ord-1159',
      token: 'T-1159',
      tableId: 12,
      customerMobile: '9892112233',
      customerName: 'Arjun Deshmukh',
      status: 'paid',
      paymentMode: 'Card',
      createdAt: daysAgoAt(1, 20, 10),
      updatedAt: daysAgoAt(1, 21, 5),
      paidAt: daysAgoAt(1, 21, 5),
      items: [
        { id: 'oi-29', menuItemId: 'm-tandoori-tikka', name: 'Tandoori Tikka', price: 320, qty: 2, course: 'starters', isVeg: false },
        { id: 'oi-30', menuItemId: 'm-mutton-biryani', name: 'Mutton Biryani', price: 420, qty: 3, course: 'main', isVeg: false },
        { id: 'oi-31', menuItemId: 'm-virgin-mojito', name: 'Virgin Mojito', price: 140, qty: 3, course: 'beverages', isVeg: true },
      ],
    }),
    buildOrder({
      id: 'ord-1142',
      token: 'T-1142',
      tableId: 10,
      customerMobile: '9769887766',
      customerName: 'Neha Verma',
      status: 'paid',
      paymentMode: 'Cash',
      discountType: 'flat',
      discountValue: 100,
      discountReason: 'Birthday table',
      createdAt: daysAgoAt(3, 19, 40),
      updatedAt: daysAgoAt(3, 20, 45),
      paidAt: daysAgoAt(3, 20, 45),
      items: [
        { id: 'oi-32', menuItemId: 'm-paneer-tikka', name: 'Achari Paneer Tikka', price: 280, qty: 2, course: 'starters', isVeg: true },
        { id: 'oi-33', menuItemId: 'm-dal-makhani', name: 'Dawat Dal Makhani', price: 260, qty: 2, course: 'main', isVeg: true },
        { id: 'oi-34', menuItemId: 'm-veg-biryani', name: 'Veg Biryani', price: 290, qty: 2, course: 'main', isVeg: true },
        { id: 'oi-35', menuItemId: 'm-gulab-jamun', name: 'Warm Gulab Jamun (2 pcs)', price: 130, qty: 3, course: 'beverages', isVeg: true },
      ],
    }),
  ];

  const kitchenTickets = [
    // Table 6: Starters ready AND Main Course ready -> ready for "All ready · Serve & close" (matches screenshot!)
    {
      id: 'kds-1169',
      orderId: 'ord-1169',
      token: 'T-1169',
      tableId: 6,
      createdAt: minutesAgo(52),
      status: 'active',
      servedAt: null,
      notes: '',
      courses: {
        starters: { ready: true, readyAt: minutesAgo(38) },
        main: { ready: true, readyAt: minutesAgo(14) },
      },
      items: [
        { id: 'ki-1', menuItemId: 'm-tandoori-tikka', name: 'Tandoori Tikka', qty: 1, course: 'starters' },
        { id: 'ki-2', menuItemId: 'm-veg-biryani', name: 'Veg Biryani', qty: 1, course: 'main' },
        { id: 'ki-3', menuItemId: 'm-mutton-biryani', name: 'Mutton Biryani', qty: 1, course: 'main' },
      ],
    },
    // Table 7: Only Main Course, pending (matches screenshot!)
    {
      id: 'kds-1171',
      orderId: 'ord-1171',
      token: 'T-1171',
      tableId: 7,
      createdAt: minutesAgo(44),
      status: 'active',
      servedAt: null,
      notes: '',
      courses: {
        main: { ready: false },
      },
      items: [
        { id: 'ki-4', menuItemId: 'm-mutton-biryani', name: 'Mutton Biryani', qty: 1, course: 'main' },
        { id: 'ki-5', menuItemId: 'm-veg-biryani', name: 'Veg Biryani', qty: 1, course: 'main' },
      ],
    },
    // Table 2: Served already (waiting for bill payment on floor plan)
    {
      id: 'kds-1172',
      orderId: 'ord-1172',
      token: 'T-1172',
      tableId: 2,
      createdAt: minutesAgo(26),
      status: 'served',
      servedAt: minutesAgo(10),
      notes: '',
      courses: {
        starters: { ready: true, readyAt: minutesAgo(18) },
        main: { ready: true, readyAt: minutesAgo(12) },
        beverages: { ready: true, readyAt: minutesAgo(15) },
      },
      items: [
        { id: 'ki-6', menuItemId: 'm-paneer-tikka', name: 'Achari Paneer Tikka', qty: 1, course: 'starters' },
        { id: 'ki-7', menuItemId: 'm-dal-makhani', name: 'Dawat Dal Makhani', qty: 1, course: 'main' },
        { id: 'ki-8', menuItemId: 'm-garlic-naan', name: 'Butter Garlic Naan', qty: 3, course: 'main' },
        { id: 'ki-9', menuItemId: 'm-masala-chaas', name: 'Smoked Masala Chaas', qty: 2, course: 'beverages' },
      ],
    },
    // Table 11: Fresh order (8 mins ago - green timer!)
    {
      id: 'kds-1173',
      orderId: 'ord-1173',
      token: 'T-1173',
      tableId: 11,
      createdAt: minutesAgo(8),
      status: 'active',
      servedAt: null,
      notes: 'Less oil on starters please',
      courses: {
        starters: { ready: false },
        main: { ready: false },
      },
      items: [
        { id: 'ki-10', menuItemId: 'm-chicken-lollipop', name: 'Crispy Chicken Lollipop', qty: 1, course: 'starters' },
        { id: 'ki-11', menuItemId: 'm-butter-chicken', name: 'Old Delhi Butter Chicken', qty: 1, course: 'main' },
        { id: 'ki-12', menuItemId: 'm-garlic-naan', name: 'Butter Garlic Naan', qty: 2, course: 'main' },
      ],
    },
  ];

  const expenses = [
    {
      id: 'exp-1',
      title: 'Fresh Mutton, Chicken & Basmati Bulk Stock',
      category: 'Ingredients',
      amount: 7832,
      date: new Date().toISOString().slice(0, 10),
      createdAt: todayLunchHour(0),
      notes: 'Morning wholesale market delivery',
    },
    {
      id: 'exp-2',
      title: 'Tandoor Charcoal & Commercial Gas Refill',
      category: 'Utilities',
      amount: 2450,
      date: daysAgoAt(1, 10, 0).slice(0, 10),
      createdAt: daysAgoAt(1, 10, 0),
      notes: '2 commercial cylinders + charcoal sacks',
    },
    {
      id: 'exp-3',
      title: 'Fresh Vegetables, Paneer & Dairy',
      category: 'Ingredients',
      amount: 1920,
      date: daysAgoAt(3, 9, 30).slice(0, 10),
      createdAt: daysAgoAt(3, 9, 30),
      notes: 'Local mandi supplier',
    },
  ];

  return {
    nextTokenNumber: 1174,
    tables: INITIAL_TABLES,
    menu: INITIAL_MENU,
    orders,
    kitchenTickets,
    expenses,
  };
}
