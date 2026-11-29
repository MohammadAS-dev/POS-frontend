import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import { StatusBadge, Loading, EmptyState } from '../../components/ui';
import { getSale, voidSale } from '../../api/sales';
import { useAuth } from '../../context/AuthContext';
import { useUi } from '../../context/UiContext';
import { money, dateTime } from '../../utils/format';

// Dynamic page: /app/sales/:saleId shows the receipt for one sale.
export default function SaleDetail() {
  const { saleId } = useParams();
  const { state } = useLocation();
  const { isAdmin } = useAuth();
  const { toast, confirm } = useUi();
  const [sale, setSale] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setSale(null);
    setNotFound(false);
    getSale(saleId).then(setSale).catch(() => setNotFound(true));
  }, [saleId]);

  if (notFound) {
    return (
      <div className="card">
        <EmptyState icon="receipt" title="Sale not found" text={`There is no sale number ${saleId}.`} action={<Link to="/app/sales" className="btn-primary">Back to sales</Link>} />
      </div>
    );
  }
  if (!sale) return <Loading />;

  const onVoid = async () => {
    const ok = await confirm({
      title: `Void ${sale.invoice}?`,
      message: 'The sale is cancelled and all its items go back into stock. The record stays in the history, marked as void.',
      confirmText: 'Void sale',
      danger: true,
    });
    if (!ok) return;
    try {
      setSale(await voidSale(sale.id));
      toast('Sale voided and stock returned.');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link to="/app/sales" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
          <Icon name="arrowLeft" className="h-4 w-4" /> All sales
        </Link>
        <div className="flex gap-2">
          {isAdmin && sale.status === 'completed' && (
            <button type="button" className="btn-outline text-rose-600 hover:bg-rose-50" onClick={onVoid}><Icon name="ban" className="h-4 w-4" />Void sale</button>
          )}
          <button type="button" className="btn-outline" onClick={() => window.print()}><Icon name="print" className="h-4 w-4" />Print receipt</button>
          <Link to="/app/checkout" className="btn-primary"><Icon name="cart" className="h-4 w-4" />New sale</Link>
        </div>
      </div>

      {state?.justSold && sale.status === 'completed' && (
        <div className="mb-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800 print:hidden">
          <Icon name="check" className="h-6 w-6" />
          <div>
            <p className="font-semibold">Sale completed</p>
            {sale.payment === 'cash' && <p className="text-sm">Give the customer {money(sale.change)} change.</p>}
          </div>
        </div>
      )}

      <article className="card mx-auto max-w-md p-6 font-mono text-sm print:max-w-none print:border-0 print:shadow-none">
        <header className="text-center">
          <p className="font-sans text-xl font-extrabold">SwiftPOS Demo Shop</p>
          <p className="text-xs text-slate-500">Beirut, Lebanon</p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <span className="font-bold">{sale.invoice}</span>
            <span className="font-sans"><StatusBadge status={sale.status} /></span>
          </div>
          <p className="text-xs text-slate-500">{dateTime(sale.date)} · Cashier: {sale.cashierName}</p>
        </header>

        <table className="mt-5 w-full">
          <thead>
            <tr className="border-y border-dashed border-slate-300 text-left text-xs text-slate-500">
              <th className="py-2 font-normal">Item</th>
              <th className="py-2 text-right font-normal">Qty</th>
              <th className="py-2 text-right font-normal">Amount</th>
            </tr>
          </thead>
          <tbody>
            {sale.items.map((i) => (
              <tr key={i.productId}>
                <td className="py-1.5 pr-2">
                  {isAdmin ? <Link to={`/app/products/${i.productId}`} className="hover:underline print:no-underline">{i.name}</Link> : i.name}
                  <span className="block text-xs text-slate-500">@ {money(i.price)}</span>
                </td>
                <td className="py-1.5 text-right align-top">{i.qty}</td>
                <td className="py-1.5 text-right align-top">{money(i.price * i.qty)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-3 space-y-1 border-t border-dashed border-slate-300 pt-3">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(sale.subtotal)}</dd></div>
          {sale.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>−{money(sale.discount)}</dd></div>}
          <div className="flex justify-between text-base font-bold"><dt>TOTAL</dt><dd>{money(sale.total)}</dd></div>
          <div className="flex justify-between pt-2 text-slate-600"><dt>Paid ({sale.payment})</dt><dd>{money(sale.paid)}</dd></div>
          {sale.payment === 'cash' && <div className="flex justify-between text-slate-600"><dt>Change</dt><dd>{money(sale.change)}</dd></div>}
        </dl>

        <p className="mt-6 text-center text-xs text-slate-500">Thank you for shopping with us!</p>
      </article>
    </div>
  );
}
