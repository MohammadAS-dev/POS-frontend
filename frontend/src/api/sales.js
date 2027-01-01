import { http } from './client';

/** Sales between two YYYY-MM-DD dates (inclusive), newest first. Without dates: the last 7 days. */
export const listSales = ({ from, to } = {}) => http.get('/sales', { params: { from, to } });

export const getSale = (id) => http.get(`/sales/${encodeURIComponent(id)}`);

/**
 * Records a sale and lowers the stock. The server uses its own prices. `total` is what
 * the cashier saw, so the sale is refused if a price changed in the meantime.
 */
export const createSale = ({ items, discount, payment, paid, total }) => http.post('/sales', {
  items: items.map(({ productId, qty }) => ({ productId, qty })), discount, payment, paid, total,
});

/** Cancels a sale and puts its items back in stock. */
export const voidSale = (id) => http.post(`/sales/${id}/void`);
