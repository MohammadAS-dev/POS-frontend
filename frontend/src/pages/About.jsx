import { Link } from 'react-router-dom';
import Icon from '../components/Icon';

const goals = [
  { title: 'Fast checkout', text: 'Ring up sales in seconds with product search and barcode entry.' },
  { title: 'Live inventory', text: 'Update stock automatically with every sale and flag low stock.' },
  { title: 'Clear reporting', text: 'Show daily sales, best sellers and revenue on a dashboard.' },
  { title: 'Secure access', text: 'Separate Admin and Cashier roles with protected logins.' },
];

const stack = [
  { icon: 'code', layer: 'Front end', status: 'Phase 1 · done', items: ['React 18 with Vite', 'React Router for pages', 'Tailwind CSS for styling'] },
  { icon: 'server', layer: 'Back end', status: 'Phase 2 · done', items: ['Node.js + Express REST API', 'JWT login, bcrypt passwords', 'Axios calls from React'] },
  { icon: 'database', layer: 'Database', status: 'Phase 2 · done', items: ['MySQL relational database', 'users, products, categories, sales…', 'Foreign keys and transactions'] },
];

export default function About() {
  return (
    <>
      <section className="bg-gradient-to-b from-brand-50/70 to-white">
        <div className="container-page py-16 text-center">
          <span className="badge bg-brand-100 text-brand-700">About the project</span>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold text-slate-900 sm:text-5xl">
            Built to give small businesses the tools big stores have
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            SwiftPOS is a web-based point of sale system made for small retail shops and cafés: fast to learn,
            cheap to run and available on any device with a browser.
          </p>
        </div>
      </section>

      <section className="container-page grid gap-10 py-14 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Why SwiftPOS?</h2>
          <p className="mt-4 text-slate-600">
            Many neighbourhood shops still write sales in a notebook or use a basic cash register. Prices are
            looked up by hand, totals and change are worked out in the head, and nobody knows that the
            best-selling item is about to run out until a customer asks for it.
          </p>
          <p className="mt-4 text-slate-600">
            SwiftPOS turns every sale into data. The cashier gets a quick, simple screen; the owner gets live
            stock levels and reports that show what sells and when, without buying expensive hardware.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {goals.map((g, i) => (
            <div key={g.title} className="card p-5">
              <span className="text-sm font-bold text-brand-600">Goal {i + 1}</span>
              <h3 className="mt-1 font-semibold text-slate-900">{g.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{g.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-50 py-14">
        <div className="container-page">
          <h2 className="text-2xl font-bold text-slate-900">Architecture & technologies</h2>
          <p className="mt-2 max-w-2xl text-slate-600">
            A three-tier design: the React client talks to a Node.js / Express API over HTTP and JSON, and the API
            stores everything in MySQL. Phase 1 delivered the front end, and phase 2 added the
            API and the database.
          </p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {stack.map((s) => (
              <div key={s.layer} className="card p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Icon name={s.icon} />
                  </span>
                  <span className={`badge ${s.status.includes('done') ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {s.status}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{s.layer}</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  {s.items.map((item) => (
                    <li key={item} className="flex gap-2">
                      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <h2 className="text-2xl font-bold text-slate-900">The team</h2>
        <div className="card mt-6 flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
          <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-2xl font-bold text-white">MS</span>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-slate-900">Mohammad Al Saleh</h3>
            <p className="text-sm text-slate-500">Full-stack developer · Individual project</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {['Front end', 'Back end', 'Database', 'Testing & deployment'].map((r) => (
                <span key={r} className="badge bg-slate-100 text-slate-700">{r}</span>
              ))}
            </div>
          </div>
          <Link to="/contact" className="btn-outline">Get in touch</Link>
        </div>
      </section>
    </>
  );
}
