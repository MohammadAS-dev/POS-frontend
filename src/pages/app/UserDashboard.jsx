import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import { PageHeader, StatCard, Loading, LoadError } from '../../components/ui';
import { BestSellersPanel, RecentSalesPanel, RevenuePanel, StockPanel } from '../../components/dashboard';
import { bestSellers, dailySummary, revenueByDay } from '../../api/reports';
import { listProducts } from '../../api/products';
import { listSales } from '../../api/sales';
import { useAuth } from '../../context/AuthContext';
import useData from '../../hooks/useData';
import { lowStock, money } from '../../utils/format';

/** For cashiers: their own work, not the results of the whole shop. */
export default function UserDashboard() {
  const { user } = useAuth();
  const mine = { mine: true };
  const { data, error, reload } = useData(() => Promise.all([
    dailySummary(undefined, mine), revenueByDay(mine), bestSellers(mine), listProducts(), listSales(),
  ]), [user.id]);

  if (error) return <LoadError message={error.message} onRetry={reload} />;
  if (!data) return <Loading />;
  const [today, week, best, products, sales] = data;

  return (
    <>
      <PageHeader
        title={`Hello, ${user.name.split(' ')[0]}`}
        subtitle="Your sales today and this week."
        actions={<Link to="/app/checkout" className="btn-primary"><Icon name="cart" className="h-4 w-4" />New sale</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon="receipt" tone="green" label="My sales today" value={today.count} hint={`${today.items} items sold`} />
        <StatCard icon="chart" label="I sold today" value={money(today.revenue)} hint={`Average ${money(today.average)} per sale`} />
        <StatCard icon="cash" tone="amber" label="Cash I collected" value={money(today.cash)} hint="To hand over at the end of the day" />
        <StatCard icon="card" label="Card payments" value={money(today.card)} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        <RevenuePanel title="My sales, last 7 days" days={week} className="xl:col-span-2" />
        <BestSellersPanel title="What I sell most" products={best} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
        <RecentSalesPanel title="My recent sales" sales={sales.filter((s) => s.cashierId === user.id)} />
        <StockPanel products={lowStock(products)} subtitle="Tell the admin to restock" />
      </div>
    </>
  );
}
