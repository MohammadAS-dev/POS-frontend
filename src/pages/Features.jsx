import { Link } from 'react-router-dom';
import Icon from '../components/Icon';

const features = [
  {
    icon: 'cart',
    title: 'Sales screen (checkout)',
    link: '/app/checkout',
    points: [
      'Product grid with search by name and category filters',
      'Barcode / SKU field: type or scan a code and press Enter',
      'Several open carts at once, with tabs you can rename',
      'Type a quantity or use the − / + buttons; never more than the stock',
      'Percentage or fixed-amount discounts, typed as a number',
      'Cash payment with change calculation, or card payment',
      'Printable receipt for every sale',
    ],
  },
  {
    icon: 'box',
    title: 'Inventory',
    link: '/app/products',
    points: [
      'Add, edit and delete products with categories',
      'Stock decreases automatically on each sale',
      'Green / orange / red stock badges and low-stock filter',
      'Manual stock adjustments after a stock count',
      'Product page with its full sales history',
    ],
  },
  {
    icon: 'truck',
    title: 'Purchases (stock in)',
    link: '/app/purchases',
    points: [
      'Record goods received from a supplier',
      'Several products per purchase with cost prices',
      'Stock increases as soon as the purchase is saved',
      'Revert a purchase entered by mistake',
    ],
  },
  {
    icon: 'chart',
    title: 'Dashboard & reports',
    link: '/app',
    points: [
      'Revenue, number of sales, average sale and profit per day',
      'Revenue chart for the last 7 days',
      'Best-selling products of the last 30 days',
      'Cashiers get their own dashboard with their own sales',
      'Sales history with date filter; void a sale to return stock',
    ],
  },
  {
    icon: 'shield',
    title: 'Users & roles',
    link: '/app/users',
    points: [
      'Login page with Admin and Cashier roles',
      'Staff can sign up; an admin approves each account',
      'Cashiers see only checkout, sales and the dashboard',
      'Admins add staff, change roles, reset passwords, disable accounts',
    ],
  },
  {
    icon: 'phoneDevice',
    title: 'Works on any screen',
    link: '/login',
    points: [
      'Responsive layout for desktop, tablet and phone',
      'Mobile menu and a slide-up cart on small screens',
      'Nothing to install: runs in any modern browser',
    ],
  },
];

const roadmap = [
  { phase: 'Phase 1', title: 'Front end', status: 'Done', text: 'All screens built in React for the shop and the public website.' },
  { phase: 'Phase 2', title: 'Back end & database', status: 'Done', text: 'Node.js / Express REST API, MySQL tables, JWT login with bcrypt.' },
  { phase: 'Phase 3', title: 'Testing & launch', status: 'Next', text: 'End-to-end testing, bug fixes and production deployment.' },
];

export default function Features() {
  return (
    <>
      <section className="bg-gradient-to-b from-brand-50/70 to-white">
        <div className="container-page py-16 text-center">
          <span className="badge bg-brand-100 text-brand-700">Features</span>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold text-slate-900 sm:text-5xl">
            Everything you need to run the counter
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            Each feature below is live in the demo. Click “Try it” to open the screen.
          </p>
        </div>
      </section>

      <section className="container-page grid gap-6 pb-16 md:grid-cols-2 lg:grid-cols-3">
        {features.map((f) => (
          <article key={f.title} className="card flex flex-col p-6 transition hover:-translate-y-0.5 hover:shadow-md">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Icon name={f.icon} />
            </span>
            <h2 className="mt-4 text-lg font-bold text-slate-900">{f.title}</h2>
            <ul className="mt-3 flex-1 space-y-2 text-sm text-slate-600">
              {f.points.map((p) => (
                <li key={p} className="flex gap-2">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  {p}
                </li>
              ))}
            </ul>
            <Link to={f.link} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 hover:text-brand-700">
              Try it <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
          </article>
        ))}
      </section>

      <section className="bg-slate-50 py-16">
        <div className="container-page">
          <h2 className="text-2xl font-bold text-slate-900">Project roadmap</h2>
          <ol className="mt-8 grid gap-5 md:grid-cols-3">
            {roadmap.map((r) => (
              <li key={r.phase} className="card p-6">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-brand-600">{r.phase}</span>
                  <span className={`badge ${r.status === 'Done' ? 'bg-emerald-100 text-emerald-700' : r.status === 'Next' ? 'bg-amber-100 text-amber-700' : 'bg-slate-200 text-slate-600'}`}>
                    {r.status}
                  </span>
                </div>
                <h3 className="mt-2 font-semibold text-slate-900">{r.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{r.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
