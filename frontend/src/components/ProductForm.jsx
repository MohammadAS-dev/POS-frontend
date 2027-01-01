import { useState } from 'react';

const blank = { name: '', sku: '', categoryId: '', price: '', cost: '', stock: '0', lowStock: '5', icon: '📦' };

/** Add / edit product form used in a modal on the Products and Product details pages. */
export default function ProductForm({ product, categories, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => (product
    ? { ...product, price: String(product.price), cost: String(product.cost), lowStock: String(product.lowStock) }
    : { ...blank, categoryId: categories[0]?.id || '' }));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid grid-cols-2 gap-4" noValidate>
      <div className="col-span-2 flex gap-3">
        <div className="w-20">
          <label htmlFor="pf-icon" className="label">Icon</label>
          <input id="pf-icon" className="input text-center text-xl" value={form.icon} onChange={set('icon')} maxLength={4} />
        </div>
        <div className="flex-1">
          <label htmlFor="pf-name" className="label">Product name *</label>
          <input id="pf-name" className="input" value={form.name} onChange={set('name')} autoFocus />
        </div>
      </div>
      <div>
        <label htmlFor="pf-sku" className="label">Barcode / SKU *</label>
        <input id="pf-sku" className="input" value={form.sku} onChange={set('sku')} inputMode="numeric" />
      </div>
      <div>
        <label htmlFor="pf-cat" className="label">Category</label>
        <select id="pf-cat" className="input" value={form.categoryId} onChange={set('categoryId')}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="pf-price" className="label">Selling price ($) *</label>
        <input id="pf-price" type="number" min="0" step="0.01" className="input" value={form.price} onChange={set('price')} />
      </div>
      <div>
        <label htmlFor="pf-cost" className="label">Cost price ($)</label>
        <input id="pf-cost" type="number" min="0" step="0.01" className="input" value={form.cost} onChange={set('cost')} />
      </div>
      {!product && (
        <div>
          <label htmlFor="pf-stock" className="label">Stock quantity</label>
          <input id="pf-stock" type="number" min="0" step="1" className="input" value={form.stock} onChange={set('stock')} />
        </div>
      )}
      <div>
        <label htmlFor="pf-low" className="label">Low-stock alert at</label>
        <input id="pf-low" type="number" min="0" step="1" className="input" value={form.lowStock} onChange={set('lowStock')} />
      </div>
      {product && <p className="col-span-2 text-sm text-slate-500">To change the stock, open the product and use “Adjust stock”, or record a purchase.</p>}
      {error && <p className="col-span-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{error}</p>}
      <div className="col-span-2 flex justify-end gap-2 pt-2">
        <button type="button" className="btn-outline" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : product ? 'Save changes' : 'Add product'}</button>
      </div>
    </form>
  );
}
