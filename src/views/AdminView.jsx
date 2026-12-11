import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BarChart3,
  LayoutGrid,
  QrCode,
  Receipt,
  RotateCcw,
  UtensilsCrossed,
  Wallet,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { useRestaurant } from '../context/RestaurantContext.jsx';
import { DashboardTab } from '../components/admin/DashboardTab.jsx';
import { FloorPlanTab } from '../components/admin/FloorPlanTab.jsx';
import { OrdersTab } from '../components/admin/OrdersTab.jsx';
import { MenuTab } from '../components/admin/MenuTab.jsx';
import { ExpensesTab } from '../components/admin/ExpensesTab.jsx';
import { QrCodesTab } from '../components/admin/QrCodesTab.jsx';

const TABS = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'floor', label: 'Floor plan', icon: LayoutGrid },
  { id: 'orders', label: 'Orders & bills', icon: Receipt },
  { id: 'menu', label: 'Menu', icon: UtensilsCrossed },
  { id: 'expenses', label: 'Expenses', icon: Wallet },
  { id: 'qr', label: 'QR codes', icon: QrCode },
];

export function AdminView({ onNavigate }) {
  const { orders, resetDemo } = useRestaurant();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [confirmReset, setConfirmReset] = useState(false);

  const openOrdersCount = orders.filter((o) => o.status === 'open').length;

  return (
    <div className="page-warm-bg" style={{ paddingBottom: 48 }}>
      {/* Top Bar */}
      <header
        className="no-print"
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
            maxWidth: 1060,
            margin: '0 auto',
            padding: '12px 16px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              aria-label="Back to hub"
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

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => onNavigate('/kitchen')}
              style={{
                background: '#f7ead7',
                border: '1px solid #ecd8bd',
                color: 'var(--ink)',
                borderRadius: 999,
                padding: '7px 14px',
                fontSize: 13,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
              }}
            >
              Kitchen display <ArrowUpRight size={14} />
            </button>

            {confirmReset ? (
              <div style={{ display: 'inline-flex', gap: 4 }}>
                <button
                  type="button"
                  onClick={async () => {
                    await resetDemo();
                    setConfirmReset(false);
                  }}
                  style={{
                    background: '#b82924',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 999,
                    padding: '7px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  style={{
                    background: '#fff',
                    border: '1px solid var(--border)',
                    borderRadius: 999,
                    padding: '7px 10px',
                    fontSize: 12,
                  }}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                title="Restore fresh demo data"
                style={{
                  background: '#fff',
                  border: '1px solid var(--border)',
                  color: 'var(--ink-muted)',
                  borderRadius: 999,
                  padding: '7px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <RotateCcw size={13} /> Reset demo
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          className="hide-scrollbar"
          style={{
            maxWidth: 1060,
            margin: '0 auto',
            padding: '0 16px 10px',
            display: 'flex',
            gap: 8,
            overflowX: 'auto',
          }}
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 12,
                  border: 'none',
                  background: active ? 'var(--maroon)' : '#fff',
                  color: active ? '#fff' : 'var(--ink)',
                  fontSize: 13,
                  fontWeight: 700,
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  boxShadow: active ? '0 4px 12px rgba(110, 29, 36, 0.2)' : '0 1px 4px rgba(0,0,0,0.04)',
                }}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
                {tab.id === 'orders' && openOrdersCount > 0 && (
                  <span
                    style={{
                      background: active ? 'rgba(255,255,255,0.22)' : '#f7ead7',
                      color: active ? '#fff' : 'var(--maroon)',
                      borderRadius: 999,
                      padding: '1px 7px',
                      fontSize: 11,
                      fontWeight: 800,
                    }}
                  >
                    {openOrdersCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      <main style={{ maxWidth: 1060, margin: '0 auto', padding: '18px 16px 0' }}>
        {activeTab === 'dashboard' && <DashboardTab />}
        {activeTab === 'floor' && <FloorPlanTab />}
        {activeTab === 'orders' && <OrdersTab />}
        {activeTab === 'menu' && <MenuTab />}
        {activeTab === 'expenses' && <ExpensesTab />}
        {activeTab === 'qr' && <QrCodesTab onNavigate={onNavigate} />}
      </main>
    </div>
  );
}
