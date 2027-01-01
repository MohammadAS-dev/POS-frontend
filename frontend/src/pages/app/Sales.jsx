import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader, StatusBadge, Loading, LoadError, EmptyState } from '../../components/ui';
import Icon from '../../components/Icon';
import { listSales } from '../../api/sales';
import { useAuth } from '../../context/AuthContext';
import useData from '../../hooks/useData';
import { money, dateTime, toDateInput, daysAgo, round2 } from '../../utils/format';

const presets = [
  { label: 'Today', from: 0 },
  { label: '7 days', from: 6 },
  { label: '30 days', from: 29 },
];

export default function Sales() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [range, setRange] = useState({ from: toDateInput(daysAgo(6)), to: toDateInput() });
  const [mineOnly, setMineOnly] = useState(!isAdmin);
  const { data: sales, error, reload } = useData(() => listSales(range), [range]);

  const visible = (sales || []).filter((s) => !mineOnly || s.cashierId === user.id);
  const completed = visible.filter((s) => s.status === 'completed');
  const total = round2(completed.reduce((sum, s) => sum + s.total, 0));

  return (
    <>
      <PageHeader
        title="Sales history"
        subtitle={sales ? `${completed.length} completed sales · ${money(total)}` : error ? '' : 'Loading…'}
        actions={<Link to="/app/checkout" className="btn-primary"><Icon name="cart" className="h-4 w-4" />New sale</Link>}
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-end">
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <div>
              <label htmlFor="from" className="label">From</label>
              <input id="from" type="date" className="input" value={range.from} max={range.to} onChange={(e) => e.target.value && setRange((r) => ({ ...r, from: e.target.value }))} />
            </div>
            <div>
              <label htmlFor="to" className="label">To</label>
              <input id="to" type="date" className="input" value={range.to} min={range.from} max={toDateInput()} onChange={(e) => e.target.value && setRange((r) => ({ ...r, to: e.target.value }))} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button key={p.label} type="button" className="btn-outline btn-sm" onClick={() => setRange({ from: toDateInput(daysAgo(p.from)), to: toDateInput() })}>
                {p.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600 lg:ml-auto">
            <input type="checkbox" className="h-4 w-4 rounded border-slate-300 text-brand-600" checked={mineOnly} onChange={(e) => setMineOnly(e.target.checked)} />
            Only my sales
          </label>
        </div>

        {error ? <LoadError message={error.message} onRetry={reload} /> : !sales ? <Loading /> : visible.length === 0 ? (
          <EmptyState icon="receipt" title="No sales in this period" text="Pick other dates or ring up a new sale." />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Date</th>
                  <th>Cashier</th>
                  <th className="text-right">Items</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((s) => (
                  <tr key={s.id} className={`cursor-pointer hover:bg-slate-50 ${s.status === 'void' ? 'text-slate-400' : ''}`} onClick={() => navigate(`/app/sales/${s.id}`)}>
                    <td><Link to={`/app/sales/${s.id}`} className="font-semibold text-brand-600 hover:underline" onClick={(e) => e.stopPropagation()}>{s.invoice}</Link></td>
                    <td>{dateTime(s.date)}</td>
                    <td>{s.cashierName}</td>
                    <td className="text-right">{s.items.reduce((n, i) => n + i.qty, 0)}</td>
                    <td className="capitalize">{s.payment}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td className={`text-right font-semibold ${s.status === 'void' ? 'line-through' : ''}`}>{money(s.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
