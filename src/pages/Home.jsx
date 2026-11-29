import { Link } from 'react-router-dom';
import Icon from '../components/Icon';

const problems = [
  { icon: 'clock', title: 'Slow checkout', text: 'Looking up prices by hand creates long queues.' },
  { icon: 'alert', title: 'Calculation errors', text: 'Wrong totals, change and discounts cost money.' },
  { icon: 'box', title: 'Unknown stock', text: 'Items run out without anyone noticing.' },
  { icon: 'chart', title: 'No sales insight', text: 'Owners cannot see what sells, or when.' },
];

const modules = [
  { icon: 'cart', title: 'Sales screen', text: 'Search or scan products, build the cart, apply a discount and take cash or card.' },
  { icon: 'box', title: 'Live inventory', text: 'Stock drops with every sale, with clear low-stock and out-of-stock alerts.' },
  { icon: 'chart', title: 'Dashboard & reports', text: 'Daily revenue, profit, best sellers and the full sales history.' },
  { icon: 'shield', title: 'Users & roles', text: 'Admins manage products and staff. Cashiers only see what they need.' },
];

const steps = [
  { n: '1', title: 'Add your products', text: 'Enter names, barcodes, prices and starting stock.' },
  { n: '2', title: 'Sell at the counter', text: 'Cashiers ring up sales in seconds and print a receipt.' },
  { n: '3', title: 'Watch the numbers', text: 'The dashboard shows today’s sales and what to restock.' },
];

function HeroMockup() {
  const items = [['☕', 'Cappuccino', '2 × $2.75'], ['🥐', 'Butter Croissant', '1 × $1.75'], ['🍊', 'Orange Juice', '1 × $2.50']];
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-brand-400/30 to-sky-300/30 blur-2xl" aria-hidden="true" />
      <div className="relative rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-slate-900">Cart 1</p>
          <span className="badge bg-emerald-100 text-emerald-700">Open</span>
        </div>
        <ul className="mt-4 divide-y divide-slate-100">
          {items.map(([icon, name, qty]) => (
            <li key={name} className="flex items-center gap-3 py-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-lg">{icon}</span>
              <span className="flex-1 text-sm font-medium">{name}</span>
              <span className="text-sm text-slate-500">{qty}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 space-y-1 border-t border-dashed border-slate-200 pt-3 text-sm">
          <div className="flex justify-between text-slate-500"><span>Subtotal</span><span>$9.75</span></div>
          <div className="flex justify-between text-slate-500"><span>Discount</span><span>−$0.98</span></div>
          <div className="flex justify-between text-base font-bold text-slate-900"><span>Total</span><span>$8.77</span></div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <span className="btn-outline"><Icon name="cash" className="h-4 w-4" />Cash</span>
          <span className="btn-primary"><Icon name="card" className="h-4 w-4" />Card</span>
        </div>
      </div>
      <div className="absolute -bottom-6 -left-4 hidden rounded-xl border border-slate-200 bg-white p-3 shadow-lg sm:block">
        <p className="text-xs text-slate-500">Today’s revenue</p>
        <p className="text-lg font-bold text-slate-900">$412.50</p>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="overflow-hidden bg-gradient-to-b from-brand-50/70 to-white">
        <div className="container-page grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <span className="badge bg-brand-100 text-brand-700">For small shops & cafés</span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight text-slate-900 sm:text-5xl">
              Sell faster. <span className="text-brand-600">Know your stock.</span> Grow your shop.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              SwiftPOS is a point of sale system that runs in the browser. It replaces paper notebooks
              and old cash registers with fast checkout, live inventory and clear reports.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login" className="btn-primary px-5 py-3 text-base">
                Try the live demo <Icon name="arrowRight" className="h-4 w-4" />
              </Link>
              <Link to="/features" className="btn-outline px-5 py-3 text-base">See features</Link>
            </div>
            <p className="mt-4 text-sm text-slate-500">No installation needed: works on a laptop, tablet or phone.</p>
          </div>
          <HeroMockup />
        </div>
      </section>

      {/* Problem */}
      <section className="container-page py-16">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold text-slate-900">The problem</h2>
          <p className="mt-3 text-slate-600">
            Many small shops still track sales on paper, spreadsheets or old cash registers. The result is
            slow service, lost money and no clear picture of the business.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {problems.map((p) => (
            <div key={p.title} className="card p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
                <Icon name={p.icon} />
              </span>
              <h3 className="mt-4 font-semibold text-slate-900">{p.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Solution */}
      <section className="bg-slate-50 py-16">
        <div className="container-page">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold text-slate-900">The solution: four modules in one app</h2>
            <p className="mt-3 text-slate-600">Everything a small shop needs at the counter and in the back office.</p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {modules.map((m) => (
              <div key={m.title} className="card flex gap-4 p-6">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
                  <Icon name={m.icon} />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{m.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{m.text}</p>
                </div>
              </div>
            ))}
          </div>
          <Link to="/features" className="mt-8 inline-flex items-center gap-2 font-semibold text-brand-600 hover:text-brand-700">
            Explore every feature <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-16">
        <h2 className="text-center text-3xl font-bold text-slate-900">How it works</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.n} className="text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">{s.n}</span>
              <h3 className="mt-4 font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pb-20">
        <div className="rounded-2xl bg-brand-600 px-6 py-12 text-center text-white sm:px-12">
          <h2 className="text-3xl font-bold">See it working in one minute</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100">
            Log in with a demo Admin or Cashier account and ring up a sale yourself.
          </p>
          <Link to="/login" className="btn mt-6 bg-white px-5 py-3 text-base text-brand-700 hover:bg-brand-50">
            Open the demo <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
