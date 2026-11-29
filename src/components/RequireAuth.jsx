import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Icon from './Icon';

/**
 * Protects app pages.
 * - Not logged in: sends the user to /login (and back here after login).
 * - Logged in but the role has no access to `page`: shows an "access denied" message.
 */
export default function RequireAuth({ page, children }) {
  const { user, can } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (page && !can(page)) {
    return (
      <div className="card mx-auto mt-10 max-w-md p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
          <Icon name="lock" />
        </span>
        <h1 className="mt-4 text-lg font-bold">Admins only</h1>
        <p className="mt-2 text-sm text-slate-500">
          Your role (<span className="font-semibold capitalize">{user.role}</span>) cannot open this page.
        </p>
        <Link to="/app/checkout" className="btn-primary mt-6">Go to checkout</Link>
      </div>
    );
  }

  return children;
}
