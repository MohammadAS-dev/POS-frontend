import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import Modal from '../../components/Modal';
import ProductForm from '../../components/ProductForm';
import { StockBadge, Loading, LoadError, EmptyState } from '../../components/ui';
import { getProduct, listCategories, updateProduct, deleteProduct, adjustStock, productHistory } from '../../api/products';
import { useUi } from '../../context/UiContext';
import { money, dateTime, round2 } from '../../utils/format';

// Dynamic page: /app/products/:productId
export default function ProductDetail() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { toast, confirm } = useUi();
  const [product, setProduct] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [categories, setCategories] = useState([]);
  const [history, setHistory] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [adjust, setAdjust] = useState('');

  const load = async () => {
    try {
      const [newProduct, newHistory, newCategories] = await Promise.all([getProduct(productId), productHistory(productId), listCategories()]);
      setProduct(newProduct);
      setHistory(newHistory);
      setCategories(newCategories);
      setLoadError('');
    } catch (err) {
      if (err.status === 404) setNotFound(true);
      else setLoadError(err.message);
    }
  };

  useEffect(() => {
    setProduct(null);
    setNotFound(false);
    load();
  }, [productId]);

  if (notFound) {
    return (
      <div className="card">
        <EmptyState
          icon="box"
          title="Product not found"
          text={`There is no product with the id "${productId}". It may have been deleted.`}
          action={<Link to="/app/products" className="btn-primary">Back to products</Link>}
        />
      </div>
    );
  }
  if (loadError) return <LoadError message={loadError} onRetry={load} />;
  if (!product || !history) return <Loading />;

  const category = categories.find((c) => c.id === product.categoryId)?.name || '—';
  const margin = product.price ? round2(((product.price - product.cost) / product.price) * 100) : 0;

  const save = async (form) => {
    await updateProduct(product.id, form);
    toast('Product updated.');
    setEditOpen(false);
    load();
  };

  const onAdjust = async (e) => {
    e.preventDefault();
    try {
      await adjustStock(product.id, adjust);
      toast(`Stock ${Number(adjust) > 0 ? 'added' : 'removed'}.`);
      setAdjust('');
      load();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const remove = async () => {
    const ok = await confirm({ title: `Delete ${product.name}?`, message: 'The product is removed from the catalogue. Past sales keep their records.', confirmText: 'Delete', danger: true });
    if (!ok) return;
    try {
      await deleteProduct(product.id);
      toast('Product deleted.');
      navigate('/app/products');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  return (
    <>
      <Link to="/app/products" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900">
        <Icon name="arrowLeft" className="h-4 w-4" /> All products
      </Link>

      <div className="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-5xl">{product.icon}</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-slate-500">{category} · Barcode <span className="font-mono">{product.sku}</span></p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{product.name}</h1>
          <div className="mt-2"><StockBadge product={product} /></div>
        </div>
        <div className="flex gap-2">
          <button type="button" className="btn-outline" onClick={() => setEditOpen(true)}><Icon name="edit" className="h-4 w-4" />Edit</button>
          <button type="button" className="btn-outline text-rose-600 hover:bg-rose-50" onClick={remove}><Icon name="trash" className="h-4 w-4" />Delete</button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ['Selling price', money(product.price)],
          ['Cost price', `${money(product.cost)} · ${margin}% margin`],
          ['Units sold', history.unitsSold],
          ['Revenue', money(history.revenue)],
        ].map(([label, value]) => (
          <div key={label} className="card p-5">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-1 text-xl font-bold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5">
          <h2 className="font-semibold text-slate-900">Adjust stock</h2>
          <p className="mt-1 text-sm text-slate-500">
            After a stock count or for damaged items. Use a negative number to remove. For deliveries, use <Link to="/app/purchases" className="font-medium text-brand-600">Purchases</Link>.
          </p>
          <p className="mt-4 text-sm">Current stock: <span className="font-bold">{product.stock}</span> (alert at {product.lowStock})</p>
          <form onSubmit={onAdjust} className="mt-3 flex gap-2">
            <input type="number" step="1" className="input" placeholder="e.g. 10 or -2" value={adjust} onChange={(e) => setAdjust(e.target.value)} aria-label="Stock change" />
            <button type="submit" className="btn-primary" disabled={!adjust}>Apply</button>
          </form>
        </div>

        <div className="card lg:col-span-2">
          <h2 className="p-5 pb-3 font-semibold text-slate-900">Sales history{history.rows.length === 100 && <span className="ml-2 text-sm font-normal text-slate-500">latest 100</span>}</h2>
          {history.rows.length === 0 ? (
            <EmptyState icon="receipt" title="Not sold yet" />
          ) : (
            <div className="max-h-96 overflow-auto">
              <table className="table">
                <thead><tr><th>Invoice</th><th>Date</th><th className="text-right">Qty</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {history.rows.map((r) => (
                    <tr key={`${r.saleId}-${r.qty}`} className="hover:bg-slate-50">
                      <td><Link to={`/app/sales/${r.saleId}`} className="font-medium text-brand-600 hover:underline">{r.invoice}</Link></td>
                      <td className="text-slate-500">{dateTime(r.date)}</td>
                      <td className="text-right">{r.qty}</td>
                      <td className="text-right font-semibold">{money(r.qty * r.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit product">
        {editOpen && <ProductForm product={product} categories={categories} onSubmit={save} onCancel={() => setEditOpen(false)} />}
      </Modal>
    </>
  );
}
