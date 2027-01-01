import { useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import { PageHeader, StatCard, Loading, LoadError, EmptyState } from '../../components/ui';
import { BestSellersPanel, Panel, RecentSalesPanel, RevenuePanel, StockPanel } from '../../components/dashboard';
import { bestSellers, dailySummary, revenueByDay } from '../../api/reports';
import { deleteMessage, listMessages } from '../../api/messages';
import { listProducts } from '../../api/products';
import { listSales } from '../../api/sales';
import { listUsers, updateUser } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { useUi } from '../../context/UiContext';
import useData from '../../hooks/useData';
import { dateTime, lowStock, money, toDateInput } from '../../utils/format';

function DayTotals({ day, isToday }) {
  const { data: summary, error, reload } = useData(() => dailySummary(day), [day]);
  if (error) return <LoadError message={error.message} onRetry={reload} />;
  if (!summary) return <Loading />;
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard icon="cash" label={isToday ? 'Revenue today' : 'Revenue'} value={money(summary.revenue)} hint={`Cash ${money(summary.cash)} · Card ${money(summary.card)}`} />
      <StatCard icon="receipt" tone="green" label="Sales" value={summary.count} hint={`${summary.items} items sold`} />
      <StatCard icon="tag" tone="amber" label="Average sale" value={money(summary.average)} />
      <StatCard icon="chart" tone="green" label="Estimated profit" value={money(summary.profit)} hint="Price minus cost, after discounts" />
    </div>
  );
}

/** For admins: the whole shop, accounts to approve and messages from the website. */
export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast, confirm } = useUi();
  const [day, setDay] = useState(toDateInput());
  const { data, error, reload } = useData(() => Promise.all([
    revenueByDay(), bestSellers(), listProducts(), listSales(), listUsers(), listMessages(),
  ]));

  const isToday = day === toDateInput();

  const run = async (action, message) => {
    try {
      await action();
      toast(message);
    } catch (err) {
      toast(err.message, 'error');
    }
    reload();
  };

  const removeMessage = async (m) => {
    const ok = await confirm({ title: `Delete the message from ${m.name}?`, message: 'This cannot be undone.', confirmText: 'Delete', danger: true });
    if (ok) run(() => deleteMessage(m.id), 'Message deleted.');
  };

  const [week, best, products, sales, users, messages] = data ?? [];
  const waiting = users?.filter((u) => !u.approved) ?? [];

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

      {waiting.length > 0 && (
        <Panel title="Accounts waiting for approval" subtitle="They cannot log in until you approve them." link="/app/users" linkText="Manage users" className="mb-6 border-amber-300">
          <ul className="divide-y divide-slate-100">
            {waiting.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{u.name}</p>
                  <p className="text-xs text-slate-500"><span className="font-mono">{u.username}</span> · signed up {dateTime(u.createdAt)}</p>
                </div>
                <button type="button" className="btn-primary btn-sm" onClick={() => run(() => updateUser(u.id, { approved: true }), `${u.name} can now log in.`)}>
                  <Icon name="check" className="h-4 w-4" />Approve
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <DayTotals day={day} isToday={isToday} />

      <div className="mt-6">
        {error ? <LoadError message={error.message} onRetry={reload} /> : !data ? <Loading /> : (
          <>
            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <RevenuePanel title="Revenue, last 7 days" days={week} className="xl:col-span-2" />
              <BestSellersPanel title="Best sellers" products={best} />
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <StockPanel products={lowStock(products)} linked />
              <RecentSalesPanel title="Recent sales" sales={sales} showCashier />
            </div>

            <Panel title="Messages from the website" subtitle={`${messages.length} received through the contact form`} className="mt-6">
              {messages.length === 0 ? <EmptyState icon="mail" title="No messages" /> : (
                <ul className="max-h-96 divide-y divide-slate-100 overflow-auto">
                  {messages.map((m) => (
                    <li key={m.id} className="flex items-start gap-3 px-5 py-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{m.name}{m.business && <span className="font-normal text-slate-500"> · {m.business}</span>} <span className="badge ml-1 bg-slate-100 capitalize text-slate-600">{m.topic}</span></p>
                        <p className="break-words text-xs text-slate-500">{m.email} · {dateTime(m.date)}</p>
                        <p className="mt-1 whitespace-pre-line break-words text-sm text-slate-700">{m.message}</p>
                      </div>
                      <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600" onClick={() => removeMessage(m)} aria-label={`Delete the message from ${m.name}`}>
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </>
        )}
      </div>
    </>
  );
}
