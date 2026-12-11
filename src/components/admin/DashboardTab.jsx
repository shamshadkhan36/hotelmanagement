import React, { useMemo, useState } from 'react';
import { useRestaurant } from '../../context/RestaurantContext.jsx';
import {
  formatINR,
  formatShortINR,
  getDateRangeBounds,
  isWithinRange,
} from '../../utils/format.js';

const RANGE_OPTIONS = [
  { id: 'today', label: 'Today' },
  { id: 'yesterday', label: 'Yesterday' },
  { id: 'last7', label: 'Last 7 days' },
  { id: 'last30', label: 'Last 30 days' },
  { id: 'all', label: 'All time' },
  { id: 'custom', label: 'Custom dates' },
];

const HOURS = Array.from({ length: 13 }, (_, idx) => {
  const h24 = 11 + idx; // 11a to 11p
  const label = h24 === 12 ? '12p' : h24 > 12 ? `${h24 - 12}p` : `${h24}a`;
  return { h24, label };
});

export function DashboardTab() {
  const { orders, expenses } = useRestaurant();
  const [rangeKey, setRangeKey] = useState('today');
  const todayStr = new Date().toISOString().slice(0, 10);
  const [customStart, setCustomStart] = useState(todayStr);
  const [customEnd, setCustomEnd] = useState(todayStr);

  const bounds = useMemo(
    () => getDateRangeBounds(rangeKey, customStart, customEnd),
    [rangeKey, customStart, customEnd]
  );

  const stats = useMemo(() => {
    const ordersInRange = orders.filter(
      (o) => o.status !== 'cancelled' && isWithinRange(o.createdAt, bounds)
    );
    const paidInRange = orders.filter(
      (o) => o.status === 'paid' && isWithinRange(o.paidAt || o.createdAt, bounds)
    );
    const expensesInRange = expenses.filter((e) =>
      isWithinRange(e.date || e.createdAt, bounds)
    );

    const salesPaidInclGst = paidInRange.reduce((s, o) => s + (o.totalInclGst || 0), 0);
    const salesPaidExclGst = paidInRange.reduce((s, o) => s + (o.taxableAmount || 0), 0);
    const discountsGiven = paidInRange.reduce((s, o) => s + (o.discountAmount || 0), 0);
    const totalExpenses = expensesInRange.reduce((s, e) => s + (e.amount || 0), 0);
    const profitApprox = salesPaidExclGst - totalExpenses;
    const openBillsNow = orders.filter((o) => o.status === 'open').length;

    // Sales by hour (paid bills)
    const hourBuckets = new Map(HOURS.map((h) => [h.h24, 0]));
    for (const o of paidInRange) {
      const hr = new Date(o.paidAt || o.createdAt).getHours();
      if (hourBuckets.has(hr)) {
        hourBuckets.set(hr, hourBuckets.get(hr) + (o.totalInclGst || 0));
      }
    }
    const maxHourSales = Math.max(1, ...hourBuckets.values());

    // Top selling dishes (across non-cancelled orders in range)
    const dishCounts = new Map();
    for (const o of ordersInRange) {
      for (const it of o.items || []) {
        dishCounts.set(it.name, (dishCounts.get(it.name) || 0) + (it.qty || 0));
      }
    }
    const topDishes = [...dishCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const maxDishQty = Math.max(1, ...(topDishes.map((d) => d[1])));

    // Payment modes
    const modeTotals = { UPI: 0, Cash: 0, Card: 0 };
    for (const o of paidInRange) {
      if (o.paymentMode && modeTotals[o.paymentMode] !== undefined) {
        modeTotals[o.paymentMode] += o.totalInclGst || 0;
      }
    }
    const maxMode = Math.max(1, ...Object.values(modeTotals));

    return {
      ordersCount: ordersInRange.length,
      salesPaidInclGst,
      discountsGiven,
      totalExpenses,
      expenseCount: expensesInRange.length,
      profitApprox,
      openBillsNow,
      hourBuckets,
      maxHourSales,
      topDishes,
      maxDishQty,
      modeTotals,
      maxMode,
    };
  }, [orders, expenses, bounds]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Date Filter Pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {RANGE_OPTIONS.map((opt) => {
          const active = rangeKey === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRangeKey(opt.id)}
              style={{
                padding: '9px 16px',
                borderRadius: 999,
                border: active ? '1px solid var(--maroon)' : '1px solid var(--border)',
                background: active ? 'var(--maroon)' : '#fff',
                color: active ? '#fff' : 'var(--ink)',
                fontSize: 13.5,
                fontWeight: 700,
                boxShadow: active ? '0 4px 12px rgba(110, 29, 36, 0.22)' : 'none',
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Custom Date Picker Row */}
      {rangeKey === 'custom' && (
        <div
          className="warm-card"
          style={{
            padding: '12px 16px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>From</label>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              style={{
                padding: '7px 10px',
                borderRadius: 10,
                border: '1px solid var(--border)',
                fontSize: 13,
              }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)' }}>To</label>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              style={{
                padding: '7px 10px',
                borderRadius: 10,
                border: '1px solid var(--border)',
                fontSize: 13,
              }}
            />
          </div>
        </div>
      )}

      {/* 6 KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
          gap: 14,
        }}
      >
        <div className="kpi-card">
          <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', fontWeight: 500 }}>Orders</div>
          <div style={{ fontSize: 30, fontWeight: 800, margin: '6px 0 4px', color: 'var(--ink)' }}>
            {stats.ordersCount}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>tickets in range</div>
          <div className="kpi-quarter-circle" style={{ background: '#faeedb' }} />
        </div>

        <div className="kpi-card">
          <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', fontWeight: 500 }}>Sales (paid)</div>
          <div style={{ fontSize: 30, fontWeight: 800, margin: '6px 0 4px', color: 'var(--ink)' }}>
            {formatINR(stats.salesPaidInclGst)}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>incl. GST</div>
          <div className="kpi-quarter-circle" style={{ background: '#dcefe8' }} />
        </div>

        <div className="kpi-card">
          <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', fontWeight: 500 }}>Discounts given</div>
          <div style={{ fontSize: 30, fontWeight: 800, margin: '6px 0 4px', color: 'var(--ink)' }}>
            {formatINR(stats.discountsGiven)}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>on paid bills</div>
          <div className="kpi-quarter-circle" style={{ background: '#ebe0e8' }} />
        </div>

        <div className="kpi-card">
          <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', fontWeight: 500 }}>Expenses</div>
          <div style={{ fontSize: 30, fontWeight: 800, margin: '6px 0 4px', color: 'var(--ink)' }}>
            {formatINR(stats.totalExpenses)}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
            {stats.expenseCount} {stats.expenseCount === 1 ? 'entry' : 'entries'}
          </div>
          <div className="kpi-quarter-circle" style={{ background: '#f7dfe2' }} />
        </div>

        <div className="kpi-card">
          <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', fontWeight: 500 }}>Profit (approx.)</div>
          <div style={{ fontSize: 30, fontWeight: 800, margin: '6px 0 4px', color: 'var(--ink)' }}>
            {formatINR(stats.profitApprox)}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>sales excl. GST - expenses</div>
          <div className="kpi-quarter-circle" style={{ background: '#e0e9f2' }} />
        </div>

        <div className="kpi-card">
          <div style={{ fontSize: 13.5, color: 'var(--ink-muted)', fontWeight: 500 }}>Open bills now</div>
          <div style={{ fontSize: 30, fontWeight: 800, margin: '6px 0 4px', color: 'var(--ink)' }}>
            {stats.openBillsNow}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>tables eating right now</div>
          <div className="kpi-quarter-circle" style={{ background: '#f8eadb' }} />
        </div>
      </div>

      {/* Sales by hour */}
      <div className="warm-card" style={{ padding: '20px 20px 18px' }}>
        <h3 style={{ margin: '0 0 18px', fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>
          Sales by hour
        </h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(13, minmax(0, 1fr))',
            gap: 6,
            alignItems: 'end',
            height: 190,
            paddingTop: 22,
          }}
        >
          {HOURS.map((h) => {
            const val = stats.hourBuckets.get(h.h24) || 0;
            const heightPct = val > 0 ? Math.max(10, Math.round((val / stats.maxHourSales) * 100)) : 0;
            return (
              <div
                key={h.h24}
                title={`${h.label}: ${formatINR(val)}`}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  height: '100%',
                  gap: 6,
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--ink-muted)', minHeight: 16 }}>
                  {val > 0 ? formatShortINR(val) : ''}
                </div>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 24,
                    flex: 1,
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'center',
                  }}
                >
                  {val > 0 ? (
                    <div
                      className="bar-gradient-v"
                      style={{
                        width: '100%',
                        height: `${heightPct}%`,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: 3,
                        borderRadius: 999,
                        background: '#f3e8da',
                      }}
                    />
                  )}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', fontWeight: 500 }}>
                  {h.label}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Top selling dishes & Payment modes */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 16,
        }}
      >
        <div className="warm-card" style={{ padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>
            Top selling dishes
          </h3>
          {stats.topDishes.length === 0 ? (
            <div style={{ color: 'var(--ink-muted)', fontSize: 13.5 }}>No dish orders in this range.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {stats.topDishes.map(([name, qty]) => {
                const pct = Math.max(8, Math.round((qty / stats.maxDishQty) * 100));
                return (
                  <div
                    key={name}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(100px, 1.1fr) 1.5fr auto',
                      alignItems: 'center',
                      gap: 12,
                    }}
                  >
                    <span
                      title={name}
                      style={{
                        fontSize: 13.5,
                        fontWeight: 500,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {name}
                    </span>
                    <div
                      style={{
                        height: 12,
                        borderRadius: 999,
                        background: '#f6eadb',
                        overflow: 'hidden',
                      }}
                    >
                      <div className="bar-gradient-h" style={{ width: `${pct}%`, height: '100%' }} />
                    </div>
                    <span style={{ fontSize: 14, fontWeight: 700, minWidth: 20, textAlign: 'right' }}>
                      {qty}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="warm-card" style={{ padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px', fontSize: 18, fontWeight: 700, color: 'var(--ink)' }}>
            Payment modes
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            {['UPI', 'Cash', 'Card'].map((mode) => {
              const amount = stats.modeTotals[mode] || 0;
              const pct = amount > 0 ? Math.max(8, Math.round((amount / stats.maxMode) * 100)) : 0;
              return (
                <div
                  key={mode}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '64px 1fr auto',
                    alignItems: 'center',
                    gap: 12,
                  }}
                >
                  <span style={{ fontSize: 14, fontWeight: 500 }}>{mode}</span>
                  <div
                    style={{
                      height: 12,
                      borderRadius: 999,
                      background: '#f6eadb',
                      overflow: 'hidden',
                    }}
                  >
                    {pct > 0 && (
                      <div className="bar-gradient-h" style={{ width: `${pct}%`, height: '100%' }} />
                    )}
                  </div>
                  <span style={{ fontSize: 14, fontWeight: 700, minWidth: 64, textAlign: 'right' }}>
                    {formatINR(amount)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
