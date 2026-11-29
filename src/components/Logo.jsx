import { Link } from 'react-router-dom';
import Icon from './Icon';

export default function Logo({ to = '/', dark = false }) {
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
        <Icon name="bolt" className="h-5 w-5" strokeWidth={2.2} />
      </span>
      <span className={`text-lg font-extrabold tracking-tight ${dark ? 'text-white' : 'text-slate-900'}`}>
        Swift<span className="text-brand-500">POS</span>
      </span>
    </Link>
  );
}
