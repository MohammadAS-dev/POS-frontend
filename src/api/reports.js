import { getDb, respond } from './db';
import { round2, toDateInput } from '../utils/format';

const completed = () => getDb().sales.filter((s) => s.status === 'completed');

/** Totals for one day (YYYY-MM-DD). */
export function dailySummary(day) {
  const sales = completed().filter((s) => toDateInput(s.date) === day);
  const products = getDb().products;
  const revenue = round2(sales.reduce((sum, s) => sum + s.total, 0));
  const items = sales.reduce((sum, s) => sum + s.items.reduce((n, i) => n + i.qty, 0), 0);
  const cash = round2(sales.filter((s) => s.payment === 'cash').reduce((sum, s) => sum + s.total, 0));
  const profit = round2(sales.reduce((sum, s) => {
    const gross = s.items.reduce((p, i) => {
      const cost = products.find((x) => x.id === i.productId)?.cost ?? 0;
      return p + (i.price - cost) * i.qty;
    }, 0);
    return sum + gross - s.discount;
  }, 0));
  return respond({
    day,
    count: sales.length,
    revenue,
    items,
    average: sales.length ? round2(revenue / sales.length) : 0,
    cash,
    card: round2(revenue - cash),
    profit,
  });
}

/** Revenue for each of the last `days` days, oldest first. */
export function revenueByDay(days = 7) {
  const sales = completed();
  const result = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = toDateInput(d);
    const daySales = sales.filter((s) => toDateInput(s.date) === key);
    result.push({
      day: key,
      label: d.toLocaleDateString('en-GB', { weekday: 'short' }),
      revenue: round2(daySales.reduce((sum, s) => sum + s.total, 0)),
      count: daySales.length,
    });
  }
  return respond(result);
}

/** Best-selling products over the last `days` days. */
export function bestSellers(days = 30, limit = 5) {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const totals = {};
  completed()
    .filter((s) => new Date(s.date) >= since)
    .forEach((s) => s.items.forEach((i) => {
      if (!totals[i.productId]) totals[i.productId] = { productId: i.productId, name: i.name, qty: 0, revenue: 0 };
      totals[i.productId].qty += i.qty;
      totals[i.productId].revenue = round2(totals[i.productId].revenue + i.price * i.qty);
    }));
  return respond(Object.values(totals).sort((a, b) => b.qty - a.qty).slice(0, limit));
}

/** Sales history for one product (used on the product details page). */
export function productHistory(productId) {
  const rows = [];
  completed().forEach((s) => s.items
    .filter((i) => i.productId === productId)
    .forEach((i) => rows.push({ saleId: s.id, invoice: s.invoice, date: s.date, qty: i.qty, price: i.price })));
  rows.reverse();
  return respond({
    rows,
    unitsSold: rows.reduce((n, r) => n + r.qty, 0),
    revenue: round2(rows.reduce((n, r) => n + r.qty * r.price, 0)),
  });
}
