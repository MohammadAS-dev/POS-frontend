import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import Modal from '../../components/Modal';
import ProductForm from '../../components/ProductForm';
import { PageHeader, StockBadge, Loading, LoadError, EmptyState } from '../../components/ui';
import { listProducts, listCategories, createProduct, updateProduct, deleteProduct } from '../../api/products';
import { useUi } from '../../context/UiContext';
import { money, stockLevel } from '../../utils/format';

export default function Products() {
  const { toast, confirm } = useUi();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, product = edit
  const stockFilter = params.get('filter') || 'all';

  const load = async () => {
    try {
      const [newCategories, newProducts] = await Promise.all([listCategories(), listProducts()]);
      setCategories(newCategories);
      setProducts(newProducts);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  };
  useEffect(() => { load(); }, []);

  const catName = (id) => categories.find((c) => c.id === id)?.name || '—';

  const visible = useMemo(() => {
    if (!products) return [];
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const level = stockLevel(p);
      return (category === 'all' || String(p.categoryId) === category)
        && (stockFilter === 'all' || (stockFilter === 'low' ? level !== 'ok' : level === stockFilter))
        && (!q || p.name.toLowerCase().includes(q) || p.sku.includes(q));
    });
  }, [products, query, category, stockFilter]);

  const save = async (form) => {
    if (editing?.id) {
      await updateProduct(editing.id, form);
      toast('Product updated.');
    } else {
      await createProduct(form);
      toast('Product added.');
    }
    setEditing(null);
    load();
  };

  const remove = async (product) => {
    const ok = await confirm({
      title: `Delete ${product.name}?`,
      message: 'The product is removed from the catalogue. Past sales keep their records.',
      confirmText: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteProduct(product.id);
      toast('Product deleted.');
    } catch (err) {
      toast(err.message, 'error');
    }
    load();
  };

  if (loadError) return <LoadError message={loadError} onRetry={load} />;
  if (!products) return <Loading />;

  const counts = {
    all: products.length,
    low: products.filter((p) => stockLevel(p) !== 'ok').length,
    out: products.filter((p) => stockLevel(p) === 'out').length,
  };
  const value = products.reduce((s, p) => s + p.cost * p.stock, 0);

  return (
    <>
      <PageHeader
        title="Products"
        subtitle={`${products.length} products · stock value ${money(value)} at cost`}
        actions={<button type="button" className="btn-primary" onClick={() => setEditing({})}><Icon name="plus" className="h-4 w-4" />Add product</button>}
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input className="input pl-9" placeholder="Search by name or barcode…" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <select className="input md:w-44" value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
            <option value="all">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="flex overflow-hidden rounded-lg border border-slate-300 text-sm">
            {[['all', 'All'], ['low', 'Low'], ['out', 'Out']].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setParams(key === 'all' ? {} : { filter: key })}
                className={`flex-1 px-3 py-2 font-medium ${stockFilter === key ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
              >
                {label} <span className="opacity-60">{counts[key]}</span>
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <EmptyState icon="box" title="No products match" text="Change the search or filters, or add a new product." />
        ) : (
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Barcode</th>
                  <th>Category</th>
                  <th className="text-right">Price</th>
                  <th className="text-right">Cost</th>
                  <th>Stock</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((p) => (
                  <tr key={p.id} className="cursor-pointer hover:bg-slate-50" onClick={() => navigate(`/app/products/${p.id}`)}>
                    <td>
                      <Link to={`/app/products/${p.id}`} className="flex items-center gap-3 font-medium text-slate-900 hover:text-brand-600" onClick={(e) => e.stopPropagation()}>
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-lg">{p.icon}</span>
                        {p.name}
                      </Link>
                    </td>
                    <td className="font-mono text-xs text-slate-500">{p.sku}</td>
                    <td className="text-slate-600">{catName(p.categoryId)}</td>
                    <td className="text-right font-semibold">{money(p.price)}</td>
                    <td className="text-right text-slate-500">{money(p.cost)}</td>
                    <td><StockBadge product={p} /></td>
                    <td className="text-right" onClick={(e) => e.stopPropagation()}>
                      <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-brand-600" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`}>
                        <Icon name="edit" className="h-4 w-4" />
                      </button>
                      <button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600" onClick={() => remove(p)} aria-label={`Delete ${p.name}`}>
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? 'Edit product' : 'Add product'}>
        {editing && <ProductForm product={editing.id ? editing : null} categories={categories} onSubmit={save} onCancel={() => setEditing(null)} />}
      </Modal>
    </>
  );
}
