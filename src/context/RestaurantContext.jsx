import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  loadLocalDb,
  localCreateExpense,
  localCreateMenuItem,
  localDeleteExpense,
  localDeleteMenuItem,
  localMarkCourseReady,
  localPayOrder,
  localPlaceOrder,
  localReopenTicket,
  localResetDb,
  localServeTicket,
  localUpdateExpense,
  localUpdateMenuItem,
  localUpdateOrder,
} from '../utils/localEngine.js';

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
  const modeRef = useRef('detecting'); // 'api' | 'local'

  const pushToast = useCallback((message, type = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const fetchServerState = useCallback(async () => {
    const res = await fetch('/api/state');
    const ctype = res.headers.get('content-type') || '';
    if (!res.ok || !ctype.includes('application/json')) {
      throw new Error('Backend API not available');
    }
    const data = await res.json();
    if (!Array.isArray(data?.menu) || !Array.isArray(data?.tables)) {
      throw new Error('Invalid API payload');
    }
    return data;
  }, []);

  const refreshState = useCallback(async () => {
    try {
      if (modeRef.current === 'local') {
        setState(loadLocalDb());
        return;
      }
      const data = await fetchServerState();
      modeRef.current = 'api';
      setState(data);
    } catch {
      modeRef.current = 'local';
      setState(loadLocalDb());
      setConnected(true);
    } finally {
      setLoading(false);
    }
  }, [fetchServerState]);

  useEffect(() => {
    let es = null;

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

    const onStorage = (e) => {
      if (e.key === 'dawat_on_plate_db_v1' && e.newValue && modeRef.current === 'local') {
        try {
          setState(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);

    (async () => {
      try {
        const data = await fetchServerState();
        modeRef.current = 'api';
        setState(data);
        setLoading(false);

        es = new EventSource('/api/events');
        es.addEventListener('connected', () => setConnected(true));
        es.addEventListener('state_updated', (e) => {
          try {
            const parsed = JSON.parse(e.data);
            if (parsed.state) setState(parsed.state);
          } catch {
            refreshState();
          }
        });
        es.addEventListener('new_kitchen_ticket', (e) => {
          try {
            const parsed = JSON.parse(e.data);
            if (parsed.state) setState(parsed.state);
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
        es.onerror = () => setConnected(false);
      } catch {
        modeRef.current = 'local';
        setState(loadLocalDb());
        setConnected(true);
        setLoading(false);
      }
    })();

    return () => {
      es?.close();
      channelRef.current?.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [fetchServerState, refreshState]);

  const runMutation = useCallback(
    async ({ url, method = 'POST', body, localFn, broadcastType = 'state_updated' }) => {
      if (modeRef.current !== 'local') {
        try {
          const res = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: body !== undefined ? JSON.stringify(body) : undefined,
          });
          const ctype = res.headers.get('content-type') || '';
          if (!ctype.includes('application/json')) {
            throw new Error('Non-JSON response');
          }
          const data = await res.json();
          if (!res.ok) {
            const msg = data.error || 'Request failed';
            pushToast(msg, 'error');
            throw new Error(msg);
          }
          const latestState = await fetchServerState();
          setState(latestState);
          channelRef.current?.postMessage({ type: broadcastType, state: latestState });
          return data;
        } catch (err) {
          if (err.message && modeRef.current === 'api' && !err.message.includes('Non-JSON') && !err.message.includes('fetch')) {
            throw err;
          }
          modeRef.current = 'local';
        }
      }

      try {
        const { db, result } = localFn();
        setState({ ...db });
        channelRef.current?.postMessage({
          type: broadcastType,
          state: db,
          tableId: result?.ticket?.tableId,
          token: result?.ticket?.token,
          ticketId: result?.ticket?.id,
        });
        if (broadcastType === 'new_kitchen_ticket' && result?.ticket) {
          setLatestTicketEvent({
            ticketId: result.ticket.id,
            tableId: result.ticket.tableId,
            token: result.ticket.token,
            ts: Date.now(),
          });
        }
        return result;
      } catch (err) {
        pushToast(err.message || 'Action failed', 'error');
        throw err;
      }
    },
    [fetchServerState, pushToast]
  );

  const placeOrder = useCallback(
    (payload) =>
      runMutation({
        url: '/api/orders',
        method: 'POST',
        body: payload,
        localFn: () => localPlaceOrder(payload),
        broadcastType: 'new_kitchen_ticket',
      }),
    [runMutation]
  );

  const updateOrder = useCallback(
    (orderId, payload) =>
      runMutation({
        url: `/api/orders/${orderId}`,
        method: 'PATCH',
        body: payload,
        localFn: () => localUpdateOrder(orderId, payload),
      }),
    [runMutation]
  );

  const payOrder = useCallback(
    (orderId, paymentMode) =>
      runMutation({
        url: `/api/orders/${orderId}/pay`,
        method: 'POST',
        body: { paymentMode },
        localFn: () => localPayOrder(orderId, paymentMode),
      }),
    [runMutation]
  );

  const markCourseReady = useCallback(
    (ticketId, course, ready = true) =>
      runMutation({
        url: `/api/kitchen/${ticketId}/course`,
        method: 'PATCH',
        body: { course, ready },
        localFn: () => localMarkCourseReady(ticketId, course, ready),
      }),
    [runMutation]
  );

  const serveTicket = useCallback(
    (ticketId) =>
      runMutation({
        url: `/api/kitchen/${ticketId}/serve`,
        method: 'POST',
        localFn: () => localServeTicket(ticketId),
      }),
    [runMutation]
  );

  const reopenTicket = useCallback(
    (ticketId) =>
      runMutation({
        url: `/api/kitchen/${ticketId}/reopen`,
        method: 'POST',
        localFn: () => localReopenTicket(ticketId),
      }),
    [runMutation]
  );

  const createMenuItem = useCallback(
    (payload) =>
      runMutation({
        url: '/api/menu',
        method: 'POST',
        body: payload,
        localFn: () => localCreateMenuItem(payload),
      }),
    [runMutation]
  );

  const updateMenuItem = useCallback(
    (id, payload) =>
      runMutation({
        url: `/api/menu/${id}`,
        method: 'PATCH',
        body: payload,
        localFn: () => localUpdateMenuItem(id, payload),
      }),
    [runMutation]
  );

  const deleteMenuItem = useCallback(
    (id) =>
      runMutation({
        url: `/api/menu/${id}`,
        method: 'DELETE',
        localFn: () => localDeleteMenuItem(id),
      }),
    [runMutation]
  );

  const createExpense = useCallback(
    (payload) =>
      runMutation({
        url: '/api/expenses',
        method: 'POST',
        body: payload,
        localFn: () => localCreateExpense(payload),
      }),
    [runMutation]
  );

  const updateExpense = useCallback(
    (id, payload) =>
      runMutation({
        url: `/api/expenses/${id}`,
        method: 'PATCH',
        body: payload,
        localFn: () => localUpdateExpense(id, payload),
      }),
    [runMutation]
  );

  const deleteExpense = useCallback(
    (id) =>
      runMutation({
        url: `/api/expenses/${id}`,
        method: 'DELETE',
        localFn: () => localDeleteExpense(id),
      }),
    [runMutation]
  );

  const resetDemo = useCallback(async () => {
    const res = await runMutation({
      url: '/api/reset',
      method: 'POST',
      localFn: () => {
        const db = localResetDb();
        return { db, result: db };
      },
    });
    pushToast('Demo data restored to fresh defaults.');
    return res;
  }, [pushToast, runMutation]);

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
