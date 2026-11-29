import { getDb, saveDb, respond, fail, nextId } from './db';
import { round2 } from '../utils/format';

export const listCategories = () => respond(getDb().categories);

export const listProducts = () => respond(getDb().products);

export function getProduct(id) {
  const product = getDb().products.find((p) => p.id === id);
  return product ? respond(product) : fail('Product not found.');
}

function validate(data, ignoreId) {
  if (!data.name?.trim()) return 'Name is required.';
  if (!String(data.sku ?? '').trim()) return 'Barcode / SKU is required.';
  if (getDb().products.some((p) => p.sku === String(data.sku).trim() && p.id !== ignoreId)) {
    return 'Another product already uses this barcode.';
  }
  if (!(Number(data.price) > 0)) return 'Price must be greater than 0.';
  if (Number(data.cost) < 0) return 'Cost cannot be negative.';
  if (!Number.isInteger(Number(data.stock)) || Number(data.stock) < 0) {
    return 'Stock must be a whole number, 0 or more.';
  }
  return null;
}

const clean = (data) => ({
  name: data.name.trim(),
  sku: String(data.sku).trim(),
  categoryId: data.categoryId,
  price: round2(data.price),
  cost: round2(data.cost || 0),
  stock: Number(data.stock),
  lowStock: Number(data.lowStock) || 0,
  icon: data.icon?.trim() || '📦',
});

export function createProduct(data) {
  const error = validate(data);
  if (error) return fail(error);
  const product = { id: `p${nextId('product')}`, ...clean(data) };
  getDb().products.push(product);
  saveDb();
  return respond(product);
}

export function updateProduct(id, data) {
  const db = getDb();
  const index = db.products.findIndex((p) => p.id === id);
  if (index === -1) return fail('Product not found.');
  const error = validate(data, id);
  if (error) return fail(error);
  db.products[index] = { ...db.products[index], ...clean(data) };
  saveDb();
  return respond(db.products[index]);
}

export function deleteProduct(id) {
  const db = getDb();
  db.products = db.products.filter((p) => p.id !== id);
  saveDb();
  return respond(true);
}

/** Adds (or removes, with a negative number) stock by hand, e.g. after a stock count. */
export function adjustStock(id, change) {
  const product = getDb().products.find((p) => p.id === id);
  if (!product) return fail('Product not found.');
  const amount = Number(change);
  if (!Number.isInteger(amount) || amount === 0) return fail('Enter a whole number other than 0.');
  if (product.stock + amount < 0) return fail('Stock cannot go below 0.');
  product.stock += amount;
  saveDb();
  return respond(product);
}
