import React, { useMemo, useState } from 'react';
import { Minus, Plus, Printer, Trash2, X } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext.jsx';
import { computeOrderTotals, formatDateShort, formatINR, formatTime12h } from '../../utils/format.js';

export function OrderEditModal({ order, initialTableId, onClose }) {
  const { menu, tables, orders, placeOrder, updateOrder, pushToast } = useRestaurant();
  const isNewWalkIn = !order;

  const [tableId, setTableId] = useState(order?.tableId || initialTableId || 1);
  const [customerMobile, setCustomerMobile] = useState(order?.customerMobile || '');
  const [customerName, setCustomerName] = useState(order?.customerName || '');
  const [notes, setNotes] = useState(order?.notes || '');
  const [items, setItems] = useState(order?.items ? order.items.map((i) => ({ ...i })) : []);
  const [discountType, setDiscountType] = useState(order?.discountType || 'flat');
  const [discountValue, setDiscountValue] = useState(order?.discountValue || 0);
  const [discountReason, setDiscountReason] = useState(order?.discountReason || '');
  const [sendAddedToKitchen, setSendAddedToKitchen] = useState(true);
  const [addDishId, setAddDishId] = useState(menu[0]?.id || '');
  const [saving, setSaving] = useState(false);

  const totals = useMemo(
    () => computeOrderTotals(items, discountType, discountValue, 0.05),
    [items, discountType, discountValue]
  );

  const addMenuDish = () => {
    const dish = menu.find((m) => m.id === addDishId);
    if (!dish) return;
    setItems((prev) => {
      const idx = prev.findIndex((p) => p.menuItemId === dish.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          menuItemId: dish.id,
          name: dish.name,
          price: dish.price,
          qty: 1,
          course: dish.course,
          isVeg: dish.isVeg,
          note: '',
        },
      ];
    });
  };

  const changeQty = (idx, delta) => {
    setItems((prev) => {
      const copy = [...prev];
      const next = copy[idx].qty + delta;
      if (next <= 0) {
        copy.splice(idx, 1);
      } else {
        copy[idx] = { ...copy[idx], qty: next };
      }
      return copy;
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (items.length === 0) {
      pushToast('Order must have at least one dish.', 'error');
      return;
    }
    setSaving(true);
    try {
      if (isNewWalkIn) {
        const res = await placeOrder({
          tableId,
          customerMobile: customerMobile || 'Walk-in',
          customerName: customerName || 'Walk-in Guest',
          notes,
          items,
        });
        if (Number(discountValue) > 0) {
          await updateOrder(res.order.id, {
            discountType,
            discountValue: Number(discountValue),
            discountReason,
          });
        }
        pushToast(`Created ${res.order.token} for Table ${tableId}`);
      } else {
        await updateOrder(order.id, {
          tableId,
          customerMobile,
          customerName,
          notes,
          items,
          discountType,
          discountValue: Number(discountValue) || 0,
          discountReason,
          sendAddedToKitchen,
        });
        pushToast(`Updated ${order.token}`);
      }
      onClose();
    } catch {
      // handled
    } finally {
      setSaving(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!order) return;
    setSaving(true);
    try {
      await updateOrder(order.id, { status: 'cancelled' });
      pushToast(`Cancelled ${order.token}`);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const occupiedOtherTables = new Set(
    orders.filter((o) => o.status === 'open' && o.id !== order?.id).map((o) => o.tableId)
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 className="font-serif" style={{ margin: 0, fontSize: 22, color: 'var(--maroon)' }}>
              {isNewWalkIn ? `New Walk-in Order · Table ${tableId}` : `Edit Order · ${order.token}`}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--ink-muted)' }}>
              Modify dishes, transfer table, or apply bill discounts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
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

        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Table</label>
              <select
                value={tableId}
                onChange={(e) => setTableId(Number(e.target.value))}
                style={{
                  width: '100%',
                  padding: '9px 10px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                }}
              >
                {tables.map((t) => (
                  <option key={t.id} value={t.id} disabled={occupiedOtherTables.has(t.id)}>
                    {t.name} {occupiedOtherTables.has(t.id) ? '(Occupied)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Mobile</label>
              <input
                type="text"
                value={customerMobile}
                onChange={(e) => setCustomerMobile(e.target.value)}
                placeholder="Mobile / Walk-in"
                style={{
                  width: '100%',
                  padding: '9px 10px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Guest Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Optional"
                style={{
                  width: '100%',
                  padding: '9px 10px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                }}
              />
            </div>
          </div>

          {/* Add Dish Bar */}
          <div style={{ display: 'flex', gap: 8 }}>
            <select
              value={addDishId}
              onChange={(e) => setAddDishId(e.target.value)}
              style={{
                flex: 1,
                padding: '9px 10px',
                borderRadius: 10,
                border: '1px solid var(--border)',
              }}
            >
              {menu.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({formatINR(m.price)}) {!m.available ? '· Sold Out' : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addMenuDish}
              style={{
                background: '#f7ead7',
                border: '1px solid #ecd8bd',
                color: 'var(--maroon)',
                borderRadius: 10,
                padding: '9px 14px',
                fontWeight: 700,
                fontSize: 13,
              }}
            >
              + Add Dish
            </button>
          </div>

          {/* Items List */}
          <div
            style={{
              background: 'var(--surface-soft)',
              borderRadius: 14,
              border: '1px solid var(--border)',
              padding: 10,
              maxHeight: 200,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            {items.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 14, color: 'var(--ink-muted)', fontSize: 13 }}>
                No dishes added yet. Pick a dish above.
              </div>
            ) : (
              items.map((it, idx) => (
                <div
                  key={`${it.id}-${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                    background: '#fff',
                    padding: '8px 10px',
                    borderRadius: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13.5, fontWeight: 700 }}>{it.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                      {formatINR(it.price)} × {it.qty} = {formatINR(it.price * it.qty)}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => changeQty(idx, -1)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: '#fff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Minus size={13} />
                    </button>
                    <span style={{ fontWeight: 700, minWidth: 18, textAlign: 'center' }}>{it.qty}</span>
                    <button
                      type="button"
                      onClick={() => changeQty(idx, 1)}
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 8,
                        border: '1px solid var(--border)',
                        background: '#fff',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Plus size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => changeQty(idx, -it.qty)}
                      title="Remove item"
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 8,
                        border: 'none',
                        background: '#fdeceb',
                        color: '#b82924',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {!isNewWalkIn && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={sendAddedToKitchen}
                onChange={(e) => setSendAddedToKitchen(e.target.checked)}
              />
              Send any newly added quantities to Kitchen Display
            </label>
          )}

          {/* Discount Controls */}
          <div
            style={{
              background: '#fbf6ef',
              borderRadius: 14,
              padding: 12,
              border: '1px solid var(--border)',
              display: 'grid',
              gridTemplateColumns: '110px 100px 1fr',
              gap: 8,
              alignItems: 'end',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                Discount Type
              </label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  fontSize: 13,
                }}
              >
                <option value="flat">Flat (₹)</option>
                <option value="percent">Percent (%)</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                Value
              </label>
              <input
                type="number"
                min={0}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  fontSize: 13,
                }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                Reason
              </label>
              <input
                type="text"
                value={discountReason}
                onChange={(e) => setDiscountReason(e.target.value)}
                placeholder="e.g. Regular guest, Promo"
                style={{
                  width: '100%',
                  padding: '8px 10px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          {/* Totals Summary */}
          <div style={{ fontSize: 13.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
              <span>Subtotal</span>
              <span>{formatINR(totals.subtotal)}</span>
            </div>
            {totals.discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#1c8c4e', fontWeight: 600 }}>
                <span>Discount</span>
                <span>-{formatINR(totals.discountAmount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
              <span>GST (5%)</span>
              <span>{formatINR(totals.gstAmount)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 800 }}>
              <span>Grand Total</span>
              <span>{formatINR(totals.totalInclGst)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', marginTop: 4 }}>
            {!isNewWalkIn && order.status === 'open' && (
              <button
                type="button"
                disabled={saving}
                onClick={handleCancelOrder}
                style={{
                  background: '#fdeceb',
                  color: '#b82924',
                  border: 'none',
                  borderRadius: 12,
                  padding: '11px 16px',
                  fontSize: 13.5,
                  fontWeight: 700,
                }}
              >
                Void / Cancel Order
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              style={{
                flex: 1,
                background: 'var(--maroon)',
                color: '#fff',
                border: 'none',
                borderRadius: 12,
                padding: '12px 18px',
                fontSize: 14.5,
                fontWeight: 700,
              }}
            >
              {saving ? 'Saving...' : isNewWalkIn ? 'Create Order & Send to KDS' : 'Save Order Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function SettlePaymentModal({ order, onClose }) {
  const { payOrder, pushToast } = useRestaurant();
  const [mode, setMode] = useState('UPI');
  const [submitting, setSubmitting] = useState(false);

  if (!order) return null;

  const handlePay = async () => {
    setSubmitting(true);
    try {
      await payOrder(order.id, mode);
      pushToast(`Settled ${order.token} (${formatINR(order.totalInclGst)}) via ${mode}!`);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <h3 className="font-serif" style={{ margin: 0, fontSize: 22, color: 'var(--maroon)' }}>
              Settle Bill · Table {order.tableId}
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--ink-muted)' }}>
              Token {order.token} · {order.customerName || order.customerMobile || 'Guest'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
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

        <div
          style={{
            background: 'var(--surface-soft)',
            borderRadius: 16,
            padding: 14,
            border: '1px solid var(--border)',
            marginBottom: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            fontSize: 13.5,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
            <span>Subtotal ({order.items.reduce((s, i) => s + i.qty, 0)} items)</span>
            <span>{formatINR(order.subtotal)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#1c8c4e', fontWeight: 600 }}>
              <span>Discount</span>
              <span>-{formatINR(order.discountAmount)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)' }}>
            <span>GST (5%)</span>
            <span>{formatINR(order.gstAmount)}</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 20,
              fontWeight: 800,
              color: 'var(--maroon)',
              paddingTop: 8,
              borderTop: '1px dashed var(--border)',
            }}
          >
            <span>Payable</span>
            <span>{formatINR(order.totalInclGst)}</span>
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Select Payment Mode</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            {['UPI', 'Cash', 'Card'].map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMode(m)}
                  style={{
                    padding: '12px 10px',
                    borderRadius: 14,
                    border: active ? '2px solid var(--maroon)' : '1px solid var(--border)',
                    background: active ? '#f7ead7' : '#fff',
                    color: active ? 'var(--maroon)' : 'var(--ink)',
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  {m === 'UPI' ? '📱 UPI' : m === 'Cash' ? '💵 Cash' : '💳 Card'}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handlePay}
          style={{
            width: '100%',
            background: '#249b66',
            color: '#fff',
            border: 'none',
            borderRadius: 14,
            padding: '14px',
            fontSize: 15.5,
            fontWeight: 700,
          }}
        >
          {submitting ? 'Settling...' : `Collect ${formatINR(order.totalInclGst)} & Close Table`}
        </button>
      </div>
    </div>
  );
}

export function ReceiptModal({ order, onClose }) {
  if (!order) return null;
  const cgst = Math.round((order.gstAmount || 0) / 2);
  const sgst = (order.gstAmount || 0) - cgst;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel print-only-sheet" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
        <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>TAX INVOICE PREVIEW</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                background: 'var(--maroon)',
                color: '#fff',
                border: 'none',
                borderRadius: 10,
                padding: '7px 12px',
                fontSize: 12.5,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Printer size={14} /> Print
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                border: 'none',
                background: '#f7ead7',
                borderRadius: 999,
                width: 30,
                height: 30,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div
          style={{
            border: '1px dashed #d5c5b8',
            borderRadius: 14,
            padding: 18,
            background: '#fffcf8',
            fontSize: 13,
          }}
        >
          <div style={{ textAlign: 'center', borderBottom: '1px dashed #d5c5b8', paddingBottom: 12, marginBottom: 12 }}>
            <div className="font-serif" style={{ fontSize: 22, fontWeight: 800, color: 'var(--maroon)' }}>
              Dawat On Plate
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 2 }}>
              Rich, aromatic, and full of tradition
            </div>
            <div style={{ fontSize: 11, color: 'var(--ink-muted)', marginTop: 2 }}>
              GSTIN: 27AABCD1234E1Z5 · Demo Receipt
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
            <span><strong>Token:</strong> {order.token}</span>
            <span><strong>Table:</strong> {order.tableId}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 10, color: 'var(--ink-muted)' }}>
            <span>{formatDateShort(order.createdAt)} · {formatTime12h(order.createdAt)}</span>
            <span>{order.customerMobile || 'Guest'}</span>
          </div>

          <div style={{ borderTop: '1px dashed #d5c5b8', borderBottom: '1px dashed #d5c5b8', padding: '10px 0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 11.5, marginBottom: 6, color: 'var(--ink-muted)' }}>
              <span>ITEM</span>
              <span>AMOUNT</span>
            </div>
            {order.items.map((it) => (
              <div key={it.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                <span>{it.name} × {it.qty}</span>
                <span>{formatINR(it.price * it.qty)}</span>
              </div>
            ))}
          </div>

          <div style={{ paddingTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal</span>
              <span>{formatINR(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#1c8c4e' }}>
                <span>Discount {order.discountReason ? `(${order.discountReason})` : ''}</span>
                <span>-{formatINR(order.discountAmount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ink-muted)' }}>
              <span>CGST (2.5%)</span>
              <span>{formatINR(cgst)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ink-muted)' }}>
              <span>SGST (2.5%)</span>
              <span>{formatINR(sgst)}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 17,
                fontWeight: 800,
                borderTop: '1px dashed #d5c5b8',
                paddingTop: 8,
                marginTop: 4,
                color: 'var(--maroon)',
              }}
            >
              <span>TOTAL</span>
              <span>{formatINR(order.totalInclGst)}</span>
            </div>
          </div>

          <div style={{ textAlign: 'center', marginTop: 12, fontSize: 12, color: 'var(--ink-muted)' }}>
            {order.status === 'paid'
              ? `Paid via ${order.paymentMode} · Thank you for dining with us!`
              : 'Status: Open Bill (Unpaid)'}
          </div>
        </div>
      </div>
    </div>
  );
}
