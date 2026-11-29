import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="container-page py-24 text-center">
      <p className="text-6xl font-extrabold text-brand-600">404</p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-500">The page you are looking for does not exist or was moved.</p>
      <Link to="/" className="btn-primary mt-8">Back to home</Link>
    </section>
  );
}
