import React, { useCallback, useEffect, useState } from 'react';
import { RestaurantProvider, useRestaurant } from './context/RestaurantContext.jsx';
import { LandingView } from './views/LandingView.jsx';
import { CustomerView } from './views/CustomerView.jsx';
import { KitchenView } from './views/KitchenView.jsx';
import { AdminView } from './views/AdminView.jsx';

function parseLocation() {
  const path = window.location.pathname || '/';
  const params = new URLSearchParams(window.location.search);
  const tableParam = Number(params.get('table')) || 1;
  return { path, tableId: Math.max(1, Math.min(14, tableParam)) };
}

function RouterShell() {
  const { loading } = useRestaurant();
  const [loc, setLoc] = useState(parseLocation);

  useEffect(() => {
    const onPop = () => setLoc(parseLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((to) => {
    window.history.pushState({}, '', to);
    setLoc(parseLocation());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const changeTable = useCallback(
    (newTableId) => {
      navigate(`/customer?table=${newTableId}`);
    },
    [navigate]
  );

  if (loading) {
    return (
      <div
        className="page-warm-bg"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}
      >
        <div style={{ textAlign: 'center' }}>
          <div className="dop-badge" style={{ margin: '0 auto 12px' }}>
            <div className="dop-badge-inner">DOP</div>
          </div>
          <div style={{ color: 'var(--ink-muted)', fontWeight: 600 }}>Loading Dawat On Plate...</div>
        </div>
      </div>
    );
  }

  if (loc.path.startsWith('/customer')) {
    return (
      <CustomerView
        tableId={loc.tableId}
        onChangeTable={changeTable}
        onNavigate={navigate}
      />
    );
  }
  if (loc.path.startsWith('/kitchen')) {
    return <KitchenView onNavigate={navigate} />;
  }
  if (loc.path.startsWith('/admin')) {
    return <AdminView onNavigate={navigate} />;
  }
  return <LandingView onNavigate={navigate} />;
}

export default function App() {
  return (
    <RestaurantProvider>
      <RouterShell />
    </RestaurantProvider>
  );
}
