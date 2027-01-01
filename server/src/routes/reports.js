import { Router } from 'express';
import { pool } from '../db.js';
import { ApiError } from '../errors.js';
import { requireAuth } from '../middleware/auth.js';
import { addDays, readDay, readRange, shopDay, startOfDay } from '../shopDay.js';
import { round2 } from '../validate.js';

/** Which sales count: completed ones in the period, and with ?mine=true only the user's own. */
function filter(req, start, end) {
  const mine = req.query.mine === 'true';
  return {
    where: `s.status = 'completed' AND s.created_at >= ? AND s.created_at < ?${mine ? ' AND s.user_id = ?' : ''}`,
    values: mine ? [start, end, req.user.id] : [start, end],
  };
}

export function reportRoutes() {
  const router = Router();
  router.use(requireAuth);

  // Totals for one day, e.g. ?day=2026-12-29 (default: today).
  router.get('/daily', async (req, res) => {
    const day = req.query.day ? readDay(req.query.day, 'Day') : shopDay();
    const { where, values } = filter(req, startOfDay(day), startOfDay(addDays(day, 1)));
    const [[sales]] = await pool.execute(
      `SELECT COUNT(*) AS count, COALESCE(SUM(s.total), 0) AS revenue, COALESCE(SUM(IF(s.payment = 'cash', s.total, 0)), 0) AS cash
       FROM sales s WHERE ${where}`,
      values,
    );
    const [[items]] = await pool.execute(
      `SELECT COALESCE(SUM(i.qty), 0) AS qty, COALESCE(SUM(i.qty * i.cost), 0) AS cost
       FROM sale_items i JOIN sales s ON s.id = i.sale_id WHERE ${where}`,
      values,
    );
    res.json({
      day,
      count: sales.count,
      items: items.qty,
      revenue: sales.revenue, // after discounts
      average: sales.count ? round2(sales.revenue / sales.count) : 0,
      cash: sales.cash,
      card: round2(sales.revenue - sales.cash),
      // Uses the cost saved with each sale. Cashiers do not see what the shop paid.
      ...(req.user.role === 'admin' && { profit: round2(sales.revenue - items.cost) }),
    });
  });

  // One row per day, oldest first, also for days without sales (default: the last 7 days).
  router.get('/revenue', async (req, res) => {
    const { from, to, start, end } = readRange(req.query);
    const { where, values } = filter(req, start, end);
    const [sales] = await pool.execute(`SELECT s.created_at AS date, s.total FROM sales s WHERE ${where}`, values);

    const days = new Map();
    for (let day = from; day <= to; day = addDays(day, 1)) days.set(day, { day, revenue: 0, count: 0 });
    for (const sale of sales) {
      const row = days.get(shopDay(sale.date));
      row.revenue = round2(row.revenue + sale.total);
      row.count += 1;
    }
    res.json([...days.values()]);
  });

  // Products by units sold (default: the top 5 of the last 30 days). Revenue is before discounts.
  router.get('/best-sellers', async (req, res) => {
    const { start, end } = readRange(req.query, 30);
    const limit = Number(req.query.limit ?? 5);
    if (!Number.isInteger(limit) || limit < 1 || limit > 50) throw new ApiError(400, 'Limit must be between 1 and 50.');
    const { where, values } = filter(req, start, end);
    const [rows] = await pool.query(
      `SELECT p.id AS productId, p.name, SUM(i.qty) AS qty, SUM(i.qty * i.price) AS revenue
       FROM sale_items i JOIN sales s ON s.id = i.sale_id JOIN products p ON p.id = i.product_id
       WHERE ${where} GROUP BY p.id, p.name ORDER BY qty DESC, revenue DESC, p.id LIMIT ?`,
      [...values, limit],
    );
    res.json(rows);
  });

  return router;
}
