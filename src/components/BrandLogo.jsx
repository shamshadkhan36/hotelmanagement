import React from 'react';

export function BrandLogo({ size = 'lg', onClick }) {
  if (size === 'sm') {
    return (
      <button
        type="button"
        onClick={onClick}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          background: 'transparent',
          border: 'none',
          padding: 0,
        }}
      >
        <div className="dop-badge-sm">
          <div className="dop-badge-sm-inner">DOP</div>
        </div>
        <span
          className="font-serif"
          style={{
            fontSize: 20,
            fontWeight: 800,
            color: 'var(--maroon)',
            letterSpacing: '-0.01em',
          }}
        >
          Dawat On Plate
        </span>
      </button>
    );
  }

  return (
    <div style={{ textAlign: 'center' }}>
      <div className="dop-badge" style={{ margin: '0 auto 14px' }}>
        <div className="dop-badge-inner">DOP</div>
      </div>
      <h1
        className="font-serif"
        style={{
          margin: 0,
          fontSize: 'clamp(30px, 5vw, 38px)',
          fontWeight: 800,
          color: 'var(--maroon)',
          letterSpacing: '-0.01em',
          lineHeight: 1.15,
        }}
      >
        Dawat On Plate
      </h1>
    </div>
  );
}
