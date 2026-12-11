export function formatINR(amount) {
  const n = Math.round(Number(amount) || 0);
  const abs = Math.abs(n).toLocaleString('en-IN');
  return n < 0 ? `₹-${abs}` : `₹${abs}`;
}

export function formatShortINR(amount) {
  const n = Math.round(Number(amount) || 0);
  if (n >= 1000) {
    return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return `${n}`;
}

export function formatTime12h(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return d
    .toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    .toLowerCase();
}

export function formatDateShort(isoOrYmd) {
  if (!isoOrYmd) return '';
  const d = new Date(isoOrYmd);
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatElapsedMMSS(isoString, nowMs = Date.now()) {
  if (!isoString) return '00:00';
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(isoString).getTime()) / 1000));
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getElapsedMinutes(isoString, nowMs = Date.now()) {
  if (!isoString) return 0;
  return Math.max(0, Math.floor((nowMs - new Date(isoString).getTime()) / 60000));
}

export function computeOrderTotals(items, discountType = 'flat', discountValue = 0, gstRate = 0.05) {
  const subtotal = items.reduce((sum, it) => sum + Number(it.price) * Number(it.qty), 0);
  let discountAmount = 0;
  if (discountType === 'percent') {
    const pct = Math.max(0, Math.min(100, Number(discountValue) || 0));
    discountAmount = Math.round((subtotal * pct) / 100);
  } else {
    discountAmount = Math.max(0, Math.min(subtotal, Math.round(Number(discountValue) || 0)));
  }
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const gstAmount = Math.round(taxableAmount * gstRate);
  const totalInclGst = taxableAmount + gstAmount;
  return {
    subtotal,
    discountAmount,
    taxableAmount,
    gstAmount,
    totalInclGst,
  };
}

export function getDateRangeBounds(rangeKey, customStart, customEnd) {
  const now = new Date();
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  if (rangeKey === 'today') {
    return { start: startOfDay(now), end: endOfDay(now) };
  }
  if (rangeKey === 'yesterday') {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    return { start: startOfDay(y), end: endOfDay(y) };
  }
  if (rangeKey === 'last7') {
    const s = new Date(now);
    s.setDate(s.getDate() - 6);
    return { start: startOfDay(s), end: endOfDay(now) };
  }
  if (rangeKey === 'last30') {
    const s = new Date(now);
    s.setDate(s.getDate() - 29);
    return { start: startOfDay(s), end: endOfDay(now) };
  }
  if (rangeKey === 'custom') {
    const s = customStart ? new Date(`${customStart}T00:00:00`) : new Date(0);
    const e = customEnd ? new Date(`${customEnd}T23:59:59.999`) : endOfDay(now);
    return { start: s, end: e };
  }
  // all time
  return { start: new Date(0), end: new Date(8640000000000000) };
}

export function isWithinRange(isoOrYmd, bounds) {
  if (!isoOrYmd) return false;
  const dt = isoOrYmd.length === 10 ? new Date(`${isoOrYmd}T12:00:00`) : new Date(isoOrYmd);
  return dt >= bounds.start && dt <= bounds.end;
}

export const COURSE_LABELS = {
  starters: 'STARTERS',
  main: 'MAIN COURSE',
  beverages: 'BEVERAGES & DESSERTS',
};

export const COURSE_READY_TEXT = {
  starters: 'Starters ready',
  main: 'Main course ready',
  beverages: 'Beverages & desserts ready',
};

export const COURSE_ORDER = ['starters', 'main', 'beverages'];
