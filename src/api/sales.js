import { getDb, saveDb, respond, fail, nextId } from './db';
import { round2 } from '../utils/format';

/** Sales between two YYYY-MM-DD dates (inclusive), newest first. */
export function listSales({ from, to } = {}) {
  const start = from ? new Date(`${from}T00:00:00`) : null;
  const end = to ? new Date(`${to}T23:59:59.999`) : null;
  const sales = getDb().sales.filter((s) => {
    const d = new Date(s.date);
    return (!start || d >= start) && (!end || d <= end);
  });
  return respond([...sales].reverse());
}

export function getSale(id) {
  const sale = getDb().sales.find((s) => s.id === Number(id));
  return sale ? respond(sale) : fail('Sale not found.');
}

/**
 * Records a sale and lowers stock for each item.
 * Everything is checked first, so either the whole sale is saved or nothing changes
 * (the MySQL version will use a transaction for the same reason).
 */
export function createSale({ items, discount = 0, payment, paid, cashier }) {
  const db = getDb();
  if (!items?.length) return fail('The cart is empty.');

  const lines = [];
  for (const item of items) {
    const product = db.products.find((p) => p.id === item.productId);
    if (!product) return fail(`"${item.name}" no longer exists.`);
    if (item.qty > product.stock) return fail(`Only ${product.stock} left of "${product.name}".`);
    lines.push({ productId: product.id, name: product.name, price: product.price, qty: item.qty });
  }

  const subtotal = round2(lines.reduce((s, l) => s + l.price * l.qty, 0));
  const discountValue = round2(Math.min(Math.max(Number(discount) || 0, 0), subtotal));
  const total = round2(subtotal - discountValue);
  const paidValue = payment === 'card' ? total : round2(paid);
  if (paidValue < total) return fail('Amount received is less than the total.');

  lines.forEach((l) => {
    db.products.find((p) => p.id === l.productId).stock -= l.qty;
  });

  const id = nextId('sale');
  const sale = {
    id,
    invoice: `INV-${String(id).padStart(5, '0')}`,
    date: new Date().toISOString(),
    cashierId: cashier.id,
    cashierName: cashier.name,
    items: lines,
    subtotal,
    discount: discountValue,
    total,
    payment,
    paid: paidValue,
    change: round2(paidValue - total),
    status: 'completed',
  };
  db.sales.push(sale);
  saveDb();
  return respond(sale, 250);
}

/** Cancels a sale and puts its items back in stock. */
export function voidSale(id) {
  const db = getDb();
  const sale = db.sales.find((s) => s.id === Number(id));
  if (!sale) return fail('Sale not found.');
  if (sale.status === 'void') return fail('This sale is already void.');
  sale.items.forEach((item) => {
    const product = db.products.find((p) => p.id === item.productId);
    if (product) product.stock += item.qty;
  });
  sale.status = 'void';
  saveDb();
  return respond(sale);
}
