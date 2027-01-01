import { http } from './client';

// With { mine: true } a report counts only the sales of the logged-in user.

/** Totals for one day (YYYY-MM-DD). Only admins get the profit. */
export const dailySummary = (day, { mine } = {}) => http.get('/reports/daily', { params: { day, mine } });

/** Revenue for each of the last 7 days, oldest first. */
export const revenueByDay = async ({ mine } = {}) => {
  const days = await http.get('/reports/revenue', { params: { mine } });
  return days.map((d) => ({ ...d, label: new Date(`${d.day}T12:00`).toLocaleDateString('en-GB', { weekday: 'short' }) }));
};

/** The 5 best-selling products of the last 30 days. */
export const bestSellers = ({ mine } = {}) => http.get('/reports/best-sellers', { params: { mine } });
