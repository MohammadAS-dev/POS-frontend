// Creates the database, its tables and the demo data.
//   npm run db:setup   first time (stops if the tables already exist)
//   npm run db:init    for hosting: runs on every deploy, and only fills an empty database
//   npm run db:reset   DELETES everything in the SwiftPOS tables and starts again
import { readFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import mysql from 'mysql2/promise';
import { dbConfig, DB_NAME, SESSION_SQL, pool, whenReady } from '../src/db.js';
import * as seed from './seedData.js';

const DAYS = 90; // sales history, enough for monthly reports
const reset = process.argv.includes('--reset');
const onlyIfEmpty = process.argv.includes('--if-empty');
// Children first, so foreign keys never block a DROP.
const TABLES = ['messages', 'purchase_items', 'purchases', 'sale_items', 'sales', 'suppliers', 'customers', 'products', 'categories', 'users'];

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

// Same "random" numbers every time, so the demo always looks alike.
let s = 42;
const rand = () => {
  s = (s * 9301 + 49297) % 233280;
  return s / 233280;
};
const pick = (n) => Math.floor(rand() * n);

function daysAgo(n, hour, minute) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, minute, 0, 0);
  return d;
}

function buildSales() {
  const sales = [];
  for (let day = DAYS - 1; day >= 0; day -= 1) {
    const count = 4 + pick(6);
    for (let i = 0; i < count; i += 1) {
      const date = daysAgo(day, 8 + pick(12), pick(60));
      const items = new Map(); // product id -> quantity, so a product appears once per sale
      for (let l = 1 + pick(4); l > 0; l -= 1) items.set(1 + pick(seed.products.length), 1 + pick(3));
      const lines = [...items].map(([id, qty]) => {
        const [name, , , price, cost] = seed.products[id - 1];
        return { id, name, price, cost, qty };
      });
      const subtotal = round2(lines.reduce((sum, l) => sum + l.price * l.qty, 0));
      const discount = rand() < 0.15 ? round2(subtotal * 0.1) : 0;
      const total = round2(subtotal - discount);
      const payment = rand() < 0.6 ? 'cash' : 'card';
      const paid = payment === 'cash' ? Math.ceil(total / 5) * 5 : total;
      const sale = {
        date, lines, subtotal, discount, total, payment, paid,
        userId: 2 + pick(2), // one of the two cashiers
        customerId: rand() < 0.3 ? 1 + pick(seed.customers.length) : null,
        status: rand() < 0.04 ? 'void' : 'completed',
      };
      if (date <= new Date()) sales.push(sale); // nothing in the future
    }
  }
  return sales.sort((a, b) => a.date - b.date);
}

// The demo admin password is public (README), so an online shop must set its own.
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
function checkAdminPassword() {
  if (!ADMIN_PASSWORD && process.env.NODE_ENV !== 'production') return;
  if (ADMIN_PASSWORD.length < 10) throw new Error('Set ADMIN_PASSWORD to a private password of at least 10 characters.');
  if (Buffer.byteLength(ADMIN_PASSWORD) > 72) throw new Error('ADMIN_PASSWORD is too long.');
}

async function fill(db) {
  const users = await Promise.all(seed.users.map(async (u) => {
    const password = (u.role === 'admin' && ADMIN_PASSWORD) || u.password;
    return [u.name, u.username, await bcrypt.hash(password, 10), u.role];
  }));
  await db.query('INSERT INTO users (name, username, password_hash, role) VALUES ?', [users]);
  await db.query('INSERT INTO categories (name) VALUES ?', [seed.categories.map((c) => [c])]);
  await db.query('INSERT INTO products (name, sku, category_id, price, cost, stock, low_stock, icon) VALUES ?', [seed.products]);
  await db.query('INSERT INTO customers (name, phone, email) VALUES ?', [seed.customers]);
  await db.query('INSERT INTO suppliers (name) VALUES ?', [seed.suppliers.map((n) => [n])]);
  await db.query('INSERT INTO messages (name, email, business, topic, message) VALUES ?', [seed.messages]);

  for (const sale of buildSales()) {
    const [{ insertId }] = await db.query(
      `INSERT INTO sales (user_id, customer_id, subtotal, discount, total, payment, paid, change_amount, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [sale.userId, sale.customerId, sale.subtotal, sale.discount, sale.total, sale.payment, sale.paid, round2(sale.paid - sale.total), sale.status, sale.date],
    );
    await db.query('INSERT INTO sale_items (sale_id, product_id, name, price, cost, qty) VALUES ?',
      [sale.lines.map((l) => [insertId, l.id, l.name, l.price, l.cost, l.qty])]);
  }

  for (const [days, supplierId, lines] of seed.purchases) {
    const items = lines.map(([id, qty]) => ({ id, qty, name: seed.products[id - 1][0], cost: seed.products[id - 1][4] }));
    const total = round2(items.reduce((sum, i) => sum + i.cost * i.qty, 0));
    const [{ insertId }] = await db.query('INSERT INTO purchases (supplier_id, user_id, total, created_at) VALUES (?, 1, ?, ?)',
      [supplierId, total, daysAgo(days, 9, 30)]);
    await db.query('INSERT INTO purchase_items (purchase_id, product_id, name, cost, qty) VALUES ?',
      [items.map((i) => [insertId, i.id, i.name, i.cost, i.qty])]);
  }
}

async function main() {
  const db = await whenReady(() => mysql.createConnection({ ...dbConfig, multipleStatements: true }));
  try {
    await db.query(SESSION_SQL);
    await db.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci', [DB_NAME]);
    await db.query('USE ??', [DB_NAME]);

    const [existing] = await db.query('SHOW TABLES');
    if (existing.length && onlyIfEmpty) {
      const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM users');
      if (!n) throw new Error('The tables exist but have no users: an earlier setup did not finish. Run: npm run db:reset');
      console.log(`Database "${DB_NAME}" is already set up. Nothing changed.`);
      return;
    }
    if (existing.length && !reset) {
      throw new Error(`Database "${DB_NAME}" already has tables. To erase it and start again, run: npm run db:reset`);
    }
    checkAdminPassword();
    if (reset) await db.query('DROP TABLE IF EXISTS ??', [TABLES]);

    await db.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
    await db.beginTransaction(); // all the demo data is saved, or none of it
    await fill(db);
    await db.commit();

    console.log(`Database "${DB_NAME}" is ready:`);
    for (const table of [...TABLES].reverse()) {
      const [[{ n }]] = await db.query('SELECT COUNT(*) AS n FROM ??', [table]);
      console.log(`  ${table.padEnd(15)} ${n} rows`);
    }
  } finally {
    await db.end();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(`Setup failed: ${err.message || err.code}`);
  process.exitCode = 1;
});
