import React from 'react';
import { ExternalLink } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { useRestaurant } from '../context/RestaurantContext.jsx';

export function LandingView({ onNavigate }) {
  const { tables, orders, kitchenTickets } = useRestaurant();

  const openOrderByTable = new Map(
    orders.filter((o) => o.status === 'open').map((o) => [o.tableId, o])
  );
  const activeKitchenCount = kitchenTickets.filter((t) => t.status === 'active').length;
  const openOrdersCount = openOrderByTable.size;

  const openInNewTab = (e, path) => {
    e.stopPropagation();
    window.open(path, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="page-warm-bg" style={{ padding: '32px 16px 40px' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <BrandLogo size="lg" />

        <p
          style={{
            textAlign: 'center',
            color: 'var(--ink-muted)',
            fontSize: 15,
            lineHeight: 1.5,
            margin: '10px auto 26px',
            maxWidth: 360,
          }}
        >
          Rich, aromatic, and full of tradition · Restaurant management demo
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Customer ordering card */}
          <div
            className="warm-card role-card"
            role="button"
            tabIndex={0}
            onClick={() => onNavigate('/customer?table=1')}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('/customer?table=1')}
            style={{ padding: '20px 22px', cursor: 'pointer', position: 'relative' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div className="role-icon-box" aria-hidden="true">
                📱
              </div>
              <button
                type="button"
                title="Open Customer View in new tab"
                onClick={(e) => openInNewTab(e, '/customer?table=1')}
                style={{
                  background: '#faf3e8',
                  border: '1px solid var(--border)',
                  borderRadius: 999,
                  padding: '5px 10px',
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: 'var(--ink-muted)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                New tab <ExternalLink size={12} />
              </button>
            </div>
            <h2 style={{ margin: '14px 0 6px', fontSize: 19, fontWeight: 700, color: 'var(--ink)' }}>
              Customer ordering
            </h2>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
              Scan the table QR, pick dishes, enter mobile, get a token. Add more anytime. Phone view.
            </p>
          </div>

          {/* Kitchen display card */}
          <div
            className="warm-card role-card"
            role="button"
            tabIndex={0}
            onClick={() => onNavigate('/kitchen')}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('/kitchen')}
            style={{ padding: '20px 22px', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div className="role-icon-box" aria-hidden="true">
                👨‍🍳
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {activeKitchenCount > 0 && (
                  <span
                    style={{
                      background: '#fdeceb',
                      color: '#b82924',
                      borderRadius: 999,
                      padding: '4px 10px',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    {activeKitchenCount} active
                  </span>
                )}
                <button
                  type="button"
                  title="Open Kitchen Display in new tab"
                  onClick={(e) => openInNewTab(e, '/kitchen')}
                  style={{
                    background: '#faf3e8',
                    border: '1px solid var(--border)',
                    borderRadius: 999,
                    padding: '5px 10px',
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: 'var(--ink-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  New tab <ExternalLink size={12} />
                </button>
              </div>
            </div>
            <h2 style={{ margin: '14px 0 6px', fontSize: 19, fontWeight: 700, color: 'var(--ink)' }}>
              Kitchen display
            </h2>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
              Starters first, then main course. Big buttons, colour-coded timers and a sound for new orders.
            </p>
          </div>

          {/* Admin console card */}
          <div
            className="warm-card role-card"
            role="button"
            tabIndex={0}
            onClick={() => onNavigate('/admin')}
            onKeyDown={(e) => e.key === 'Enter' && onNavigate('/admin')}
            style={{ padding: '20px 22px', cursor: 'pointer' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div className="role-icon-box" aria-hidden="true">
                🧑‍💼
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {openOrdersCount > 0 && (
                  <span
                    style={{
                      background: '#f7ead7',
                      color: 'var(--maroon)',
                      borderRadius: 999,
                      padding: '4px 10px',
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    {openOrdersCount} open bills
                  </span>
                )}
                <button
                  type="button"
                  title="Open Admin Console in new tab"
                  onClick={(e) => openInNewTab(e, '/admin')}
                  style={{
                    background: '#faf3e8',
                    border: '1px solid var(--border)',
                    borderRadius: 999,
                    padding: '5px 10px',
                    fontSize: 11.5,
                    fontWeight: 600,
                    color: 'var(--ink-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  New tab <ExternalLink size={12} />
                </button>
              </div>
            </div>
            <h2 style={{ margin: '14px 0 6px', fontSize: 19, fontWeight: 700, color: 'var(--ink)' }}>
              Admin console
            </h2>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: 'var(--ink-muted)' }}>
              Dashboard, floor plan, edit orders, discounts, bills, menu, expenses and table QR codes.
            </p>
          </div>

          {/* Try a table on the customer phone view */}
          <div className="warm-card" style={{ padding: '20px 22px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, lineHeight: 1.35, color: 'var(--ink)' }}>
                Try a table on the customer phone view
              </h2>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
              {(tables.length > 0 ? tables : Array.from({ length: 14 }, (_, i) => ({ id: i + 1, name: `Table ${i + 1}` }))).map(
                (t) => {
                  const occupied = openOrderByTable.has(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className="table-pill"
                      onClick={() => onNavigate(`/customer?table=${t.id}`)}
                      title={occupied ? `${t.name} has an open bill` : `Open ${t.name}`}
                    >
                      <span>{t.name}</span>
                      {occupied && (
                        <span
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            background: '#249b66',
                            display: 'inline-block',
                          }}
                        />
                      )}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>

        <p
          style={{
            textAlign: 'center',
            color: 'var(--ink-muted)',
            fontSize: 12.5,
            lineHeight: 1.55,
            margin: '24px auto 0',
            maxWidth: 340,
          }}
        >
          Open the customer and kitchen views in separate tabs to see live updates. Demo data only.
        </p>
      </div>
    </div>
  );
}
