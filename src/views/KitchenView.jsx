import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Bell, Check, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext.jsx';
import {
  COURSE_LABELS,
  COURSE_ORDER,
  COURSE_READY_TEXT,
  formatElapsedMMSS,
  formatTime12h,
  getElapsedMinutes,
} from '../utils/format.js';
import { playNewOrderChime, playSuccessTap } from '../utils/sound.js';

export function KitchenView({ onNavigate }) {
  const {
    kitchenTickets,
    latestTicketEvent,
    markCourseReady,
    serveTicket,
    reopenTicket,
    pushToast,
  } = useRestaurant();

  const [nowMs, setNowMs] = useState(Date.now());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [tab, setTab] = useState('active'); // active | served
  const [newAlertBanner, setNewAlertBanner] = useState(null);
  const lastHandledEventRef = useRef(0);

  // Live 1-second timer tick for KDS clocks
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // Play chime on incoming new order / add-on ticket
  useEffect(() => {
    if (!latestTicketEvent || latestTicketEvent.ts <= lastHandledEventRef.current) return;
    lastHandledEventRef.current = latestTicketEvent.ts;
    if (soundEnabled) {
      playNewOrderChime();
    }
    setNewAlertBanner(`New order: Table ${latestTicketEvent.tableId} (${latestTicketEvent.token})`);
    const t = setTimeout(() => setNewAlertBanner(null), 5000);
    return () => clearTimeout(t);
  }, [latestTicketEvent, soundEnabled]);

  const activeTickets = useMemo(() => {
    return kitchenTickets
      .filter((t) => t.status === 'active')
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  }, [kitchenTickets]);

  const servedTickets = useMemo(() => {
    return kitchenTickets
      .filter((t) => t.status === 'served')
      .sort((a, b) => new Date(b.servedAt || b.createdAt) - new Date(a.servedAt || a.createdAt));
  }, [kitchenTickets]);

  const getTimerSeverity = (createdAt) => {
    const mins = getElapsedMinutes(createdAt, nowMs);
    if (mins >= 30) {
      return { bar: '#d93b2b', text: '#f05a4b', pillBg: '#382523' };
    }
    if (mins >= 15) {
      return { bar: '#e29528', text: '#f0aa42', pillBg: '#362a1d' };
    }
    return { bar: '#249b66', text: '#45d18f', pillBg: '#1c3329' };
  };

  const handleMarkCourse = async (ticketId, courseKey, nextReady) => {
    playSuccessTap();
    await markCourseReady(ticketId, courseKey, nextReady);
  };

  const handleServeTicket = async (ticket) => {
    playSuccessTap();
    await serveTicket(ticket.id);
    pushToast(`Table ${ticket.tableId} (${ticket.token}) marked served!`);
  };

  const displayList = tab === 'active' ? activeTickets : servedTickets;

  return (
    <div className="kds-page">
      {/* KDS Top Header */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          background: 'rgba(20, 14, 12, 0.94)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid #2d201d',
        }}
      >
        <div
          style={{
            maxWidth: 1120,
            margin: '0 auto',
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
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
                border: '1px solid #3a2a26',
                background: '#231917',
                color: '#f6ede8',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="font-serif" style={{ fontSize: 20, fontWeight: 700, color: 'var(--kds-gold)' }}>
                  Kitchen Display
                </span>
                <span
                  style={{
                    background: '#382523',
                    color: '#f0aa42',
                    borderRadius: 999,
                    padding: '2px 9px',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {activeTickets.length} active
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {/* Active / Served Toggle */}
            <div
              style={{
                display: 'inline-flex',
                background: '#231917',
                border: '1px solid #382825',
                borderRadius: 999,
                padding: 3,
              }}
            >
              <button
                type="button"
                onClick={() => setTab('active')}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '6px 12px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  background: tab === 'active' ? 'var(--kds-gold)' : 'transparent',
                  color: tab === 'active' ? '#1c120e' : '#b5a59f',
                }}
              >
                Active ({activeTickets.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('served')}
                style={{
                  border: 'none',
                  borderRadius: 999,
                  padding: '6px 12px',
                  fontSize: 12.5,
                  fontWeight: 700,
                  background: tab === 'served' ? 'var(--kds-gold)' : 'transparent',
                  color: tab === 'served' ? '#1c120e' : '#b5a59f',
                }}
              >
                Served ({servedTickets.length})
              </button>
            </div>

            {/* Sound Toggle + Test Chime */}
            <button
              type="button"
              onClick={() => {
                const next = !soundEnabled;
                setSoundEnabled(next);
                if (next) playNewOrderChime();
              }}
              style={{
                background: soundEnabled ? '#1e3a2d' : '#2b201e',
                color: soundEnabled ? '#45d18f' : '#a89690',
                border: '1px solid #382825',
                borderRadius: 999,
                padding: '7px 12px',
                fontSize: 12.5,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              {soundEnabled ? 'Sound On' : 'Muted'}
            </button>

            <button
              type="button"
              onClick={() => {
                playNewOrderChime();
                pushToast('Played KDS new-order chime!');
              }}
              style={{
                background: '#231917',
                color: '#d9ccc7',
                border: '1px solid #382825',
                borderRadius: 999,
                padding: '7px 12px',
                fontSize: 12,
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Bell size={13} /> Test sound
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              style={{
                background: '#2c201d',
                color: '#f7ead7',
                border: '1px solid #44322e',
                borderRadius: 999,
                padding: '7px 12px',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Admin ↗
            </button>
          </div>
        </div>
      </header>

      {/* Incoming New Order Alert */}
      {newAlertBanner && (
        <div
          style={{
            background: '#249b66',
            color: '#fff',
            textAlign: 'center',
            padding: '10px 16px',
            fontWeight: 700,
            fontSize: 14,
          }}
        >
          🔔 {newAlertBanner}
        </div>
      )}

      {/* Tickets Grid */}
      <div style={{ maxWidth: 1120, margin: '0 auto', padding: '18px 16px 40px' }}>
        {displayList.length === 0 ? (
          <div
            style={{
              background: 'var(--kds-card)',
              border: '1px solid var(--kds-card-border)',
              borderRadius: 22,
              padding: '48px 24px',
              textAlign: 'center',
              color: '#9e8e88',
              maxWidth: 460,
              margin: '30px auto',
            }}
          >
            <div style={{ fontSize: 36, marginBottom: 10 }}>👨‍🍳</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: '#f6ede8' }}>
              {tab === 'active' ? 'All caught up!' : 'No served tickets yet'}
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13.5 }}>
              {tab === 'active'
                ? 'New customer orders from any table will appear here immediately with an alert chime.'
                : 'Completed tickets appear here so you can review or reopen them.'}
            </p>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: 18,
              alignItems: 'start',
            }}
          >
            {displayList.map((ticket) => {
              const sev = getTimerSeverity(ticket.createdAt);
              const presentCourses = COURSE_ORDER.filter((c) =>
                ticket.items.some((it) => (it.course || 'main') === c)
              );
              const allCoursesReady =
                presentCourses.length > 0 &&
                presentCourses.every((c) => ticket.courses?.[c]?.ready);

              return (
                <div key={ticket.id} className="kds-ticket">
                  {/* Top Severity Colour Strip */}
                  <div
                    className="kds-top-bar"
                    style={{
                      background: ticket.status === 'served' ? '#45d18f' : sev.bar,
                    }}
                  />

                  <div style={{ padding: '16px 18px 18px' }}>
                    {/* Card Header */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                      <div>
                        <h2
                          className="font-serif"
                          style={{
                            margin: 0,
                            fontSize: 30,
                            fontWeight: 800,
                            color: 'var(--kds-gold)',
                            lineHeight: 1.1,
                          }}
                        >
                          Table {ticket.tableId}
                        </h2>
                        <div style={{ marginTop: 6, fontSize: 14, color: '#bfb1ab', fontWeight: 500 }}>
                          Token {ticket.token} · {formatTime12h(ticket.createdAt)}
                        </div>
                      </div>

                      <div
                        style={{
                          background: ticket.status === 'served' ? '#1c3329' : sev.pillBg,
                          color: ticket.status === 'served' ? '#45d18f' : sev.text,
                          padding: '7px 14px',
                          borderRadius: 12,
                          fontSize: 17,
                          fontWeight: 800,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {ticket.status === 'served'
                          ? 'SERVED'
                          : formatElapsedMMSS(ticket.createdAt, nowMs)}
                      </div>
                    </div>

                    {ticket.notes && (
                      <div
                        style={{
                          marginTop: 12,
                          background: '#31231c',
                          border: '1px solid #4c3529',
                          borderRadius: 10,
                          padding: '8px 11px',
                          fontSize: 12.5,
                          color: '#f2c57c',
                          fontWeight: 600,
                        }}
                      >
                        Note: {ticket.notes}
                      </div>
                    )}

                    {/* Course Sections */}
                    <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column' }}>
                      {presentCourses.map((courseKey, idx) => {
                        const courseItems = ticket.items.filter(
                          (it) => (it.course || 'main') === courseKey
                        );
                        const isReady = Boolean(ticket.courses?.[courseKey]?.ready);

                        return (
                          <div
                            key={courseKey}
                            style={{
                              borderTop: '1px solid #342724',
                              paddingTop: 14,
                              paddingBottom: 14,
                            }}
                          >
                            <div
                              style={{
                                fontSize: 12.5,
                                fontWeight: 800,
                                letterSpacing: '0.07em',
                                color: isReady ? 'var(--kds-green-text)' : 'var(--kds-gold)',
                                marginBottom: 10,
                              }}
                            >
                              {idx + 1}. {COURSE_LABELS[courseKey]}
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                              {courseItems.map((it) => (
                                <div key={it.id}>
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      gap: 10,
                                      fontSize: 18,
                                      fontWeight: 700,
                                    }}
                                  >
                                    <span
                                      style={{
                                        color: isReady ? '#7f726d' : '#ffffff',
                                        textDecoration: isReady ? 'line-through' : 'none',
                                      }}
                                    >
                                      {it.name}
                                    </span>
                                    <span
                                      style={{
                                        color: isReady ? '#947447' : 'var(--kds-gold)',
                                        textDecoration: isReady ? 'line-through' : 'none',
                                        flexShrink: 0,
                                      }}
                                    >
                                      × {it.qty}
                                    </span>
                                  </div>
                                  {it.note && (
                                    <div style={{ fontSize: 12, color: '#d7a86e', marginTop: 2 }}>
                                      ↳ {it.note}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>

                            {/* Course Action / Ready Status */}
                            <div style={{ marginTop: 12 }}>
                              {isReady ? (
                                <button
                                  type="button"
                                  disabled={ticket.status === 'served'}
                                  onClick={() => handleMarkCourse(ticket.id, courseKey, false)}
                                  title={ticket.status === 'active' ? 'Click to undo course ready' : undefined}
                                  style={{
                                    background: 'transparent',
                                    border: 'none',
                                    padding: 0,
                                    color: 'var(--kds-green-text)',
                                    fontSize: 15,
                                    fontWeight: 700,
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 6,
                                    cursor: ticket.status === 'active' ? 'pointer' : 'default',
                                  }}
                                >
                                  <Check size={16} strokeWidth={3} />
                                  {COURSE_READY_TEXT[courseKey]}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="kds-btn-green"
                                  onClick={() => handleMarkCourse(ticket.id, courseKey, true)}
                                >
                                  <Check size={18} strokeWidth={3} />
                                  {COURSE_READY_TEXT[courseKey]}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Serve & Close CTA (appears when all courses are ready!) */}
                    {ticket.status === 'active' && allCoursesReady && (
                      <div style={{ paddingTop: 6 }}>
                        <button
                          type="button"
                          className="kds-btn-purple"
                          onClick={() => handleServeTicket(ticket)}
                        >
                          <Check size={18} strokeWidth={3} />
                          All ready · Serve &amp; close
                        </button>
                      </div>
                    )}

                    {/* Reopen option on Served Tab */}
                    {ticket.status === 'served' && (
                      <div style={{ paddingTop: 6 }}>
                        <button
                          type="button"
                          onClick={() => reopenTicket(ticket.id)}
                          style={{
                            width: '100%',
                            background: '#2f2320',
                            color: '#f6ede8',
                            border: '1px solid #483632',
                            borderRadius: 12,
                            padding: '10px 14px',
                            fontSize: 13.5,
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                          }}
                        >
                          <RotateCcw size={14} /> Reopen to active kitchen queue
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
