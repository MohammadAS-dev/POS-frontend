// Small building blocks reused across the app pages.
import { stockLevel } from '../utils/format';
import Icon from './Icon';

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between print:hidden">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const stockStyles = {
  ok: 'bg-emerald-100 text-emerald-700',
  low: 'bg-amber-100 text-amber-700',
  out: 'bg-rose-100 text-rose-700',
};
const stockText = { ok: 'In stock', low: 'Low stock', out: 'Out of stock' };

export function StockBadge({ product, showCount = true }) {
  const level = stockLevel(product);
  return (
    <span className={`badge ${stockStyles[level]}`}>
      {showCount ? `${product.stock} · ${stockText[level]}` : stockText[level]}
    </span>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    completed: 'bg-emerald-100 text-emerald-700',
    received: 'bg-emerald-100 text-emerald-700',
    void: 'bg-rose-100 text-rose-700',
    reverted: 'bg-slate-200 text-slate-600',
  };
  return <span className={`badge capitalize ${styles[status] || 'bg-slate-100 text-slate-600'}`}>{status}</span>;
}

export function StatCard({ label, value, hint, icon, tone = 'brand' }) {
  const tones = {
    brand: 'bg-brand-50 text-brand-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600',
  };
  return (
    <div className="card flex items-start gap-4 p-5">
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
        <Icon name={icon} />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-0.5 truncate text-2xl font-bold text-slate-900">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

export function EmptyState({ icon = 'box', title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Icon name={icon} />
      </span>
      <p className="mt-3 font-semibold text-slate-700">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Loading({ text = 'Loading…' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" />
      {text}
    </div>
  );
}

/** Shown instead of a page whose data could not be loaded. */
export function LoadError({ message, onRetry }) {
  return (
    <div className="card" role="alert">
      <EmptyState icon="alert" title="Could not load this page" text={message} action={<button type="button" className="btn-primary" onClick={onRetry}>Try again</button>} />
    </div>
  );
}
