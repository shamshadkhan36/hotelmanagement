import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  CheckCircle2,
  ChefHat,
  Clock,
  Minus,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Sparkles,
  X,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { useRestaurant } from '../context/RestaurantContext.jsx';
import {
  COURSE_LABELS,
  COURSE_ORDER,
  computeOrderTotals,
  formatINR,
  formatTime12h,
} from '../utils/format.js';

const CATEGORIES = ['All', 'Starters', 'Main Course', 'Breads & Rice', 'Beverages', 'Desserts'];

export function CustomerView({ tableId, onChangeTable, onNavigate }) {
  const { tables, menu, orders, kitchenTickets, placeOrder, updateOrder, pushToast } = useRestaurant();

  const [search, setSearch] = useState('');
  const [vegFilter, setVegFilter] = useState('all'); // all | veg | nonveg
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState({}); // { [menuItemId]: { item, qty, note } }
  const [cartOpen, setCartOpen] = useState(false);
  const [billOpen, setBillOpen] = useState(false);

  const [mobile, setMobile] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [tokenSuccess, setTokenSuccess] = useState(null);

  const activeOrder = useMemo(
    () => orders.find((o) => o.tableId === tableId && o.status === 'open'),
    [orders, tableId]
  );

  const tableTickets = useMemo(() => {
    if (!activeOrder) return [];
    return kitchenTickets
      .filter((kt) => kt.orderId === activeOrder.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [kitchenTickets, activeOrder]);

  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (vegFilter === 'veg' && !item.isVeg) return false;
      if (vegFilter === 'nonveg' && item.isVeg) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [menu, category, vegFilter, search]);

  const cartEntries = Object.values(cart).filter((c) => c.qty > 0);
  const cartCount = cartEntries.reduce((s, c) => s + c.qty, 0);
  const cartTotals = computeOrderTotals(
    cartEntries.map((c) => ({ price: c.item.price, qty: c.qty })),
    'flat',
    0,
    0.05
  );

  const addToCart = (item) => {
    if (!item.available) return;
    setCart((prev) => {
      const existing = prev[item.id];
      return {
        ...prev,
        [item.id]: {
          item,
          qty: (existing?.qty || 0) + 1,
          note: existing?.note || '',
        },
      };
    });
  };

  const changeQty = (itemId, delta) => {
    setCart((prev) => {
      const existing = prev[itemId];
      if (!existing) return prev;
      const nextQty = existing.qty + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return {
        ...prev,
        [itemId]: { ...existing, qty: nextQty },
      };
    });
  };

  const updateCartNote = (itemId, note) => {
    setCart((prev) => {
      if (!prev[itemId]) return prev;
      return {
        ...prev,
        [itemId]: { ...prev[itemId], note },
      };
    });
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (cartEntries.length === 0) return;

    const effectiveMobile = (mobile || activeOrder?.customerMobile || '').replace(/\D/g, '');
    if (!activeOrder && effectiveMobile.length < 10) {
      pushToast('Please enter a valid 10-digit mobile number to get your token.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await placeOrder({
        tableId,
        customerMobile: effectiveMobile,
        customerName: customerName || activeOrder?.customerName || '',
        notes: orderNotes,
        items: cartEntries.map((c) => ({
          menuItemId: c.item.id,
          name: c.item.name,
          price: c.item.price,
          qty: c.qty,
          course: c.item.course,
          isVeg: c.item.isVeg,
          note: c.note,
        })),
      });
      setCart({});
      setOrderNotes('');
      setCartOpen(false);
      setTokenSuccess({
        token: res.order.token,
        isAddon: res.isAddon,
        tableId,
      });
      pushToast(
        res.isAddon
          ? `Added to ${res.order.token}! Sent to kitchen.`
          : `Order placed! Your token is ${res.order.token}`
      );
    } catch {
      // toast handled in context
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestBill = async () => {
    if (!activeOrder) return;
    try {
      await updateOrder(activeOrder.id, { billRequested: true });
      pushToast(`Bill requested for Table ${tableId}. Staff notified!`);
    } catch {
      // handled
    }
  };

  const getTicketStatusLabel = (kt) => {
    if (kt.status === 'served') return { text: 'Served', bg: '#e6f6ee', color: '#1b7b4c' };
    const courseKeys = Object.keys(kt.courses || {});
    const readyCount = courseKeys.filter((k) => kt.courses[k]?.ready).length;
    if (readyCount === courseKeys.length && courseKeys.length > 0) {
      return { text: 'All Ready · Coming out', bg: '#efeafd', color: '#5c33cc' };
    }
    if (readyCount > 0) {
      const readyNames = courseKeys
        .filter((k) => kt.courses[k]?.ready)
        .map((k) => COURSE_LABELS[k]?.split(' ')[0] || k)
        .join(', ');
      return { text: `${readyNames} Ready`, bg: '#e6f6ee', color: '#1b7b4c' };
    }
    return { text: 'Preparing in Kitchen', bg: '#fdf2df', color: '#9c5a0d' };
  };

  return (
    <div className="page-warm-bg" style={{ paddingBottom: cartCount > 0 ? 96 : 36 }}>
      {/* Sticky Top Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          background: 'rgba(250, 243, 232, 0.92)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div
          style={{
            maxWidth: 520,
            margin: '0 auto',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              aria-label="Back to home"
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                border: '1px solid var(--border)',
                background: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--ink)',
              }}
            >
              <ArrowLeft size={18} />
            </button>
            <BrandLogo size="sm" onClick={() => onNavigate('/')} />
          </div>

          <select
            aria-label="Select table"
            value={tableId}
            onChange={(e) => onChangeTable(Number(e.target.value))}
            style={{
              background: 'var(--maroon)',
              color: '#fff',
              border: 'none',
              borderRadius: 999,
              padding: '8px 14px',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {(tables.length > 0 ? tables : Array.from({ length: 14 }, (_, i) => ({ id: i + 1, name: `Table ${i + 1}` }))).map(
              (t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              )
            )}
          </select>
        </div>
      </header>

      <div style={{ maxWidth: 520, margin: '0 auto', padding: '16px 16px 0' }}>
        {/* Token Success Banner */}
        {tokenSuccess && tokenSuccess.tableId === tableId && (
          <div
            className="warm-card"
            style={{
              padding: 18,
              marginBottom: 14,
              background: 'linear-gradient(135deg, #1d7a4f 0%, #155c3a 100%)',
              color: '#fff',
              border: 'none',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, opacity: 0.9, fontWeight: 600 }}>
                  <Sparkles size={14} />
                  {tokenSuccess.isAddon ? 'DISHES ADDED TO YOUR ORDER' : 'ORDER SENT TO KITCHEN'}
                </div>
                <div className="font-serif" style={{ fontSize: 28, fontWeight: 800, marginTop: 4 }}>
                  Token {tokenSuccess.token}
                </div>
                <p style={{ margin: '4px 0 0', fontSize: 13, opacity: 0.92 }}>
                  Table {tableId} · Feel free to add more dishes anytime below!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTokenSuccess(null)}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  borderRadius: 999,
                  width: 28,
                  height: 28,
                  color: '#fff',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={15} />
              </button>
            </div>
          </div>
        )}

        {/* Active Table Order Tracker */}
        {activeOrder && (
          <div className="warm-card" style={{ padding: 16, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', fontWeight: 600 }}>
                  Active Bill · Table {tableId}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                  <span className="font-serif" style={{ fontSize: 22, fontWeight: 800, color: 'var(--maroon)' }}>
                    {activeOrder.token}
                  </span>
                  <span style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
                    · {(() => {
                      const count = activeOrder.items.reduce((s, i) => s + i.qty, 0);
                      return `${count} ${count === 1 ? 'item' : 'items'}`;
                    })()} · {formatINR(activeOrder.totalInclGst)}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setBillOpen(true)}
                  style={{
                    background: '#f7ead7',
                    border: '1px solid #ecd8bd',
                    color: 'var(--maroon)',
                    borderRadius: 12,
                    padding: '8px 12px',
                    fontSize: 12.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Receipt size={14} /> Bill
                </button>
              </div>
            </div>

            {/* Live Kitchen Course Progress */}
            {tableTickets.length > 0 && (
              <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {tableTickets.map((kt) => {
                  const badge = getTicketStatusLabel(kt);
                  return (
                    <div
                      key={kt.id}
                      style={{
                        background: 'var(--surface-soft)',
                        borderRadius: 12,
                        padding: '10px 12px',
                        border: '1px solid var(--border)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700 }}>
                          <ChefHat size={14} color="var(--maroon)" />
                          <span>{kt.token}</span>
                          <span style={{ color: 'var(--ink-muted)', fontWeight: 500 }}>
                            · {formatTime12h(kt.createdAt)}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--ink-muted)',
                            marginTop: 2,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {kt.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}
                        </div>
                      </div>
                      <span
                        style={{
                          background: badge.bg,
                          color: badge.color,
                          borderRadius: 999,
                          padding: '4px 10px',
                          fontSize: 11,
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {badge.text}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                Pick more dishes below to add to this token anytime.
              </span>
              {activeOrder.billRequested ? (
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#5c33cc',
                    background: '#efeafd',
                    padding: '6px 10px',
                    borderRadius: 999,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    flexShrink: 0,
                  }}
                >
                  <CheckCircle2 size={13} /> Bill requested
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleRequestBill}
                  style={{
                    background: '#ffffff',
                    border: '1px solid var(--maroon)',
                    color: 'var(--maroon)',
                    borderRadius: 999,
                    padding: '6px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    flexShrink: 0,
                  }}
                >
                  <BellRing size={13} /> Request bill
                </button>
              )}
            </div>
          </div>
        )}

        {/* Search & Dietary Filters */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              color="var(--ink-muted)"
              style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search biryani, tandoori, naan, mojito..."
              style={{
                width: '100%',
                padding: '12px 14px 12px 40px',
                borderRadius: 16,
                border: '1px solid var(--border)',
                background: '#fff',
                fontSize: 14,
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All Dishes' },
              { id: 'veg', label: '🟢 Veg Only' },
              { id: 'nonveg', label: '🔺 Non-Veg' },
            ].map((f) => {
              const active = vegFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setVegFilter(f.id)}
                  style={{
                    padding: '7px 13px',
                    borderRadius: 999,
                    border: active ? '1px solid var(--maroon)' : '1px solid var(--border)',
                    background: active ? 'var(--maroon)' : '#fff',
                    color: active ? '#fff' : 'var(--ink)',
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Category Horizontal Tabs */}
          <div
            className="hide-scrollbar"
            style={{
              display: 'flex',
              gap: 8,
              overflowX: 'auto',
              paddingBottom: 4,
            }}
          >
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 999,
                    border: 'none',
                    background: active ? '#f7ead7' : 'rgba(255,255,255,0.65)',
                    color: active ? 'var(--maroon)' : 'var(--ink-muted)',
                    fontWeight: active ? 700 : 600,
                    fontSize: 13,
                    whiteSpace: 'nowrap',
                    boxShadow: active ? 'inset 0 0 0 1.5px var(--maroon)' : 'none',
                  }}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Menu List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredMenu.length === 0 ? (
            <div className="warm-card" style={{ padding: 28, textAlign: 'center', color: 'var(--ink-muted)' }}>
              No dishes match your filter.
            </div>
          ) : (
            filteredMenu.map((item) => {
              const inCart = cart[item.id];
              return (
                <div
                  key={item.id}
                  className="warm-card"
                  style={{
                    padding: '15px 16px',
                    opacity: item.available ? 1 : 0.6,
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className={`food-mark ${item.isVeg ? 'veg' : 'nonveg'}`} />
                      <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--ink)' }}>{item.name}</span>
                      {item.popular && (
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: 999,
                            background: '#fdf0da',
                            color: '#9d5b10',
                          }}
                        >
                          Bestseller
                        </span>
                      )}
                      {!item.available && (
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: '#f2e4e4',
                            color: '#9b2920',
                          }}
                        >
                          Sold Out
                        </span>
                      )}
                    </div>
                    <p
                      style={{
                        margin: '5px 0 8px',
                        fontSize: 12.5,
                        lineHeight: 1.45,
                        color: 'var(--ink-muted)',
                      }}
                    >
                      {item.description}
                    </p>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--ink)' }}>
                        {formatINR(item.price)}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          color: 'var(--ink-muted)',
                          background: 'var(--surface-soft)',
                          padding: '2px 8px',
                          borderRadius: 999,
                        }}
                      >
                        {item.course === 'starters'
                          ? 'Starter course'
                          : item.course === 'main'
                          ? 'Main course'
                          : 'Refreshment'}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'flex-end' }}>
                    {!item.available ? (
                      <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-muted)' }}>Unavailable</span>
                    ) : inCart ? (
                      <div
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          background: 'var(--maroon)',
                          color: '#fff',
                          borderRadius: 12,
                          overflow: 'hidden',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, -1)}
                          aria-label={`Decrease ${item.name}`}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#fff',
                            padding: '8px 10px',
                            display: 'flex',
                          }}
                        >
                          <Minus size={14} />
                        </button>
                        <span style={{ padding: '0 4px', fontSize: 14, fontWeight: 700 }}>{inCart.qty}</span>
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, 1)}
                          aria-label={`Increase ${item.name}`}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#fff',
                            padding: '8px 10px',
                            display: 'flex',
                          }}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        style={{
                          background: '#fff',
                          border: '1.5px solid var(--maroon)',
                          color: 'var(--maroon)',
                          borderRadius: 12,
                          padding: '8px 18px',
                          fontSize: 13.5,
                          fontWeight: 700,
                        }}
                      >
                        + Add
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Sticky Cart Bar */}
      {cartCount > 0 && (
        <div
          style={{
            position: 'fixed',
            bottom: 14,
            left: 16,
            right: 16,
            zIndex: 40,
            maxWidth: 500,
            margin: '0 auto',
          }}
        >
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            style={{
              width: '100%',
              background: 'linear-gradient(135deg, var(--maroon) 0%, var(--maroon-dark) 100%)',
              color: '#fff',
              border: 'none',
              borderRadius: 18,
              padding: '15px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxShadow: '0 14px 32px rgba(79, 18, 24, 0.35)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <ShoppingBag size={20} />
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>
                  {cartCount} {cartCount === 1 ? 'dish' : 'dishes'} selected
                </div>
                <div style={{ fontSize: 12, opacity: 0.86 }}>
                  Est. {formatINR(cartTotals.totalInclGst)} incl. 5% GST
                </div>
              </div>
            </div>
            <span style={{ fontSize: 14, fontWeight: 700 }}>
              {activeOrder ? 'Add to Order →' : 'Review & Order →'}
            </span>
          </button>
        </div>
      )}

      {/* Checkout / Cart Sheet Modal */}
      {cartOpen && (
        <div className="modal-backdrop" onClick={() => setCartOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <div>
                <h3 className="font-serif" style={{ margin: 0, fontSize: 22, color: 'var(--maroon)' }}>
                  {activeOrder ? `Add to ${activeOrder.token}` : `Your Order · Table ${tableId}`}
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--ink-muted)' }}>
                  Starters go to the kitchen first, followed by main course.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                style={{
                  border: 'none',
                  background: '#f7ead7',
                  borderRadius: 999,
                  width: 32,
                  height: 32,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handlePlaceOrder} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Cart Items */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 250, overflowY: 'auto' }}>
                {cartEntries.map(({ item, qty, note }) => (
                  <div
                    key={item.id}
                    style={{
                      background: 'var(--surface-soft)',
                      borderRadius: 14,
                      padding: '10px 12px',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className={`food-mark ${item.isVeg ? 'veg' : 'nonveg'}`} />
                        <div>
                          <div style={{ fontSize: 14, fontWeight: 700 }}>{item.name}</div>
                          <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                            {formatINR(item.price)} × {qty} = {formatINR(item.price * qty)}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, -1)}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 8,
                            border: '1px solid var(--border)',
                            background: '#fff',
                          }}
                        >
                          -
                        </button>
                        <span style={{ fontWeight: 700, minWidth: 18, textAlign: 'center' }}>{qty}</span>
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, 1)}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 8,
                            border: '1px solid var(--border)',
                            background: '#fff',
                          }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => updateCartNote(item.id, e.target.value)}
                      placeholder="Dish note (e.g., extra spicy, less oil)"
                      style={{
                        marginTop: 8,
                        width: '100%',
                        padding: '6px 10px',
                        fontSize: 12,
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: '#fff',
                      }}
                    />
                  </div>
                ))}
              </div>

              {/* Mobile & Name */}
              {!activeOrder ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                      placeholder="10-digit mobile"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 12,
                        border: '1px solid var(--border)',
                        fontSize: 14,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                      Your Name (optional)
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Aarav"
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 12,
                        border: '1px solid var(--border)',
                        fontSize: 14,
                      }}
                    />
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    background: '#f7ead7',
                    padding: '10px 12px',
                    borderRadius: 12,
                    fontSize: 12.5,
                    color: 'var(--maroon)',
                    fontWeight: 600,
                  }}
                >
                  Adding to open order {activeOrder.token} ({activeOrder.customerMobile || 'Guest'})
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                  Kitchen Instructions (optional)
                </label>
                <input
                  type="text"
                  value={orderNotes}
                  onChange={(e) => setOrderNotes(e.target.value)}
                  placeholder="Jain preparation, serve starters together..."
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    fontSize: 13.5,
                  }}
                />
              </div>

              {/* Totals */}
              <div
                style={{
                  borderTop: '1px dashed var(--border)',
                  paddingTop: 12,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 5,
                  fontSize: 13.5,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
                  <span>Subtotal (this batch)</span>
                  <span>{formatINR(cartTotals.subtotal)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
                  <span>GST (5%)</span>
                  <span>{formatINR(cartTotals.gstAmount)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 16 }}>
                  <span>Total</span>
                  <span>{formatINR(cartTotals.totalInclGst)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                style={{
                  width: '100%',
                  background: 'var(--maroon)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 14,
                  padding: '14px',
                  fontSize: 15.5,
                  fontWeight: 700,
                }}
              >
                {submitting
                  ? 'Sending to Kitchen...'
                  : activeOrder
                  ? `Send Add-on to Kitchen (${formatINR(cartTotals.totalInclGst)})`
                  : `Place Order & Get Token (${formatINR(cartTotals.totalInclGst)})`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Running Bill Summary Modal */}
      {billOpen && activeOrder && (
        <div className="modal-backdrop" onClick={() => setBillOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div>
                <h3 className="font-serif" style={{ margin: 0, fontSize: 22, color: 'var(--maroon)' }}>
                  Table {tableId} · {activeOrder.token}
                </h3>
                <div style={{ fontSize: 12, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                  <Clock size={12} /> Started {formatTime12h(activeOrder.createdAt)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBillOpen(false)}
                style={{
                  border: 'none',
                  background: '#f7ead7',
                  borderRadius: 999,
                  width: 32,
                  height: 32,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '12px 0' }}>
              {activeOrder.items.map((it) => (
                <div
                  key={it.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '6px 0',
                    fontSize: 14,
                  }}
                >
                  <span>
                    {it.name} <strong style={{ color: 'var(--ink-muted)' }}>× {it.qty}</strong>
                  </span>
                  <span style={{ fontWeight: 600 }}>{formatINR(it.price * it.qty)}</span>
                </div>
              ))}
            </div>

            <div style={{ padding: '12px 0', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
                <span>Item Subtotal</span>
                <span>{formatINR(activeOrder.subtotal)}</span>
              </div>
              {activeOrder.discountAmount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#1c8c4e', fontWeight: 600 }}>
                  <span>Discount {activeOrder.discountReason ? `(${activeOrder.discountReason})` : ''}</span>
                  <span>-{formatINR(activeOrder.discountAmount)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
                <span>GST (5% · CGST 2.5% + SGST 2.5%)</span>
                <span>{formatINR(activeOrder.gstAmount)}</span>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 18,
                  fontWeight: 800,
                  color: 'var(--maroon)',
                  paddingTop: 6,
                  borderTop: '1px dashed var(--border)',
                }}
              >
                <span>Grand Total</span>
                <span>{formatINR(activeOrder.totalInclGst)}</span>
              </div>
            </div>

            {!activeOrder.billRequested ? (
              <button
                type="button"
                onClick={async () => {
                  await handleRequestBill();
                  setBillOpen(false);
                }}
                style={{
                  width: '100%',
                  background: 'var(--maroon)',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 14,
                  padding: '13px',
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                Request Final Bill at Table
              </button>
            ) : (
              <div
                style={{
                  textAlign: 'center',
                  padding: 12,
                  borderRadius: 12,
                  background: '#efeafd',
                  color: '#5c33cc',
                  fontWeight: 700,
                  fontSize: 13.5,
                }}
              >
                ✓ Bill requested! Waiter will arrive at Table {tableId} shortly.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
