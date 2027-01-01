// Panels shared by the admin and the user dashboard.
import { Link } from 'react-router-dom';
import { EmptyState, StatusBadge, StockBadge } from './ui';
import { dateTime, money } from '../utils/format';

export function Panel({ title, subtitle, link, linkText = 'View all', className = '', children }) {
  return (
    <section className={`card ${className}`}>
      <div className="flex items-start justify-between gap-3 p-5 pb-3">
        <div>
          <h2 className="font-semibold text-slate-900">{title}</h2>
          {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
        </div>
        {link && <Link to={link} className="shrink-0 text-sm font-semibold text-brand-600">{linkText}</Link>}
      </div>
      {children}
    </section>
  );
}

export function RevenuePanel({ title, days, className }) {
  const max = Math.max(...days.map((d) => d.revenue), 1);
  const total = days.reduce((sum, d) => sum + d.revenue, 0);
  return (
    <Panel title={title} subtitle={`${money(total)} in total`} className={className}>
      <div className="flex h-56 items-end gap-2 p-5 pt-2 sm:gap-4">
        {days.map((d) => (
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
    </Panel>
  );
}

export function BestSellersPanel({ title, products }) {
  return (
    <Panel title={title} subtitle="Last 30 days, by units sold">
      {products.length === 0 ? <EmptyState icon="chart" title="No sales yet" /> : (
        <ol className="space-y-3 p-5 pt-1">
          {products.map((p, i) => (
            <li key={p.productId} className="flex items-center gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
              <span className="text-right text-sm">
                <span className="font-semibold">{p.qty}</span>
                <span className="block text-xs text-slate-400">{money(p.revenue)}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

/** With linked, each product opens its page (only admins can open those). */
export function StockPanel({ products, subtitle, linked }) {
  return (
    <Panel title="Stock alerts" subtitle={subtitle} link={linked && '/app/products?filter=low'}>
      {products.length === 0 ? (
        <EmptyState icon="check" title="All stocked up" text="No product is low or out of stock." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {products.slice(0, 6).map((p) => (
            <li key={p.id} className="flex items-center gap-3 px-5 py-3">
              <span className="text-xl">{p.icon}</span>
              {linked
                ? <Link to={`/app/products/${p.id}`} className="min-w-0 flex-1 truncate text-sm font-medium hover:text-brand-600">{p.name}</Link>
                : <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>}
              <StockBadge product={p} />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function RecentSalesPanel({ title, sales, showCashier }) {
  return (
    <Panel title={title} subtitle="Last 7 days" link="/app/sales">
      {sales.length === 0 ? <EmptyState icon="receipt" title="No sales in the last 7 days" /> : (
        <ul className="divide-y divide-slate-100">
          {sales.slice(0, 6).map((s) => (
            <li key={s.id}>
              <Link to={`/app/sales/${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{s.invoice}</p>
                  <p className="text-xs text-slate-500">{dateTime(s.date)}{showCashier && ` · ${s.cashierName}`}</p>
                </div>
                {s.status === 'void' && <StatusBadge status="void" />}
                <span className="text-sm font-semibold">{money(s.total)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
