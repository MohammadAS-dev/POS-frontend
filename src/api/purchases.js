import { getDb, saveDb, respond, fail, nextId } from './db';
import { round2 } from '../utils/format';

export const listSuppliers = () => respond(getDb().suppliers);

export function listPurchases() {
  return respond([...getDb().purchases].reverse());
}

/** Records goods received from a supplier and raises stock. */
export function createPurchase({ supplier, items }) {
  const db = getDb();
  if (!supplier?.trim()) return fail('Choose or type a supplier.');
  const lines = (items || []).filter((i) => i.productId && Number(i.qty) > 0);
  if (!lines.length) return fail('Add at least one product with a quantity.');
  if (lines.some((l) => !Number.isInteger(Number(l.qty)))) return fail('Quantities must be whole numbers.');
  if (lines.some((l) => !(Number(l.cost) >= 0))) return fail('Cost prices cannot be negative.');

  const saved = lines.map((line) => {
    const product = db.products.find((p) => p.id === line.productId);
    return { productId: product.id, name: product.name, cost: round2(line.cost), qty: Number(line.qty) };
  });
  saved.forEach((line) => {
    const product = db.products.find((p) => p.id === line.productId);
    product.stock += line.qty;
    product.cost = line.cost; // keep the latest cost price
  });

  const name = supplier.trim();
  if (!db.suppliers.includes(name)) db.suppliers.push(name);

  const id = nextId('purchase');
  const purchase = {
    id,
    reference: `PO-${String(id).padStart(4, '0')}`,
    date: new Date().toISOString(),
    supplier: name,
    items: saved,
    total: round2(saved.reduce((s, l) => s + l.cost * l.qty, 0)),
    status: 'received',
  };
  db.purchases.push(purchase);
  saveDb();
  return respond(purchase);
}

/** Undoes a purchase: removes its quantities from stock again. */
export function revertPurchase(id) {
  const db = getDb();
  const purchase = db.purchases.find((p) => p.id === id);
  if (!purchase) return fail('Purchase not found.');
  if (purchase.status === 'reverted') return fail('Already reverted.');
  for (const line of purchase.items) {
    const product = db.products.find((p) => p.id === line.productId);
    if (product && product.stock < line.qty) {
      return fail(`Cannot revert: only ${product.stock} of "${product.name}" left in stock.`);
    }
  }
  purchase.items.forEach((line) => {
    const product = db.products.find((p) => p.id === line.productId);
    if (product) product.stock -= line.qty;
  });
  purchase.status = 'reverted';
  saveDb();
  return respond(purchase);
}
