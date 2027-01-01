import { http } from './client';

const path = (id) => `/products/${encodeURIComponent(id)}`;

export const listCategories = () => http.get('/categories');

export const listProducts = () => http.get('/products');

export const getProduct = (id) => http.get(path(id));

export const createProduct = (data) => http.post('/products', data);

/** Saves the details. The stock is changed with adjustStock, purchases and sales only. */
export const updateProduct = (id, data) => http.put(path(id), data);

export const deleteProduct = (id) => http.delete(path(id));

/** Adds (or removes, with a negative number) stock by hand, e.g. after a stock count. */
export const adjustStock = (id, change) => http.patch(`${path(id)}/stock`, { change });

/** Totals of all its sales, and the latest 100 of them. */
export const productHistory = (id) => http.get(`${path(id)}/history`);
