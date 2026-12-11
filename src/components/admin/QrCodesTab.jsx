import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Download, ExternalLink, Printer } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext.jsx';

export function QrCodesTab({ onNavigate }) {
  const { tables, pushToast } = useRestaurant();
  const [qrMap, setQrMap] = useState({});
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';

  useEffect(() => {
    let cancelled = false;
    async function generateAll() {
      const entries = await Promise.all(
        tables.map(async (t) => {
          const url = `${origin}/customer?table=${t.id}`;
          const dataUrl = await QRCode.toDataURL(url, {
            width: 240,
            margin: 2,
            color: { dark: '#4f1218', light: '#ffffff' },
          });
          return [t.id, { url, dataUrl }];
        })
      );
      if (!cancelled) {
        setQrMap(Object.fromEntries(entries));
      }
    }
    if (tables.length > 0) generateAll();
    return () => {
      cancelled = true;
    };
  }, [tables, origin]);

  const handleCopy = async (url, tableName) => {
    try {
      await navigator.clipboard.writeText(url);
      pushToast(`Copied QR link for ${tableName}`);
    } catch {
      pushToast(url);
    }
  };

  const handleDownload = (dataUrl, tableId) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `dawat-on-plate-table-${tableId}-qr.png`;
    a.click();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        className="warm-card no-print"
        style={{
          padding: '14px 18px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Table QR Ordering Codes</h3>
          <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--ink-muted)' }}>
            Customers scan any table QR to order directly on their phone. Print tent cards or download individual PNGs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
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
          <Printer size={15} /> Print All Table Tent Cards
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: 14,
        }}
      >
        {tables.map((t) => {
          const qr = qrMap[t.id];
          return (
            <div
              key={t.id}
              className="warm-card"
              style={{
                padding: 18,
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                breakInside: 'avoid',
              }}
            >
              <div className="font-serif" style={{ fontSize: 13, fontWeight: 700, color: 'var(--maroon)' }}>
                Dawat On Plate
              </div>
              <div className="font-serif" style={{ fontSize: 22, fontWeight: 800 }}>
                {t.name}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                {t.zone} · {t.capacity} Seats
              </div>

              {qr ? (
                <img
                  src={qr.dataUrl}
                  alt={`QR Code for ${t.name}`}
                  style={{
                    width: 156,
                    height: 156,
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    padding: 6,
                    background: '#fff',
                  }}
                />
              ) : (
                <div style={{ width: 156, height: 156, background: '#f7ead7', borderRadius: 12 }} />
              )}

              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>Scan to view menu &amp; order</div>

              {qr && (
                <div className="no-print" style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                  <button
                    type="button"
                    onClick={() => handleDownload(qr.dataUrl, t.id)}
                    title="Download PNG"
                    style={{
                      border: '1px solid var(--border)',
                      background: '#fff',
                      borderRadius: 9,
                      padding: '6px 10px',
                      fontSize: 12,
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <Download size={13} /> PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(qr.url, t.name)}
                    title="Copy Table URL"
                    style={{
                      border: '1px solid var(--border)',
                      background: '#fff',
                      borderRadius: 9,
                      padding: '6px 10px',
                      fontSize: 12,
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <Copy size={13} /> Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/customer?table=${t.id}`)}
                    title="Open customer ordering"
                    style={{
                      border: 'none',
                      background: '#f7ead7',
                      color: 'var(--maroon)',
                      borderRadius: 9,
                      padding: '6px 10px',
                      fontSize: 12,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    <ExternalLink size={13} /> Open
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
