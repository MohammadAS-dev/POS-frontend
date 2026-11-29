import { Fragment, useEffect, useState } from 'react';
import Icon from '../../components/Icon';
import Modal from '../../components/Modal';
import { PageHeader, StatusBadge, Loading, EmptyState } from '../../components/ui';
import { listPurchases, createPurchase, revertPurchase, listSuppliers } from '../../api/purchases';
import { listProducts } from '../../api/products';
import { useUi } from '../../context/UiContext';
import { money, dateTime, round2 } from '../../utils/format';

const emptyLine = () => ({ key: Math.random(), productId: '', qty: '', cost: '' });

function PurchaseForm({ products, suppliers, onSubmit, onCancel }) {
  const [supplier, setSupplier] = useState('');
  const [lines, setLines] = useState([emptyLine()]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const setLine = (key, field, value) => setLines((ls) => ls.map((l) => {
    if (l.key !== key) return l;
    const next = { ...l, [field]: value };
    if (field === 'productId') next.cost = String(products.find((p) => p.id === value)?.cost ?? '');
    return next;
  }));

  const total = round2(lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.cost) || 0), 0));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit({ supplier, items: lines });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="supplier" className="label">Supplier</label>
      <input id="supplier" list="supplier-list" className="input" value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="Choose or type a new supplier" />
      <datalist id="supplier-list">{suppliers.map((s) => <option key={s} value={s} />)}</datalist>

      <p className="label mt-5">Products received</p>
      <div className="space-y-2">
        {lines.map((l) => (
          <div key={l.key} className="grid grid-cols-[1fr_auto] gap-2 rounded-lg border border-slate-200 p-2 sm:grid-cols-[1fr_5rem_6rem_auto] sm:border-0 sm:p-0">
            <select className="input col-span-2 sm:col-span-1" value={l.productId} onChange={(e) => setLine(l.key, 'productId', e.target.value)} aria-label="Product">
              <option value="">Choose product…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.icon} {p.name} (stock {p.stock})</option>)}
            </select>
            <div className="col-span-2 grid grid-cols-[1fr_1fr_auto] gap-2 sm:contents">
              <input type="number" min="1" step="1" className="input" placeholder="Qty" value={l.qty} onChange={(e) => setLine(l.key, 'qty', e.target.value)} aria-label="Quantity" />
              <input type="number" min="0" step="0.01" className="input" placeholder="Cost $" value={l.cost} onChange={(e) => setLine(l.key, 'cost', e.target.value)} aria-label="Unit cost" />
              <button type="button" className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30" disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} aria-label="Remove line">
                <Icon name="trash" className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="btn-ghost btn-sm mt-2" onClick={() => setLines((ls) => [...ls, emptyLine()])}>
        <Icon name="plus" className="h-4 w-4" /> Add line
      </button>

      <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4">
        <span className="text-sm text-slate-500">Total cost</span>
        <span className="text-lg font-bold">{money(total)}</span>
      </div>
      {error && <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className="btn-outline" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save & add to stock'}</button>
      </div>
    </form>
  );
}

export default function Purchases() {
  const { toast, confirm } = useUi();
  const [purchases, setPurchases] = useState(null);
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(null);

  const load = () => {
    listPurchases().then(setPurchases);
    listProducts().then(setProducts);
    listSuppliers().then(setSuppliers);
  };
  useEffect(load, []);

  const save = async (data) => {
    const p = await createPurchase(data);
    toast(`${p.reference} saved. Stock updated.`);
    setOpen(false);
    load();
  };

  const revert = async (p) => {
    const ok = await confirm({
      title: `Revert ${p.reference}?`,
      message: 'The quantities from this purchase are taken out of stock again.',
      confirmText: 'Revert',
      danger: true,
    });
    if (!ok) return;
    try {
      await revertPurchase(p.id);
      toast('Purchase reverted.');
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <>
      <PageHeader
        title="Purchases"
        subtitle="Goods received from suppliers. Saving a purchase adds the quantities to stock."
        actions={<button type="button" className="btn-primary" onClick={() => setOpen(true)}><Icon name="plus" className="h-4 w-4" />New purchase</button>}
      />

      <div className="card">
        {!purchases ? <Loading /> : purchases.length === 0 ? (
          <EmptyState icon="truck" title="No purchases yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr><th>Reference</th><th>Date</th><th>Supplier</th><th className="text-right">Lines</th><th>Status</th><th className="text-right">Total</th><th /></tr>
              </thead>
              <tbody>
                {purchases.map((p) => (
                  <Fragment key={p.id}>
                    <tr className="cursor-pointer hover:bg-slate-50" onClick={() => setExpanded(expanded === p.id ? null : p.id)}>
                      <td className="font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <Icon name="chevronDown" className={`h-4 w-4 text-slate-400 transition ${expanded === p.id ? 'rotate-180' : ''}`} />
                          {p.reference}
                        </span>
                      </td>
                      <td>{dateTime(p.date)}</td>
                      <td>{p.supplier}</td>
                      <td className="text-right">{p.items.length}</td>
                      <td><StatusBadge status={p.status} /></td>
                      <td className="text-right font-semibold">{money(p.total)}</td>
                      <td className="text-right" onClick={(e) => e.stopPropagation()}>
                        {p.status === 'received' && (
                          <button type="button" className="btn-ghost btn-sm" onClick={() => revert(p)}><Icon name="undo" className="h-4 w-4" />Revert</button>
                        )}
                      </td>
                    </tr>
                    {expanded === p.id && (
                      <tr>
                        <td colSpan={7} className="bg-slate-50">
                          <ul className="space-y-1 py-1 text-sm">
                            {p.items.map((i) => (
                              <li key={i.productId} className="flex justify-between gap-6">
                                <span>{i.name}</span>
                                <span className="text-slate-500">{i.qty} × {money(i.cost)} = <span className="font-semibold text-slate-800">{money(i.qty * i.cost)}</span></span>
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="New purchase" size="lg">
        {open && <PurchaseForm products={products} suppliers={suppliers} onSubmit={save} onCancel={() => setOpen(false)} />}
      </Modal>
    </>
  );
}
