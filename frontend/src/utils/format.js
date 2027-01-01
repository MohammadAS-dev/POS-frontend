// Small helpers for showing money and dates the same way everywhere.

const moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

export const money = (value) => moneyFmt.format(Number(value) || 0);

export const dateTime = (iso) =>
  new Date(iso).toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });

export const dateOnly = (iso) =>
  new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

/** Local date as YYYY-MM-DD (the format used by <input type="date">). */
export const toDateInput = (date = new Date()) => {
  const d = new Date(date);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

export const daysAgo = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
};

/** Stock level: 'out', 'low' or 'ok'. */
export const stockLevel = (product) => {
  if (product.stock <= 0) return 'out';
  if (product.stock <= product.lowStock) return 'low';
  return 'ok';
};

/** Products that are low or out of stock, the emptiest first. */
export const lowStock = (products) => products.filter((p) => stockLevel(p) !== 'ok').sort((a, b) => a.stock - b.stock);

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
