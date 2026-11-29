// Demo data used in phase 1 (front end only).
// In phase 2 this data will live in the MySQL database instead.

import { round2 } from '../utils/format';

export const categories = [
  { id: 'c1', name: 'Coffee' },
  { id: 'c2', name: 'Bakery' },
  { id: 'c3', name: 'Cold Drinks' },
  { id: 'c4', name: 'Snacks' },
  { id: 'c5', name: 'Grocery' },
];

const products = [
  { id: 'p1', name: 'Espresso', sku: '1001', categoryId: 'c1', price: 1.5, cost: 0.4, stock: 120, lowStock: 20, icon: '☕' },
  { id: 'p2', name: 'Cappuccino', sku: '1002', categoryId: 'c1', price: 2.75, cost: 0.8, stock: 95, lowStock: 20, icon: '☕' },
  { id: 'p3', name: 'Caffe Latte', sku: '1003', categoryId: 'c1', price: 3.0, cost: 0.9, stock: 80, lowStock: 20, icon: '🥛' },
  { id: 'p4', name: 'Turkish Coffee', sku: '1004', categoryId: 'c1', price: 1.75, cost: 0.5, stock: 14, lowStock: 15, icon: '☕' },
  { id: 'p5', name: 'Iced Mocha', sku: '1005', categoryId: 'c1', price: 3.5, cost: 1.1, stock: 60, lowStock: 15, icon: '🧋' },
  { id: 'p6', name: 'Butter Croissant', sku: '2001', categoryId: 'c2', price: 1.75, cost: 0.6, stock: 40, lowStock: 10, icon: '🥐' },
  { id: 'p7', name: 'Zaatar Manousheh', sku: '2002', categoryId: 'c2', price: 1.25, cost: 0.4, stock: 35, lowStock: 10, icon: '🫓' },
  { id: 'p8', name: 'Chocolate Muffin', sku: '2003', categoryId: 'c2', price: 2.0, cost: 0.7, stock: 6, lowStock: 8, icon: '🧁' },
  { id: 'p9', name: 'Cheese Sandwich', sku: '2004', categoryId: 'c2', price: 3.25, cost: 1.4, stock: 22, lowStock: 8, icon: '🥪' },
  { id: 'p10', name: 'Mineral Water 500ml', sku: '3001', categoryId: 'c3', price: 0.5, cost: 0.15, stock: 200, lowStock: 40, icon: '💧' },
  { id: 'p11', name: 'Fresh Orange Juice', sku: '3002', categoryId: 'c3', price: 2.5, cost: 0.9, stock: 30, lowStock: 10, icon: '🍊' },
  { id: 'p12', name: 'Cola Can', sku: '3003', categoryId: 'c3', price: 1.0, cost: 0.45, stock: 0, lowStock: 24, icon: '🥤' },
  { id: 'p13', name: 'Iced Tea Peach', sku: '3004', categoryId: 'c3', price: 1.25, cost: 0.5, stock: 48, lowStock: 12, icon: '🧃' },
  { id: 'p14', name: 'Potato Chips', sku: '4001', categoryId: 'c4', price: 1.0, cost: 0.4, stock: 64, lowStock: 15, icon: '🥔' },
  { id: 'p15', name: 'Chocolate Bar', sku: '4002', categoryId: 'c4', price: 1.25, cost: 0.55, stock: 9, lowStock: 12, icon: '🍫' },
  { id: 'p16', name: 'Mixed Nuts 100g', sku: '4003', categoryId: 'c4', price: 2.25, cost: 1.1, stock: 27, lowStock: 8, icon: '🥜' },
  { id: 'p17', name: 'Milk 1L', sku: '5001', categoryId: 'c5', price: 1.6, cost: 1.0, stock: 36, lowStock: 10, icon: '🥛' },
  { id: 'p18', name: 'Bread Loaf', sku: '5002', categoryId: 'c5', price: 1.2, cost: 0.6, stock: 18, lowStock: 6, icon: '🍞' },
  { id: 'p19', name: 'Eggs (12 pack)', sku: '5003', categoryId: 'c5', price: 3.4, cost: 2.4, stock: 12, lowStock: 5, icon: '🥚' },
  { id: 'p20', name: 'Olive Oil 500ml', sku: '5004', categoryId: 'c5', price: 6.5, cost: 4.2, stock: 15, lowStock: 4, icon: '🫒' },
];

const users = [
  { id: 'u1', name: 'Mohammad Al Saleh', username: 'Mohammad', password: 'admin123', role: 'admin', active: true },
  { id: 'u2', name: 'Rami Haddad', username: 'cashier', password: 'cashier123', role: 'cashier', active: true },
  { id: 'u3', name: 'Lina Khoury', username: 'lina', password: 'lina123', role: 'cashier', active: true },
];

export const suppliers = ['Beirut Coffee Roasters', 'Golden Bakery Supplies', 'Cedar Beverages', 'Fresh Farm Market'];

// Same "random" numbers on every reset, so the demo always looks the same.
function seededRandom(seed) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function buildSales(rand) {
  const sales = [];
  const cashiers = users.filter((u) => u.role === 'cashier');
  const now = new Date();
  let id = 1;

  for (let day = 13; day >= 0; day -= 1) {
    const count = 4 + Math.floor(rand() * 6);
    for (let i = 0; i < count; i += 1) {
      const date = new Date(now);
      date.setDate(now.getDate() - day);
      date.setHours(8 + Math.floor(rand() * 12), Math.floor(rand() * 60), 0, 0);
      if (date > now) continue; // no sales in the future for today

      const lines = 1 + Math.floor(rand() * 4);
      const items = [];
      for (let l = 0; l < lines; l += 1) {
        const p = products[Math.floor(rand() * products.length)];
        if (items.some((it) => it.productId === p.id)) continue;
        items.push({ productId: p.id, name: p.name, price: p.price, qty: 1 + Math.floor(rand() * 3) });
      }
      const subtotal = round2(items.reduce((s, it) => s + it.price * it.qty, 0));
      const discount = rand() < 0.15 ? round2(subtotal * 0.1) : 0;
      const total = round2(subtotal - discount);
      const payment = rand() < 0.6 ? 'cash' : 'card';
      const paid = payment === 'cash' ? Math.ceil(total / 5) * 5 : total;
      const cashier = cashiers[Math.floor(rand() * cashiers.length)];

      sales.push({
        id,
        invoice: `INV-${String(id).padStart(5, '0')}`,
        date: date.toISOString(),
        cashierId: cashier.id,
        cashierName: cashier.name,
        items,
        subtotal,
        discount,
        total,
        payment,
        paid,
        change: round2(paid - total),
        status: rand() < 0.04 ? 'void' : 'completed',
      });
      id += 1;
    }
  }
  return sales.sort((a, b) => a.date.localeCompare(b.date)).map((s, i) => ({
    ...s,
    id: i + 1,
    invoice: `INV-${String(i + 1).padStart(5, '0')}`,
  }));
}

function buildPurchases() {
  const at = (n) => {
    const d = new Date();
    d.setDate(d.getDate() - n);
    d.setHours(9, 30, 0, 0);
    return d.toISOString();
  };
  const make = (id, days, supplier, lines) => {
    const items = lines.map(([pid, qty]) => {
      const p = products.find((x) => x.id === pid);
      return { productId: p.id, name: p.name, cost: p.cost, qty };
    });
    return {
      id,
      reference: `PO-${String(id).padStart(4, '0')}`,
      date: at(days),
      supplier,
      items,
      total: round2(items.reduce((s, it) => s + it.cost * it.qty, 0)),
      status: 'received',
    };
  };
  return [
    make(1, 12, 'Beirut Coffee Roasters', [['p1', 100], ['p2', 80], ['p3', 60]]),
    make(2, 9, 'Golden Bakery Supplies', [['p6', 40], ['p7', 40], ['p8', 30]]),
    make(3, 5, 'Cedar Beverages', [['p10', 150], ['p13', 48], ['p11', 30]]),
    make(4, 2, 'Fresh Farm Market', [['p17', 24], ['p18', 20], ['p19', 12]]),
  ];
}

export function buildSeed() {
  const rand = seededRandom(42);
  const sales = buildSales(rand);
  const purchases = buildPurchases();
  return {
    categories: structuredClone(categories),
    products: structuredClone(products),
    users: structuredClone(users),
    suppliers: [...suppliers],
    sales,
    purchases,
    messages: [],
    counters: { sale: sales.length, purchase: purchases.length, product: products.length, user: users.length },
  };
}
