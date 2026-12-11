import React, { useMemo, useState } from 'react';
import { BellRing, CreditCard, Edit3, Plus, Receipt, Search } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext.jsx';
import { formatDateShort, formatINR, formatTime12h } from '../../utils/format.js';
import { OrderEditModal, ReceiptModal, SettlePaymentModal } from './OrderModals.jsx';

export function OrdersTab() {
  const { orders } = useRestaurant();
  const [statusFilter, setStatusFilter] = useState('open'); // open | paid | cancelled
  const [search, setSearch] = useState('');
  const [editingOrder, setEditingOrder] = useState(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [settlingOrder, setSettlingOrder] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);

  const counts = useMemo(() => {
    return {
      open: orders.filter((o) => o.status === 'open').length,
      paid: orders.filter((o) => o.status === 'paid').length,
      cancelled: orders.filter((o) => o.status === 'cancelled').length,
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    return orders
      .filter((o) => o.status === statusFilter)
      .filter((o) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          o.token.toLowerCase().includes(q) ||
          `table ${o.tableId}`.includes(q) ||
          (o.customerMobile || '').toLowerCase().includes(q) ||
          (o.customerName || '').toLowerCase().includes(q) ||
          o.items.some((i) => i.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [orders, statusFilter, search]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'open', label: `Open Bills (${counts.open})` },
            { id: 'paid', label: `Paid History (${counts.paid})` },
            { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
          ].map((t) => {
            const active = statusFilter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setStatusFilter(t.id)}
                style={{
                  padding: '9px 15px',
                  borderRadius: 999,
                  border: active ? '1px solid var(--maroon)' : '1px solid var(--border)',
                  background: active ? 'var(--maroon)' : '#fff',
                  color: active ? '#fff' : 'var(--ink)',
                  fontWeight: 700,
                  fontSize: 13,
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setCreatingNew(true)}
          style={{
            background: 'var(--maroon)',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            padding: '10px 16px',
            fontWeight: 700,
            fontSize: 13.5,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <Plus size={16} /> New Walk-in Order
        </button>
      </div>

      {/* Search */}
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
          placeholder="Search by token (T-1169), table, mobile, guest or dish..."
          style={{
            width: '100%',
            padding: '11px 14px 11px 40px',
            borderRadius: 14,
            border: '1px solid var(--border)',
            background: '#fff',
            fontSize: 13.5,
          }}
        />
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <div className="warm-card" style={{ padding: 32, textAlign: 'center', color: 'var(--ink-muted)' }}>
          No orders in this view.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filteredOrders.map((order) => (
            <div key={order.id} className="warm-card" style={{ padding: 16 }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="font-serif" style={{ fontSize: 20, fontWeight: 800, color: 'var(--maroon)' }}>
                      {order.token}
                    </span>
                    <span
                      style={{
                        background: '#f7ead7',
                        color: 'var(--ink)',
                        padding: '3px 10px',
                        borderRadius: 999,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      Table {order.tableId}
                    </span>
                    {order.billRequested && order.status === 'open' && (
                      <span
                        style={{
                          background: '#efeafd',
                          color: '#5c33cc',
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: 11.5,
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        <BellRing size={11} /> Bill Requested
                      </span>
                    )}
                    {order.status === 'paid' && order.paymentMode && (
                      <span
                        style={{
                          background: '#e3f7ed',
                          color: '#1b7b4c',
                          padding: '3px 10px',
                          borderRadius: 999,
                          fontSize: 11.5,
                          fontWeight: 700,
                        }}
                      >
                        Paid · {order.paymentMode}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 4 }}>
                    {formatDateShort(order.createdAt)} · {formatTime12h(order.createdAt)} ·{' '}
                    {order.customerName ? `${order.customerName} (${order.customerMobile})` : order.customerMobile || 'Guest'}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--ink)' }}>
                    {formatINR(order.totalInclGst)}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                    incl. {formatINR(order.gstAmount)} GST
                    {order.discountAmount > 0 ? ` · -${formatINR(order.discountAmount)} disc.` : ''}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 10,
                  paddingTop: 10,
                  borderTop: '1px dashed var(--border)',
                  fontSize: 13,
                  color: 'var(--ink-muted)',
                }}
              >
                {order.items.map((i) => `${i.name} ×${i.qty}`).join(' · ')}
              </div>

              <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {order.status === 'open' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setEditingOrder(order)}
                      style={{
                        background: '#f7ead7',
                        color: 'var(--maroon)',
                        border: '1px solid #ecd8bd',
                        borderRadius: 10,
                        padding: '8px 13px',
                        fontSize: 12.5,
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <Edit3 size={13} /> Edit / Discount
                    </button>
                    <button
                      type="button"
                      onClick={() => setSettlingOrder(order)}
                      style={{
                        background: '#249b66',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 10,
                        padding: '8px 14px',
                        fontSize: 12.5,
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                      }}
                    >
                      <CreditCard size={13} /> Settle Bill
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setReceiptOrder(order)}
                  style={{
                    background: '#fff',
                    color: 'var(--ink)',
                    border: '1px solid var(--border)',
                    borderRadius: 10,
                    padding: '8px 13px',
                    fontSize: 12.5,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Receipt size={13} /> Receipt / Print
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editingOrder && (
        <OrderEditModal order={editingOrder} onClose={() => setEditingOrder(null)} />
      )}
      {creatingNew && (
        <OrderEditModal initialTableId={1} onClose={() => setCreatingNew(false)} />
      )}
      {settlingOrder && (
        <SettlePaymentModal order={settlingOrder} onClose={() => setSettlingOrder(null)} />
      )}
      {receiptOrder && (
        <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
      )}
    </div>
  );
}
