import { http } from './client';

/** Supplier names, for the suggestions in the purchase form. */
export const listSuppliers = async () => (await http.get('/suppliers')).map((s) => s.name);

export const listPurchases = () => http.get('/purchases');

/** Records goods received from a supplier and raises stock. Lines left empty are skipped. */
export const createPurchase = ({ supplier, items }) => http.post('/purchases', {
  supplier,
  items: items.filter((i) => i.productId || i.qty).map(({ productId, qty, cost }) => ({ productId, qty, cost })),
});

/** Undoes a purchase: removes its quantities from stock again. */
export const revertPurchase = (id) => http.post(`/purchases/${id}/revert`);
