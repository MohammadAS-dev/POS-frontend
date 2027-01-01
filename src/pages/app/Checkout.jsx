import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon';
import Modal from '../../components/Modal';
import { Loading, LoadError, EmptyState } from '../../components/ui';
import { listProducts, listCategories } from '../../api/products';
import { createSale } from '../../api/sales';
import { useAuth } from '../../context/AuthContext';
import { useUi } from '../../context/UiContext';
import useCarts from '../../hooks/useCarts';
import useData from '../../hooks/useData';
import { money, round2, stockLevel } from '../../utils/format';

export function cartTotals(cart) {
  const subtotal = round2(cart.items.reduce((s, i) => s + i.price * i.qty, 0));
  const value = Number(cart.discount.value) || 0;
  const raw = cart.discount.type === 'percent' ? (subtotal * Math.min(value, 100)) / 100 : value;
  const discount = round2(Math.min(Math.max(raw, 0), subtotal));
  return { subtotal, discount, total: round2(subtotal - discount), count: cart.items.reduce((n, i) => n + i.qty, 0) };
}

const stockDot = { ok: 'bg-emerald-500', low: 'bg-amber-500', out: 'bg-rose-500' };

/** Keeps only digits and one decimal point, with at most 2 decimals (e.g. "12.5"). */
const cleanDecimal = (value) => {
  const [whole, ...rest] = value.replace(/[^\d.]/g, '').split('.');
  return rest.length ? `${whole}.${rest.join('').slice(0, 2)}` : whole;
};

/**
 * Quantity box: type a number, or use the - and + buttons.
 * Typing more than the stock is capped at the stock.
 * Leaving the box empty puts the old quantity back.
 */
function QtyInput({ item, max, onChange, onTooMany }) {
  const [draft, setDraft] = useState(String(item.qty));

  useEffect(() => setDraft(String(item.qty)), [item.qty]);

  const type = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 4);
    setDraft(digits);
    const n = Number(digits);
    if (!digits || n < 1) return; // wait until the box is left
    if (n > max) {
      onTooMany(max);
      setDraft(String(max));
      onChange(max);
      return;
    }
    onChange(n);
  };

  return (
    <div className="flex items-center rounded-lg border border-slate-200">
      <button type="button" className="p-1.5 text-slate-500 hover:text-slate-900" onClick={() => onChange(item.qty - 1)} aria-label={`Decrease ${item.name}`}>
        <Icon name="minus" className="h-4 w-4" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        value={draft}
        onChange={type}
        onFocus={(e) => e.target.select()}
        onBlur={() => setDraft(String(item.qty))}
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        className="w-10 border-x border-slate-200 bg-transparent py-1 text-center text-sm font-semibold focus:bg-brand-50 focus:outline-none"
        aria-label={`Quantity of ${item.name}`}
      />
      <button
        type="button"
        className="p-1.5 text-slate-500 hover:text-slate-900 disabled:opacity-30"
        disabled={item.qty >= max}
        onClick={() => onChange(item.qty + 1)}
        aria-label={`Increase ${item.name}`}
      >
        <Icon name="plus" className="h-4 w-4" />
      </button>
    </div>
  );
}

function CartTabs({ carts, active, onSwitch, onAdd, onClose, onRename }) {
  const [editing, setEditing] = useState(null);
  return (
    <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50 py-0 pl-3 pr-12 pt-3 lg:pr-3">
      {carts.map((c) => (
        <div
          key={c.id}
          className={`group flex shrink-0 items-center gap-1 rounded-t-lg border border-b-0 px-3 py-2 text-sm ${
            c.id === active.id ? 'border-slate-200 bg-white font-semibold text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          {editing === c.id ? (
            <input
              autoFocus
              defaultValue={c.name}
              className="w-24 rounded border border-brand-300 px-1 text-sm"
              onBlur={(e) => { onRename(c.id, e.target.value); setEditing(null); }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur();
                if (e.key === 'Escape') setEditing(null);
              }}
            />
          ) : (
            <button type="button" onClick={() => onSwitch(c.id)} onDoubleClick={() => setEditing(c.id)} title="Double-click to rename">
              {c.name}
              {c.items.length > 0 && <span className="ml-1.5 rounded-full bg-brand-100 px-1.5 text-xs text-brand-700">{c.items.reduce((n, i) => n + i.qty, 0)}</span>}
            </button>
          )}
          <button type="button" onClick={() => onClose(c.id)} className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600" aria-label={`Close ${c.name}`}>
            <Icon name="x" className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      <button type="button" onClick={onAdd} className="ml-1 shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-600" aria-label="New cart" title="New cart">
        <Icon name="plus" className="h-4 w-4" />
      </button>
    </div>
  );
}

function CartPanel({ cartApi, products, onPay }) {
  const { carts, active, switchCart, addCart, closeCart, renameCart, setQty, setDiscount, clearActive } = cartApi;
  const totals = cartTotals(active);
  const stockOf = (id) => products.find((p) => p.id === id)?.stock ?? 0;
  const { toast } = useUi();

  return (
    <div className="flex h-full flex-col bg-slate-50">
      <CartTabs carts={carts} active={active} onSwitch={switchCart} onAdd={addCart} onClose={closeCart} onRename={renameCart} />
      <div className="flex-1 overflow-y-auto bg-white">
        {active.items.length === 0 ? (
          <EmptyState icon="cart" title="Cart is empty" text="Tap a product or scan a barcode to add it." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {active.items.map((item) => (
              <li key={item.productId} className="flex items-center gap-3 px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xl">{item.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-slate-500">{money(item.price)} each</p>
                </div>
                <QtyInput
                  item={item}
                  max={stockOf(item.productId)}
                  onChange={(qty) => setQty(item.productId, qty)}
                  onTooMany={(max) => toast(`Only ${max} of ${item.name} in stock.`, 'error')}
                />
                <span className="w-16 text-right text-sm font-semibold">{money(item.price * item.qty)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3 border-t border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2">
          <label htmlFor="discount" className="text-sm text-slate-600">Discount</label>
          <input
            id="discount"
            type="text"
            inputMode="decimal"
            autoComplete="off"
            className="input ml-auto w-24 py-1.5 text-right"
            value={active.discount.value || ''}
            placeholder="0"
            onChange={(e) => setDiscount({ ...active.discount, value: cleanDecimal(e.target.value) })}
          />
          <div className="flex overflow-hidden rounded-lg border border-slate-300 text-sm">
            {[['percent', '%'], ['amount', '$']].map(([type, label]) => (
              <button
                key={type}
                type="button"
                className={`px-3 py-1.5 ${active.discount.type === type ? 'bg-brand-600 text-white' : 'bg-white text-slate-600'}`}
                onClick={() => setDiscount({ ...active.discount, type })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between text-slate-500"><dt>Subtotal ({totals.count} items)</dt><dd>{money(totals.subtotal)}</dd></div>
          <div className="flex justify-between text-slate-500"><dt>Discount</dt><dd>−{money(totals.discount)}</dd></div>
          <div className="flex justify-between pt-1 text-lg font-bold text-slate-900"><dt>Total</dt><dd>{money(totals.total)}</dd></div>
        </dl>
        <div className="grid grid-cols-3 gap-2">
          <button type="button" className="btn-outline" onClick={clearActive} disabled={!active.items.length}>Clear</button>
          <button type="button" className="btn-primary col-span-2 py-3 text-base" onClick={onPay} disabled={!active.items.length}>
            Pay {money(totals.total)}
          </button>
        </div>
      </div>
    </div>
  );
}

function PaymentModal({ open, onClose, total, onConfirm, busy }) {
  const [method, setMethod] = useState('cash');
  const [received, setReceived] = useState('');

  useEffect(() => {
    if (open) {
      setMethod('cash');
      setReceived('');
    }
  }, [open]);

  const paid = Number(received) || 0;
  const change = round2(paid - total);
  const quick = [...new Set([total, Math.ceil(total), Math.ceil(total / 5) * 5, Math.ceil(total / 10) * 10, 20, 50].filter((v) => v >= total))].slice(0, 4);
  const canPay = method === 'card' || paid >= total;

  return (
    <Modal open={open} onClose={onClose} title="Take payment" size="sm">
      <p className="text-center text-sm text-slate-500">Amount due</p>
      <p className="text-center text-4xl font-extrabold text-slate-900">{money(total)}</p>

      <div className="mt-5 grid grid-cols-2 gap-2">
        {[['cash', 'Cash'], ['card', 'Card']].map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setMethod(value)}
            className={`flex items-center justify-center gap-2 rounded-xl border-2 py-3 font-semibold ${
              method === value ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 text-slate-600'
            }`}
          >
            <Icon name={value} /> {label}
          </button>
        ))}
      </div>

      {method === 'cash' ? (
        <div className="mt-5">
          <label htmlFor="received" className="label">Cash received</label>
          <input id="received" type="number" min="0" step="0.01" autoFocus className="input text-lg" value={received} onChange={(e) => setReceived(e.target.value)} />
          <div className="mt-2 flex flex-wrap gap-2">
            {quick.map((v) => (
              <button key={v} type="button" className="btn-outline btn-sm" onClick={() => setReceived(String(v))}>{v === total ? 'Exact' : money(v)}</button>
            ))}
          </div>
          <div className={`mt-4 flex justify-between rounded-lg px-4 py-3 font-semibold ${change >= 0 && received !== '' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-50 text-slate-500'}`}>
            <span>Change</span>
            <span>{received === '' ? '—' : change >= 0 ? money(change) : `${money(-change)} short`}</span>
          </div>
        </div>
      ) : (
        <p className="mt-5 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Ask the customer to tap or insert their card on the card terminal, then confirm here once it is approved.
        </p>
      )}

      <button type="button" className="btn-primary mt-6 w-full py-3 text-base" disabled={!canPay || busy} onClick={() => onConfirm(method, method === 'cash' ? paid : total)}>
        {busy ? 'Saving…' : 'Complete sale'}
      </button>
    </Modal>
  );
}

export default function Checkout() {
  const { user } = useAuth();
  const { toast } = useUi();
  const navigate = useNavigate();
  const cartApi = useCarts(user.id);
  const { data, error, reload } = useData(() => Promise.all([listProducts(), listCategories()]));
  const [products, categories] = data ?? [null, []];
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [barcode, setBarcode] = useState('');
  const [payOpen, setPayOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mobileCart, setMobileCart] = useState(false);
  const barcodeRef = useRef(null);

  useEffect(() => {
    if (products) cartApi.syncProducts(products);
  }, [products]);

  const visible = useMemo(() => {
    if (!products) return [];
    const q = query.trim().toLowerCase();
    return products.filter((p) => (category === 'all' || p.categoryId === category)
      && (!q || p.name.toLowerCase().includes(q) || p.sku.includes(q)));
  }, [products, query, category]);

  const totals = cartTotals(cartApi.active);

  const add = (product) => {
    const inCart = cartApi.active.items.find((i) => i.productId === product.id)?.qty || 0;
    if (inCart >= product.stock) {
      toast(product.stock ? `Only ${product.stock} of ${product.name} in stock.` : `${product.name} is out of stock.`, 'error');
      return;
    }
    cartApi.addItem(product);
  };

  const onBarcode = (e) => {
    e.preventDefault();
    const code = barcode.trim();
    if (!code) return;
    const product = products.find((p) => p.sku === code);
    if (product) add(product);
    else toast(`No product with barcode ${code}.`, 'error');
    setBarcode('');
    barcodeRef.current?.focus();
  };

  const completeSale = async (payment, paid) => {
    setBusy(true);
    try {
      const sale = await createSale({
        items: cartApi.active.items,
        discount: totals.discount,
        payment,
        paid,
        total: totals.total,
      });
      cartApi.closeCart(cartApi.active.id);
      toast(`Sale ${sale.invoice} completed.`);
      navigate(`/app/sales/${sale.id}`, { state: { justSold: true } });
    } catch (err) {
      toast(err.message, 'error');
      reload(); // shows the new stock and prices
      setBusy(false);
      setPayOpen(false);
    }
  };

  if (error) return <LoadError message={error.message} onRetry={reload} />;
  if (!products) return <Loading />;

  return (
    <div className="-m-4 sm:-m-6 lg:-m-8">
      <div className="grid lg:h-screen lg:grid-cols-[1fr_400px]">
        {/* Products */}
        <div className="flex min-w-0 flex-col p-4 pb-28 sm:p-6 lg:overflow-y-auto lg:pb-6">
          <div className="mb-4 flex shrink-0 flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9" placeholder="Search products by name or code…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <form onSubmit={onBarcode} className="relative sm:w-56">
              <Icon name="barcode" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input ref={barcodeRef} className="input pl-9" placeholder="Scan barcode + Enter" value={barcode} onChange={(e) => setBarcode(e.target.value)} inputMode="numeric" aria-label="Barcode" />
            </form>
          </div>

          <div className="mb-4 flex shrink-0 gap-2 overflow-x-auto pb-1">
            {[{ id: 'all', name: 'All' }, ...categories].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${
                  category === c.id ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="card"><EmptyState icon="search" title="No products found" text="Try another name or category." /></div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {visible.map((p) => {
                const level = stockLevel(p);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => add(p)}
                    disabled={level === 'out'}
                    className="card group flex flex-col p-3 text-left transition hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
                  >
                    <span className="flex h-16 items-center justify-center rounded-lg bg-slate-50 text-4xl">{p.icon}</span>
                    <span className="mt-3 line-clamp-2 text-sm font-semibold text-slate-900">{p.name}</span>
                    <span className="mt-auto flex items-center justify-between pt-2">
                      <span className="font-bold text-brand-700">{money(p.price)}</span>
                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        <span className={`h-2 w-2 rounded-full ${stockDot[level]}`} />
                        {level === 'out' ? 'Out' : p.stock}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Cart: side panel on desktop */}
        <aside className="hidden border-l border-slate-200 lg:block lg:h-screen">
          <CartPanel cartApi={cartApi} products={products} onPay={() => setPayOpen(true)} />
        </aside>
      </div>

      {/* Cart: bottom bar + slide-up panel on mobile */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white p-3 shadow-[0_-4px_12px_rgba(0,0,0,0.05)] lg:hidden">
        <button type="button" className="btn-primary w-full justify-between py-3" onClick={() => setMobileCart(true)}>
          <span className="flex items-center gap-2"><Icon name="cart" />{cartApi.active.name} · {totals.count} items</span>
          <span>{money(totals.total)}</span>
        </button>
      </div>
      {mobileCart && (
        <div className="fixed inset-0 z-40 flex flex-col lg:hidden">
          <div className="h-16 shrink-0 bg-slate-900/50" onClick={() => setMobileCart(false)} aria-hidden="true" />
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-2xl">
            <button type="button" className="absolute right-3 top-3 z-10 rounded-lg bg-white p-1.5 text-slate-500 shadow" onClick={() => setMobileCart(false)} aria-label="Close cart">
              <Icon name="x" className="h-4 w-4" />
            </button>
            <CartPanel
              cartApi={cartApi}
              products={products}
              onPay={() => {
                setMobileCart(false);
                setPayOpen(true);
              }}
            />
          </div>
        </div>
      )}

      <PaymentModal open={payOpen} onClose={() => !busy && setPayOpen(false)} total={totals.total} onConfirm={completeSale} busy={busy} />
    </div>
  );
}
