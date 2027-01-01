// Demo data. The staff, products and suppliers are the same as in the phase 1 front end.
// Customers and messages are invented.

export const users = [
  { name: 'Mohammad Al Saleh', username: 'Mohammad', password: 'admin123', role: 'admin' },
  { name: 'Rami Haddad', username: 'cashier', password: 'cashier123', role: 'cashier' },
  { name: 'Lina Khoury', username: 'lina', password: 'lina123', role: 'cashier' },
];

export const categories = ['Coffee', 'Bakery', 'Cold Drinks', 'Snacks', 'Grocery'];

// name, sku, category id, price, cost, stock, low stock, icon
export const products = [
  ['Espresso', '1001', 1, 1.5, 0.4, 120, 20, '☕'],
  ['Cappuccino', '1002', 1, 2.75, 0.8, 95, 20, '☕'],
  ['Caffe Latte', '1003', 1, 3.0, 0.9, 80, 20, '🥛'],
  ['Turkish Coffee', '1004', 1, 1.75, 0.5, 14, 15, '☕'],
  ['Iced Mocha', '1005', 1, 3.5, 1.1, 60, 15, '🧋'],
  ['Butter Croissant', '2001', 2, 1.75, 0.6, 40, 10, '🥐'],
  ['Zaatar Manousheh', '2002', 2, 1.25, 0.4, 35, 10, '🫓'],
  ['Chocolate Muffin', '2003', 2, 2.0, 0.7, 6, 8, '🧁'],
  ['Cheese Sandwich', '2004', 2, 3.25, 1.4, 22, 8, '🥪'],
  ['Mineral Water 500ml', '3001', 3, 0.5, 0.15, 200, 40, '💧'],
  ['Fresh Orange Juice', '3002', 3, 2.5, 0.9, 30, 10, '🍊'],
  ['Cola Can', '3003', 3, 1.0, 0.45, 0, 24, '🥤'],
  ['Iced Tea Peach', '3004', 3, 1.25, 0.5, 48, 12, '🧃'],
  ['Potato Chips', '4001', 4, 1.0, 0.4, 64, 15, '🥔'],
  ['Chocolate Bar', '4002', 4, 1.25, 0.55, 9, 12, '🍫'],
  ['Mixed Nuts 100g', '4003', 4, 2.25, 1.1, 27, 8, '🥜'],
  ['Milk 1L', '5001', 5, 1.6, 1.0, 36, 10, '🥛'],
  ['Bread Loaf', '5002', 5, 1.2, 0.6, 18, 6, '🍞'],
  ['Eggs (12 pack)', '5003', 5, 3.4, 2.4, 12, 5, '🥚'],
  ['Olive Oil 500ml', '5004', 5, 6.5, 4.2, 15, 4, '🫒'],
];

export const suppliers = ['Beirut Coffee Roasters', 'Golden Bakery Supplies', 'Cedar Beverages', 'Fresh Farm Market'];

export const customers = [
  ['Nour Demo', '00 000 001', 'nour@example.com'],
  ['Karim Demo', '00 000 002', 'karim@example.com'],
  ['Maya Demo', '00 000 003', null],
  ['Ali Demo', '00 000 004', 'ali@example.com'],
  ['Sara Demo', '00 000 005', null],
  ['Corner Office Demo', '00 000 006', 'office@example.com'],
];

// days ago, supplier id, [product id, quantity]
export const purchases = [
  [75, 1, [[1, 150], [2, 100], [5, 60]]],
  [60, 2, [[6, 80], [7, 80], [9, 40]]],
  [45, 3, [[10, 200], [12, 96], [13, 60]]],
  [30, 4, [[17, 48], [18, 40], [19, 24], [20, 20]]],
  [12, 1, [[1, 100], [2, 80], [3, 60]]],
  [9, 2, [[6, 40], [7, 40], [8, 30]]],
  [5, 3, [[10, 150], [13, 48], [11, 30]]],
  [2, 4, [[17, 24], [18, 20], [19, 12]]],
];

export const messages = [
  ['Nour Demo', 'nour@example.com', 'Demo Café', 'demo', 'Hello, I would like to see how the checkout works.'],
  ['Karim Demo', 'karim@example.com', null, 'demo', 'Does SwiftPOS work with a USB barcode scanner?'],
];
