import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader, StatCard, StockBadge, StatusBadge, Loading, EmptyState } from '../../components/ui';
import Icon from '../../components/Icon';
import { dailySummary, revenueByDay, bestSellers } from '../../api/reports';
import { listProducts } from '../../api/products';
import { listSales } from '../../api/sales';
import { useAuth } from '../../context/AuthContext';
import { money, toDateInput, dateTime, stockLevel } from '../../utils/format';

function RevenueChart({ data }) {
  const max = Math.max(...data.map((d) => d.revenue), 1);
  return (
    <div className="flex h-56 items-end gap-2 sm:gap-4">
      {data.map((d) => (
        <div key={d.day} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
          <span className="text-[11px] font-semibold text-slate-500 opacity-0 transition group-hover:opacity-100 sm:text-xs">
            {money(d.revenue)}
          </span>
          <div
            className="w-full max-w-[3rem] rounded-t-lg bg-brand-500 transition group-hover:bg-brand-600"
            style={{ height: `${Math.max((d.revenue / max) * 100, 2)}%` }}
            title={`${d.label}: ${money(d.revenue)} from ${d.count} sales`}
          />
          <span className="text-xs text-slate-500">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const [day, setDay] = useState(toDateInput());
  const [summary, setSummary] = useState(null);
  const [week, setWeek] = useState([]);
  const [best, setBest] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    revenueByDay(7).then(setWeek);
    bestSellers(30, 5).then(setBest);
    listProducts().then((list) => setLowStock(list.filter((p) => stockLevel(p) !== 'ok').sort((a, b) => a.stock - b.stock)));
    listSales().then((list) => setRecent(list.slice(0, 6)));
  }, []);

  useEffect(() => {
    setSummary(null);
    dailySummary(day).then(setSummary);
  }, [day]);

  const isToday = day === toDateInput();
  const weekTotal = week.reduce((s, d) => s + d.revenue, 0);

  return (
    <>
      <PageHeader
        title={`Hello, ${user.name.split(' ')[0]}`}
        subtitle={isToday ? 'Here is how the shop is doing today.' : `Daily report for ${new Date(`${day}T12:00`).toDateString()}.`}
        actions={(
          <>
            <input type="date" className="input w-auto" value={day} max={toDateInput()} onChange={(e) => e.target.value && setDay(e.target.value)} aria-label="Report date" />
            <Link to="/app/checkout" className="btn-primary"><Icon name="cart" className="h-4 w-4" />New sale</Link>
          </>
        )}
      />

      {summary ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard icon="cash" label={isToday ? 'Revenue today' : 'Revenue'} value={money(summary.revenue)} hint={`Cash ${money(summary.cash)} · Card ${money(summary.card)}`} />
          <StatCard icon="receipt" tone="green" label="Sales" value={summary.count} hint={`${summary.items} items sold`} />
          <StatCard icon="tag" tone="amber" label="Average sale" value={money(summary.average)} />
          {isAdmin
            ? <StatCard icon="chart" tone="green" label="Estimated profit" value={money(summary.profit)} hint="Price minus cost, after discounts" />
            : <StatCard icon="alert" tone="rose" label="Low / out of stock" value={lowStock.length} hint="Tell the admin to restock" />}
        </div>
      ) : <Loading />}

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">Revenue, last 7 days</h2>
              <p className="text-sm text-slate-500">{money(weekTotal)} in total</p>
            </div>
          </div>
          {week.length ? <RevenueChart data={week} /> : <Loading />}
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-slate-900">Best sellers</h2>
          <p className="text-sm text-slate-500">Last 30 days, by units sold</p>
          <ol className="mt-4 space-y-3">
            {best.map((b, i) => (
              <li key={b.productId} className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{b.name}</span>
                <span className="text-right text-sm">
                  <span className="font-semibold">{b.qty}</span>
                  <span className="block text-xs text-slate-400">{money(b.revenue)}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <div className="card">
          <div className="flex items-center justify-between p-5 pb-3">
            <h2 className="font-semibold text-slate-900">Stock alerts</h2>
            {isAdmin && <Link to="/app/products?filter=low" className="text-sm font-semibold text-brand-600">View all</Link>}
          </div>
          {lowStock.length === 0 ? (
            <EmptyState icon="check" title="All stocked up" text="No product is low or out of stock." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {lowStock.slice(0, 6).map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="text-xl">{p.icon}</span>
                  {isAdmin
                    ? <Link to={`/app/products/${p.id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:text-brand-600">{p.name}</Link>
                    : <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>}
                  <StockBadge product={p} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between p-5 pb-3">
            <h2 className="font-semibold text-slate-900">Recent sales</h2>
            <Link to="/app/sales" className="text-sm font-semibold text-brand-600">View all</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {recent.map((s) => (
              <li key={s.id}>
                <Link to={`/app/sales/${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{s.invoice}</p>
                    <p className="text-xs text-slate-500">{dateTime(s.date)} · {s.cashierName}</p>
                  </div>
                  {s.status === 'void' && <StatusBadge status="void" />}
                  <span className="text-sm font-semibold">{money(s.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
