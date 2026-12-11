import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadDb, saveDb, resetDb } from './store.js';
import { computeOrderTotals } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

let db = loadDb();
const sseClients = new Set();

function broadcast(eventName, payload = {}) {
  const data = JSON.stringify({ ...payload, state: db, ts: Date.now() });
  for (const res of sseClients) {
    try {
      res.write(`event: ${eventName}\n`);
      res.write(`data: ${data}\n\n`);
    } catch {
      sseClients.delete(res);
    }
  }
}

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

// SSE live updates stream
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, ts: Date.now() })}\n\n`);
  sseClients.add(res);

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(heartbeat);
      sseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Get full state
app.get('/api/state', (_req, res) => {
  res.json(db);
});

// Create or append to table order ("Add more anytime")
app.post('/api/orders', (req, res) => {
  const { tableId, customerMobile = '', customerName = '', notes = '', items = [] } = req.body || {};
  const numericTableId = Number(tableId);
  if (!numericTableId || numericTableId < 1 || numericTableId > 14) {
    return res.status(400).json({ error: 'Valid tableId (1-14) is required.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Order must contain at least one dish.' });
  }

  // Normalize items from authoritative menu prices when possible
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

  if (normalizedItems.length === 0) {
    return res.status(400).json({ error: 'Order must contain valid item quantities.' });
  }

  const now = new Date().toISOString();
  let existingOpenOrder = db.orders.find(
    (o) => o.tableId === numericTableId && o.status === 'open'
  );

  let isAddon = false;
  if (existingOpenOrder) {
    isAddon = true;
    // Merge items into existing order bill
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
    const totals = computeOrderTotals(
      existingOpenOrder.items,
      existingOpenOrder.discountType,
      existingOpenOrder.discountValue,
      existingOpenOrder.gstRate || 0.05
    );
    Object.assign(existingOpenOrder, totals);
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

  // Create a new kitchen ticket for the newly placed items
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

  saveDb(db);
  broadcast('new_kitchen_ticket', {
    orderId: existingOpenOrder.id,
    ticketId: ticket.id,
    tableId: numericTableId,
    token: ticket.token,
  });

  res.status(201).json({ order: existingOpenOrder, ticket, isAddon });
});

// Update / Edit an existing order (items, discounts, table transfer, billRequested, cancel)
app.patch('/api/orders/:id', (req, res) => {
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }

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
  } = req.body || {};

  const now = new Date().toISOString();

  if (tableId !== undefined) {
    const newTableId = Number(tableId);
    if (newTableId >= 1 && newTableId <= 14 && newTableId !== order.tableId) {
      const clash = db.orders.find((o) => o.tableId === newTableId && o.status === 'open' && o.id !== order.id);
      if (clash) {
        return res.status(409).json({ error: `Table ${newTableId} already has an open bill (${clash.token}).` });
      }
      order.tableId = newTableId;
      for (const kt of db.kitchenTickets) {
        if (kt.orderId === order.id && kt.status === 'active') {
          kt.tableId = newTableId;
        }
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

  const totals = computeOrderTotals(
    order.items,
    order.discountType,
    order.discountValue,
    order.gstRate || 0.05
  );
  Object.assign(order, totals);
  order.updatedAt = now;

  saveDb(db);
  broadcast('state_updated', { orderId: order.id });
  res.json({ order });
});

// Settle / Pay an order
app.post('/api/orders/:id/pay', (req, res) => {
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  const { paymentMode = 'UPI' } = req.body || {};
  const validModes = ['UPI', 'Cash', 'Card'];
  if (!validModes.includes(paymentMode)) {
    return res.status(400).json({ error: 'Invalid payment mode.' });
  }

  const now = new Date().toISOString();
  order.status = 'paid';
  order.paymentMode = paymentMode;
  order.billRequested = false;
  order.paidAt = now;
  order.updatedAt = now;

  // Close any open kitchen tickets when bill is settled
  for (const kt of db.kitchenTickets) {
    if (kt.orderId === order.id && kt.status === 'active') {
      kt.status = 'served';
      kt.servedAt = now;
      for (const cKey of Object.keys(kt.courses)) {
        if (!kt.courses[cKey].ready) {
          kt.courses[cKey] = { ready: true, readyAt: now };
        }
      }
    }
  }

  saveDb(db);
  broadcast('state_updated', { orderId: order.id });
  res.json({ order });
});

// Kitchen Display: mark a course ready
app.patch('/api/kitchen/:id/course', (req, res) => {
  const ticket = db.kitchenTickets.find((t) => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Kitchen ticket not found.' });
  }
  const { course, ready = true } = req.body || {};
  if (!course || !ticket.courses[course]) {
    return res.status(400).json({ error: 'Course not found in ticket.' });
  }
  ticket.courses[course] = {
    ready: Boolean(ready),
    readyAt: ready ? new Date().toISOString() : undefined,
  };
  saveDb(db);
  broadcast('state_updated', { ticketId: ticket.id });
  res.json({ ticket });
});

// Kitchen Display: Serve & close ticket
app.post('/api/kitchen/:id/serve', (req, res) => {
  const ticket = db.kitchenTickets.find((t) => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Kitchen ticket not found.' });
  }
  const now = new Date().toISOString();
  for (const cKey of Object.keys(ticket.courses)) {
    if (!ticket.courses[cKey].ready) {
      ticket.courses[cKey] = { ready: true, readyAt: now };
    }
  }
  ticket.status = 'served';
  ticket.servedAt = now;
  saveDb(db);
  broadcast('state_updated', { ticketId: ticket.id });
  res.json({ ticket });
});

// Kitchen Display: Reopen recently served ticket
app.post('/api/kitchen/:id/reopen', (req, res) => {
  const ticket = db.kitchenTickets.find((t) => t.id === req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Kitchen ticket not found.' });
  }
  ticket.status = 'active';
  ticket.servedAt = null;
  saveDb(db);
  broadcast('state_updated', { ticketId: ticket.id });
  res.json({ ticket });
});

// Menu CRUD
app.post('/api/menu', (req, res) => {
  const { name, description = '', category = 'Main Course', course = 'main', price, isVeg = true, available = true, popular = false, spiceLevel = 'Medium' } = req.body || {};
  if (!name || Number(price) <= 0) {
    return res.status(400).json({ error: 'Dish name and positive price are required.' });
  }
  const item = {
    id: makeId('m'),
    name: String(name).trim(),
    description: String(description).trim(),
    category,
    course,
    price: Math.round(Number(price)),
    isVeg: Boolean(isVeg),
    available: Boolean(available),
    popular: Boolean(popular),
    spiceLevel,
  };
  db.menu.push(item);
  saveDb(db);
  broadcast('state_updated', { menuId: item.id });
  res.status(201).json({ item });
});

app.patch('/api/menu/:id', (req, res) => {
  const item = db.menu.find((m) => m.id === req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Menu item not found.' });
  }
  const allowed = ['name', 'description', 'category', 'course', 'price', 'isVeg', 'available', 'popular', 'spiceLevel'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      item[key] = key === 'price' ? Math.max(1, Math.round(Number(req.body[key]))) : req.body[key];
    }
  }
  saveDb(db);
  broadcast('state_updated', { menuId: item.id });
  res.json({ item });
});

app.delete('/api/menu/:id', (req, res) => {
  const idx = db.menu.findIndex((m) => m.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Menu item not found.' });
  }
  db.menu.splice(idx, 1);
  saveDb(db);
  broadcast('state_updated');
  res.json({ ok: true });
});

// Expenses CRUD
app.post('/api/expenses', (req, res) => {
  const { title, category = 'Ingredients', amount, date, notes = '' } = req.body || {};
  if (!title || Number(amount) <= 0) {
    return res.status(400).json({ error: 'Expense title and positive amount are required.' });
  }
  const expenseDate = date || new Date().toISOString().slice(0, 10);
  const expense = {
    id: makeId('exp'),
    title: String(title).trim(),
    category,
    amount: Math.round(Number(amount)),
    date: expenseDate,
    createdAt: `${expenseDate}T12:00:00.000Z`,
    notes: String(notes).trim(),
  };
  db.expenses.unshift(expense);
  saveDb(db);
  broadcast('state_updated', { expenseId: expense.id });
  res.status(201).json({ expense });
});

app.patch('/api/expenses/:id', (req, res) => {
  const expense = db.expenses.find((e) => e.id === req.params.id);
  if (!expense) {
    return res.status(404).json({ error: 'Expense not found.' });
  }
  const { title, category, amount, date, notes } = req.body || {};
  if (title !== undefined) expense.title = String(title).trim();
  if (category !== undefined) expense.category = category;
  if (amount !== undefined) expense.amount = Math.max(1, Math.round(Number(amount)));
  if (date !== undefined) {
    expense.date = date;
    expense.createdAt = `${date}T12:00:00.000Z`;
  }
  if (notes !== undefined) expense.notes = String(notes).trim();
  saveDb(db);
  broadcast('state_updated', { expenseId: expense.id });
  res.json({ expense });
});

app.delete('/api/expenses/:id', (req, res) => {
  const idx = db.expenses.findIndex((e) => e.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Expense not found.' });
  }
  db.expenses.splice(idx, 1);
  saveDb(db);
  broadcast('state_updated');
  res.json({ ok: true });
});

// Reset demo data
app.post('/api/reset', (_req, res) => {
  db = resetDb();
  broadcast('state_updated', { reset: true });
  res.json(db);
});

// Serve built frontend in production
const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Dawat On Plate API server listening on http://localhost:${PORT}`);
});
