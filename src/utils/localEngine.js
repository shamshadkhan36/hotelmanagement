import { computeOrderTotals, createSeedData } from '../shared/seed.js';

const STORAGE_KEY = 'dawat_on_plate_db_v1';

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function buildCoursesMap(items) {
  const courses = {};
  for (const item of items) {
    const c = item.course || 'main';
    if (!courses[c]) {
      courses[c] = { ready: false };
    }
  }
  return courses;
}

export function loadLocalDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed?.menu) && parsed.menu.length > 0 && Array.isArray(parsed?.tables)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage
  }
  const seed = createSeedData();
  saveLocalDb(seed);
  return seed;
}

export function saveLocalDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
}

export function localResetDb() {
  const seed = createSeedData();
  saveLocalDb(seed);
  return seed;
}

export function localPlaceOrder(payload) {
  const db = loadLocalDb();
  const { tableId, customerMobile = '', customerName = '', notes = '', items = [] } = payload || {};
  const numericTableId = Number(tableId);
  if (!numericTableId || numericTableId < 1 || numericTableId > 14) {
    throw new Error('Valid tableId (1-14) is required.');
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Order must contain at least one dish.');
  }

  const normalizedItems = items
    .filter((i) => Number(i.qty) > 0)
    .map((i) => {
      const menuMatch = db.menu.find((m) => m.id === i.menuItemId);
      const price = menuMatch ? menuMatch.price : Number(i.price) || 0;
      const name = menuMatch ? menuMatch.name : i.name;
      const course = menuMatch ? menuMatch.course : i.course || 'main';
      const isVeg = menuMatch ? menuMatch.isVeg : Boolean(i.isVeg);
      return {
        id: makeId('oi'),
        menuItemId: i.menuItemId || makeId('custom'),
        name,
        price,
        qty: Math.max(1, Math.round(Number(i.qty))),
        course,
        isVeg,
        note: (i.note || '').trim(),
      };
    });

  const now = new Date().toISOString();
  let existingOpenOrder = db.orders.find((o) => o.tableId === numericTableId && o.status === 'open');
  let isAddon = false;

  if (existingOpenOrder) {
    isAddon = true;
    for (const newItem of normalizedItems) {
      const match = existingOpenOrder.items.find(
        (it) => it.menuItemId === newItem.menuItemId && (it.note || '') === (newItem.note || '')
      );
      if (match) {
        match.qty += newItem.qty;
      } else {
        existingOpenOrder.items.push(newItem);
      }
    }
    if (customerMobile && !existingOpenOrder.customerMobile) {
      existingOpenOrder.customerMobile = String(customerMobile).trim();
    }
    if (customerName && !existingOpenOrder.customerName) {
      existingOpenOrder.customerName = String(customerName).trim();
    }
    if (notes) {
      existingOpenOrder.notes = existingOpenOrder.notes
        ? `${existingOpenOrder.notes} | ${notes.trim()}`
        : notes.trim();
    }
    existingOpenOrder.billRequested = false;
    existingOpenOrder.updatedAt = now;
    Object.assign(
      existingOpenOrder,
      computeOrderTotals(
        existingOpenOrder.items,
        existingOpenOrder.discountType,
        existingOpenOrder.discountValue,
        existingOpenOrder.gstRate || 0.05
      )
    );
  } else {
    const token = `T-${db.nextTokenNumber}`;
    db.nextTokenNumber += 1;
    const totals = computeOrderTotals(normalizedItems, 'flat', 0, 0.05);
    existingOpenOrder = {
      id: makeId('ord'),
      token,
      tableId: numericTableId,
      customerMobile: String(customerMobile).trim(),
      customerName: String(customerName).trim(),
      notes: String(notes).trim(),
      items: normalizedItems,
      status: 'open',
      billRequested: false,
      discountType: 'flat',
      discountValue: 0,
      discountReason: '',
      gstRate: 0.05,
      paymentMode: null,
      createdAt: now,
      updatedAt: now,
      paidAt: null,
      ...totals,
    };
    db.orders.unshift(existingOpenOrder);
  }

  const ticket = {
    id: makeId('kds'),
    orderId: existingOpenOrder.id,
    token: isAddon ? `${existingOpenOrder.token} · Add-on` : existingOpenOrder.token,
    tableId: numericTableId,
    createdAt: now,
    status: 'active',
    servedAt: null,
    notes: String(notes).trim(),
    courses: buildCoursesMap(normalizedItems),
    items: normalizedItems.map((it) => ({
      id: makeId('ki'),
      menuItemId: it.menuItemId,
      name: it.name,
      qty: it.qty,
      course: it.course,
      note: it.note || '',
    })),
  };
  db.kitchenTickets.push(ticket);
  saveLocalDb(db);
  return { db, result: { order: existingOpenOrder, ticket, isAddon } };
}

export function localUpdateOrder(orderId, payload) {
  const db = loadLocalDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('Order not found.');

  const {
    items,
    tableId,
    customerMobile,
    customerName,
    notes,
    billRequested,
    discountType,
    discountValue,
    discountReason,
    status,
    sendAddedToKitchen,
  } = payload || {};

  const now = new Date().toISOString();

  if (tableId !== undefined) {
    const newTableId = Number(tableId);
    if (newTableId >= 1 && newTableId <= 14 && newTableId !== order.tableId) {
      const clash = db.orders.find((o) => o.tableId === newTableId && o.status === 'open' && o.id !== order.id);
      if (clash) throw new Error(`Table ${newTableId} already has an open bill (${clash.token}).`);
      order.tableId = newTableId;
      for (const kt of db.kitchenTickets) {
        if (kt.orderId === order.id && kt.status === 'active') kt.tableId = newTableId;
      }
    }
  }

  if (customerMobile !== undefined) order.customerMobile = String(customerMobile).trim();
  if (customerName !== undefined) order.customerName = String(customerName).trim();
  if (notes !== undefined) order.notes = String(notes).trim();
  if (billRequested !== undefined) order.billRequested = Boolean(billRequested);
  if (discountType !== undefined) order.discountType = discountType === 'percent' ? 'percent' : 'flat';
  if (discountValue !== undefined) order.discountValue = Math.max(0, Number(discountValue) || 0);
  if (discountReason !== undefined) order.discountReason = String(discountReason).trim();

  if (Array.isArray(items)) {
    const prevByMenu = new Map();
    for (const oldItem of order.items) {
      prevByMenu.set(oldItem.menuItemId, (prevByMenu.get(oldItem.menuItemId) || 0) + oldItem.qty);
    }
    order.items = items
      .filter((it) => Number(it.qty) > 0)
      .map((it) => ({
        id: it.id || makeId('oi'),
        menuItemId: it.menuItemId,
        name: it.name,
        price: Number(it.price),
        qty: Math.max(1, Math.round(Number(it.qty))),
        course: it.course || 'main',
        isVeg: Boolean(it.isVeg),
        note: (it.note || '').trim(),
      }));

    if (sendAddedToKitchen) {
      const addedForKitchen = [];
      for (const cur of order.items) {
        const prevQty = prevByMenu.get(cur.menuItemId) || 0;
        if (cur.qty > prevQty) {
          addedForKitchen.push({
            id: makeId('ki'),
            menuItemId: cur.menuItemId,
            name: cur.name,
            qty: cur.qty - prevQty,
            course: cur.course,
            note: cur.note || '',
          });
        }
      }
      if (addedForKitchen.length > 0) {
        db.kitchenTickets.push({
          id: makeId('kds'),
          orderId: order.id,
          token: `${order.token} · Edit`,
          tableId: order.tableId,
          createdAt: now,
          status: 'active',
          servedAt: null,
          notes: '',
          courses: buildCoursesMap(addedForKitchen),
          items: addedForKitchen,
        });
      }
    }
  }

  if (status === 'cancelled') {
    order.status = 'cancelled';
    for (const kt of db.kitchenTickets) {
      if (kt.orderId === order.id && kt.status === 'active') {
        kt.status = 'served';
        kt.servedAt = now;
      }
    }
  }

  Object.assign(
    order,
    computeOrderTotals(order.items, order.discountType, order.discountValue, order.gstRate || 0.05)
  );
  order.updatedAt = now;
  saveLocalDb(db);
  return { db, result: { order } };
}

export function localPayOrder(orderId, paymentMode) {
  const db = loadLocalDb();
  const order = db.orders.find((o) => o.id === orderId);
  if (!order) throw new Error('Order not found.');
  const now = new Date().toISOString();
  order.status = 'paid';
  order.paymentMode = paymentMode;
  order.billRequested = false;
  order.paidAt = now;
  order.updatedAt = now;
  for (const kt of db.kitchenTickets) {
    if (kt.orderId === order.id && kt.status === 'active') {
      kt.status = 'served';
      kt.servedAt = now;
      for (const cKey of Object.keys(kt.courses)) {
        if (!kt.courses[cKey].ready) kt.courses[cKey] = { ready: true, readyAt: now };
      }
    }
  }
  saveLocalDb(db);
  return { db, result: { order } };
}

export function localMarkCourseReady(ticketId, course, ready = true) {
  const db = loadLocalDb();
  const ticket = db.kitchenTickets.find((t) => t.id === ticketId);
  if (!ticket || !ticket.courses[course]) throw new Error('Course not found.');
  ticket.courses[course] = {
    ready: Boolean(ready),
    readyAt: ready ? new Date().toISOString() : undefined,
  };
  saveLocalDb(db);
  return { db, result: { ticket } };
}

export function localServeTicket(ticketId) {
  const db = loadLocalDb();
  const ticket = db.kitchenTickets.find((t) => t.id === ticketId);
  if (!ticket) throw new Error('Ticket not found.');
  const now = new Date().toISOString();
  for (const cKey of Object.keys(ticket.courses)) {
    if (!ticket.courses[cKey].ready) ticket.courses[cKey] = { ready: true, readyAt: now };
  }
  ticket.status = 'served';
  ticket.servedAt = now;
  saveLocalDb(db);
  return { db, result: { ticket } };
}

export function localReopenTicket(ticketId) {
  const db = loadLocalDb();
  const ticket = db.kitchenTickets.find((t) => t.id === ticketId);
  if (!ticket) throw new Error('Ticket not found.');
  ticket.status = 'active';
  ticket.servedAt = null;
  saveLocalDb(db);
  return { db, result: { ticket } };
}

export function localCreateMenuItem(payload) {
  const db = loadLocalDb();
  const item = {
    id: makeId('m'),
    name: String(payload.name || '').trim(),
    description: String(payload.description || '').trim(),
    category: payload.category || 'Main Course',
    course: payload.course || 'main',
    price: Math.round(Number(payload.price) || 100),
    isVeg: Boolean(payload.isVeg),
    available: Boolean(payload.available ?? true),
    popular: Boolean(payload.popular),
    spiceLevel: payload.spiceLevel || 'Medium',
  };
  db.menu.push(item);
  saveLocalDb(db);
  return { db, result: { item } };
}

export function localUpdateMenuItem(id, payload) {
  const db = loadLocalDb();
  const item = db.menu.find((m) => m.id === id);
  if (!item) throw new Error('Menu item not found.');
  for (const key of ['name', 'description', 'category', 'course', 'price', 'isVeg', 'available', 'popular', 'spiceLevel']) {
    if (payload[key] !== undefined) {
      item[key] = key === 'price' ? Math.max(1, Math.round(Number(payload[key]))) : payload[key];
    }
  }
  saveLocalDb(db);
  return { db, result: { item } };
}

export function localDeleteMenuItem(id) {
  const db = loadLocalDb();
  db.menu = db.menu.filter((m) => m.id !== id);
  saveLocalDb(db);
  return { db, result: { ok: true } };
}

export function localCreateExpense(payload) {
  const db = loadLocalDb();
  const expenseDate = payload.date || new Date().toISOString().slice(0, 10);
  const expense = {
    id: makeId('exp'),
    title: String(payload.title || '').trim(),
    category: payload.category || 'Ingredients',
    amount: Math.round(Number(payload.amount) || 0),
    date: expenseDate,
    createdAt: `${expenseDate}T12:00:00.000Z`,
    notes: String(payload.notes || '').trim(),
  };
  db.expenses.unshift(expense);
  saveLocalDb(db);
  return { db, result: { expense } };
}

export function localUpdateExpense(id, payload) {
  const db = loadLocalDb();
  const expense = db.expenses.find((e) => e.id === id);
  if (!expense) throw new Error('Expense not found.');
  if (payload.title !== undefined) expense.title = String(payload.title).trim();
  if (payload.category !== undefined) expense.category = payload.category;
  if (payload.amount !== undefined) expense.amount = Math.max(1, Math.round(Number(payload.amount)));
  if (payload.date !== undefined) {
    expense.date = payload.date;
    expense.createdAt = `${payload.date}T12:00:00.000Z`;
  }
  if (payload.notes !== undefined) expense.notes = String(payload.notes).trim();
  saveLocalDb(db);
  return { db, result: { expense } };
}

export function localDeleteExpense(id) {
  const db = loadLocalDb();
  db.expenses = db.expenses.filter((e) => e.id !== id);
  saveLocalDb(db);
  return { db, result: { ok: true } };
}
