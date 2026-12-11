import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const RestaurantContext = createContext(null);

export function RestaurantProvider({ children }) {
  const [state, setState] = useState({
    nextTokenNumber: 1174,
    tables: [],
    menu: [],
    orders: [],
    kitchenTickets: [],
    expenses: [],
  });
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [latestTicketEvent, setLatestTicketEvent] = useState(null);
  const channelRef = useRef(null);

  const pushToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Failed to fetch state');
      const data = await res.json();
      setState(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshState();

    // Cross-tab BroadcastChannel backup
    if (typeof BroadcastChannel !== 'undefined') {
      channelRef.current = new BroadcastChannel('dawat-on-plate-sync');
      channelRef.current.onmessage = (evt) => {
        if (evt.data?.state) {
          setState(evt.data.state);
        }
        if (evt.data?.type === 'new_kitchen_ticket') {
          setLatestTicketEvent({ ...evt.data, ts: Date.now() });
        }
      };
    }

    // Server-Sent Events for live multi-tab & multi-device sync
    const es = new EventSource('/api/events');
    es.addEventListener('connected', () => {
      setConnected(true);
    });
    es.addEventListener('state_updated', (e) => {
      try {
        const parsed = JSON.parse(e.data);
        if (parsed.state) {
          setState(parsed.state);
        }
      } catch {
        refreshState();
      }
    });
    es.addEventListener('new_kitchen_ticket', (e) => {
      try {
        const parsed = JSON.parse(e.data);
        if (parsed.state) {
          setState(parsed.state);
        }
        setLatestTicketEvent({
          ticketId: parsed.ticketId,
          tableId: parsed.tableId,
          token: parsed.token,
          ts: Date.now(),
        });
      } catch {
        refreshState();
      }
    });
    es.onerror = () => {
      setConnected(false);
    };

    return () => {
      es.close();
      channelRef.current?.close();
    };
  }, [refreshState]);

  const apiCall = useCallback(
    async (url, options = {}, broadcastType = 'state_updated') => {
      const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || 'Request failed';
        pushToast(msg, 'error');
        throw new Error(msg);
      }
      await refreshState();
      try {
        const latestRes = await fetch('/api/state');
        if (latestRes.ok) {
          const latestState = await latestRes.json();
          setState(latestState);
          channelRef.current?.postMessage({ type: broadcastType, state: latestState });
        }
      } catch {
        // ignore
      }
      return data;
    },
    [pushToast, refreshState]
  );

  const placeOrder = useCallback(
    async (payload) => {
      const res = await apiCall(
        '/api/orders',
        { method: 'POST', body: JSON.stringify(payload) },
        'new_kitchen_ticket'
      );
      return res;
    },
    [apiCall]
  );

  const updateOrder = useCallback(
    async (orderId, payload) => {
      return apiCall(`/api/orders/${orderId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    },
    [apiCall]
  );

  const payOrder = useCallback(
    async (orderId, paymentMode) => {
      return apiCall(`/api/orders/${orderId}/pay`, {
        method: 'POST',
        body: JSON.stringify({ paymentMode }),
      });
    },
    [apiCall]
  );

  const markCourseReady = useCallback(
    async (ticketId, course, ready = true) => {
      return apiCall(`/api/kitchen/${ticketId}/course`, {
        method: 'PATCH',
        body: JSON.stringify({ course, ready }),
      });
    },
    [apiCall]
  );

  const serveTicket = useCallback(
    async (ticketId) => {
      return apiCall(`/api/kitchen/${ticketId}/serve`, { method: 'POST' });
    },
    [apiCall]
  );

  const reopenTicket = useCallback(
    async (ticketId) => {
      return apiCall(`/api/kitchen/${ticketId}/reopen`, { method: 'POST' });
    },
    [apiCall]
  );

  const createMenuItem = useCallback(
    async (payload) => {
      return apiCall('/api/menu', { method: 'POST', body: JSON.stringify(payload) });
    },
    [apiCall]
  );

  const updateMenuItem = useCallback(
    async (id, payload) => {
      return apiCall(`/api/menu/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    },
    [apiCall]
  );

  const deleteMenuItem = useCallback(
    async (id) => {
      return apiCall(`/api/menu/${id}`, { method: 'DELETE' });
    },
    [apiCall]
  );

  const createExpense = useCallback(
    async (payload) => {
      return apiCall('/api/expenses', { method: 'POST', body: JSON.stringify(payload) });
    },
    [apiCall]
  );

  const updateExpense = useCallback(
    async (id, payload) => {
      return apiCall(`/api/expenses/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    },
    [apiCall]
  );

  const deleteExpense = useCallback(
    async (id) => {
      return apiCall(`/api/expenses/${id}`, { method: 'DELETE' });
    },
    [apiCall]
  );

  const resetDemo = useCallback(async () => {
    const res = await apiCall('/api/reset', { method: 'POST' });
    pushToast('Demo data restored to fresh defaults.');
    return res;
  }, [apiCall, pushToast]);

  return (
    <RestaurantContext.Provider
      value={{
        ...state,
        loading,
        connected,
        latestTicketEvent,
        pushToast,
        refreshState,
        placeOrder,
        updateOrder,
        payOrder,
        markCourseReady,
        serveTicket,
        reopenTicket,
        createMenuItem,
        updateMenuItem,
        deleteMenuItem,
        createExpense,
        updateExpense,
        deleteExpense,
        resetDemo,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div className="toast-container no-print">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="toast-item"
              style={{
                borderLeftColor: t.type === 'error' ? '#e24c3b' : '#e59833',
              }}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </RestaurantContext.Provider>
  );
}

export function useRestaurant() {
  const ctx = useContext(RestaurantContext);
  if (!ctx) throw new Error('useRestaurant must be used inside RestaurantProvider');
  return ctx;
}
