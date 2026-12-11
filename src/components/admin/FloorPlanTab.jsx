import React, { useMemo, useState } from 'react';
import { BellRing, Clock, CreditCard, Edit3, ExternalLink, Plus, Receipt, Users } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext.jsx';
import { formatINR, getElapsedMinutes } from '../../utils/format.js';
import { OrderEditModal, ReceiptModal, SettlePaymentModal } from './OrderModals.jsx';

export function FloorPlanTab() {
  const { tables, orders, kitchenTickets } = useRestaurant();
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [newWalkInTable, setNewWalkInTable] = useState(null);
  const [settlingOrder, setSettlingOrder] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);

  const openOrderByTable = useMemo(() => {
    const map = new Map();
    for (const o of orders) {
      if (o.status === 'open') map.set(o.tableId, o);
    }
    return map;
  }, [orders]);

  const getTableKitchenState = (orderId) => {
    if (!orderId) return null;
    const tickets = kitchenTickets.filter((kt) => kt.orderId === orderId);
    if (tickets.length === 0) return 'served';
    const hasActive = tickets.some((t) => t.status === 'active');
    if (!hasActive) return 'served';
    const allCoursesReady = tickets
      .filter((t) => t.status === 'active')
      .every((t) => Object.values(t.courses || {}).every((c) => c.ready));
    return allCoursesReady ? 'ready' : 'cooking';
  };

  const zones = ['Main Hall', 'Family Lounge', 'Courtyard'];
  const selectedOrder = selectedTableId ? openOrderByTable.get(selectedTableId) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Legend */}
      <div
        className="warm-card"
        style={{
          padding: '12px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12.5, fontWeight: 600 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#d7c6b6' }} />
            Available
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#e59833' }} />
            Preparing / Eating
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#249b66' }} />
            Food Ready
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#6e45e2' }} />
            Bill Requested
          </span>
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
          {openOrderByTable.size} of {tables.length} tables occupied
        </div>
      </div>

      {zones.map((zone) => {
        const zoneTables = tables.filter((t) => t.zone === zone);
        return (
          <div key={zone} className="warm-card" style={{ padding: 18 }}>
            <h3 style={{ margin: '0 0 14px', fontSize: 16, fontWeight: 700, color: 'var(--maroon)' }}>
              {zone}
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                gap: 12,
              }}
            >
              {zoneTables.map((t) => {
                const order = openOrderByTable.get(t.id);
                const kState = getTableKitchenState(order?.id);
                const mins = order ? getElapsedMinutes(order.createdAt) : 0;

                let borderColor = 'var(--border)';
                let bg = '#fffcf8';
                let badge = { text: 'Available', bg: '#f3ebe2', color: '#6c5a55' };

                if (order) {
                  if (order.billRequested) {
                    borderColor = '#6e45e2';
                    bg = '#f8f5ff';
                    badge = { text: 'Bill Requested', bg: '#efeafd', color: '#5c33cc' };
                  } else if (kState === 'ready') {
                    borderColor = '#249b66';
                    bg = '#f3fbf7';
                    badge = { text: 'Food Ready', bg: '#e3f7ed', color: '#1b7b4c' };
                  } else if (kState === 'served') {
                    borderColor = 'var(--maroon)';
                    bg = '#fdf7f4';
                    badge = { text: 'Eating', bg: '#f7ead7', color: 'var(--maroon)' };
                  } else {
                    borderColor = '#e59833';
                    bg = '#fffaf2';
                    badge = { text: 'In Kitchen', bg: '#fdf0da', color: '#9c5a0d' };
                  }
                }

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      if (order) {
                        setSelectedTableId(t.id);
                      } else {
                        setNewWalkInTable(t.id);
                      }
                    }}
                    style={{
                      textAlign: 'left',
                      background: bg,
                      border: `2px solid ${borderColor}`,
                      borderRadius: 18,
                      padding: 14,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      minHeight: 126,
                      transition: 'transform 0.14s ease',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                      <span className="font-serif" style={{ fontSize: 18, fontWeight: 800, color: 'var(--ink)' }}>
                        {t.name}
                      </span>
                      <span
                        style={{
                          fontSize: 11,
                          color: 'var(--ink-muted)',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                        }}
                      >
                        <Users size={11} /> {t.capacity}
                      </span>
                    </div>

                    {order ? (
                      <div style={{ marginTop: 10, width: '100%' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--maroon)' }}>
                            {order.token}
                          </span>
                          <span style={{ fontSize: 11.5, color: 'var(--ink-muted)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Clock size={11} /> {mins}m
                          </span>
                        </div>
                        <div style={{ fontSize: 17, fontWeight: 800, margin: '4px 0 8px' }}>
                          {formatINR(order.totalInclGst)}
                        </div>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 9px',
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            background: badge.bg,
                            color: badge.color,
                          }}
                        >
                          {badge.text}
                        </span>
                      </div>
                    ) : (
                      <div style={{ marginTop: 16 }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '4px 10px',
                            borderRadius: 999,
                            fontSize: 11.5,
                            fontWeight: 700,
                            background: badge.bg,
                            color: badge.color,
                          }}
                        >
                          <Plus size={12} /> Walk-in Order
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Quick Action Modal for Occupied Table */}
      {selectedTableId && selectedOrder && (
        <div className="modal-backdrop" onClick={() => setSelectedTableId(null)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <h3 className="font-serif" style={{ margin: 0, fontSize: 24, color: 'var(--maroon)' }}>
                  Table {selectedTableId} · {selectedOrder.token}
                </h3>
                <div style={{ fontSize: 13, color: 'var(--ink-muted)', marginTop: 2 }}>
                  {selectedOrder.customerName || 'Guest'} · {selectedOrder.customerMobile || 'No mobile'}
                </div>
              </div>
              {selectedOrder.billRequested && (
                <span
                  style={{
                    background: '#efeafd',
                    color: '#5c33cc',
                    padding: '4px 10px',
                    borderRadius: 999,
                    fontSize: 11.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <BellRing size={12} /> Bill Requested
                </span>
              )}
            </div>

            <div
              style={{
                background: 'var(--surface-soft)',
                borderRadius: 14,
                padding: 12,
                border: '1px solid var(--border)',
                marginBottom: 16,
                maxHeight: 200,
                overflowY: 'auto',
              }}
            >
              {selectedOrder.items.map((it) => (
                <div
                  key={it.id}
                  style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontSize: 13.5 }}
                >
                  <span>
                    {it.name} <strong>× {it.qty}</strong>
                  </span>
                  <span style={{ fontWeight: 600 }}>{formatINR(it.price * it.qty)}</span>
                </div>
              ))}
              <div
                style={{
                  borderTop: '1px dashed var(--border)',
                  marginTop: 8,
                  paddingTop: 8,
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontWeight: 800,
                  fontSize: 15.5,
                }}
              >
                <span>Total (incl. 5% GST)</span>
                <span>{formatINR(selectedOrder.totalInclGst)}</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                onClick={() => {
                  const o = selectedOrder;
                  setSelectedTableId(null);
                  setEditingOrder(o);
                }}
                style={{
                  background: '#f7ead7',
                  color: 'var(--maroon)',
                  border: '1px solid #ecd8bd',
                  borderRadius: 12,
                  padding: '12px',
                  fontWeight: 700,
                  fontSize: 13.5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Edit3 size={15} /> Edit / Discount
              </button>

              <button
                type="button"
                onClick={() => {
                  const o = selectedOrder;
                  setSelectedTableId(null);
                  setSettlingOrder(o);
                }}
                style={{
                  background: '#249b66',
                  color: '#fff',
                  border: 'none',
                  borderRadius: 12,
                  padding: '12px',
                  fontWeight: 700,
                  fontSize: 13.5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <CreditCard size={15} /> Settle Bill
              </button>

              <button
                type="button"
                onClick={() => {
                  const o = selectedOrder;
                  setSelectedTableId(null);
                  setReceiptOrder(o);
                }}
                style={{
                  background: '#fff',
                  color: 'var(--ink)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: '10px',
                  fontWeight: 600,
                  fontSize: 13,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <Receipt size={14} /> View Receipt
              </button>

              <button
                type="button"
                onClick={() => window.open(`/customer?table=${selectedTableId}`, '_blank', 'noopener,noreferrer')}
                style={{
                  background: '#fff',
                  color: 'var(--ink)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: '10px',
                  fontWeight: 600,
                  fontSize: 13,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                }}
              >
                <ExternalLink size={14} /> Phone View
              </button>
            </div>
          </div>
        </div>
      )}

      {editingOrder && (
        <OrderEditModal order={editingOrder} onClose={() => setEditingOrder(null)} />
      )}
      {newWalkInTable && (
        <OrderEditModal initialTableId={newWalkInTable} onClose={() => setNewWalkInTable(null)} />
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
