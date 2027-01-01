import { useState } from 'react';
import Icon from '../components/Icon';
import { sendMessage } from '../api/messages';

const empty = { name: '', email: '', business: '', topic: 'demo', message: '' };

const faqs = [
  { q: 'Do I need special hardware?', a: 'No. SwiftPOS runs in a web browser on a laptop, tablet or phone. A USB barcode scanner works too, because it simply types the code into the barcode field.' },
  { q: 'Can my cashiers change prices?', a: 'No. Only Admin accounts can add or edit products, record purchases or manage staff. Cashiers can sell and view sales.' },
  { q: 'Where is my data stored?', a: 'On our server, in a MySQL database. Passwords are stored as hashes, so nobody can read them, and each role only reaches the data it needs.' },
  { q: 'What happens if I make a mistake on a sale?', a: 'An Admin can void the sale from the Sales page. The items go back into stock automatically.' },
];

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Please enter your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) errors.email = 'Please enter a valid email address.';
  if (form.message.trim().length < 10) errors.message = 'Message must be at least 10 characters.';
  return errors;
}

export default function Contact() {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState('');
  const [openFaq, setOpenFaq] = useState(0);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSending(true);
    setSendError('');
    try {
      await sendMessage(form);
      setSent(true);
      setForm(empty);
    } catch (err) {
      setSendError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <section className="bg-gradient-to-b from-brand-50/70 to-white">
        <div className="container-page py-16 text-center">
          <span className="badge bg-brand-100 text-brand-700">Contact</span>
          <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-extrabold text-slate-900 sm:text-5xl">Let’s talk about your shop</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-slate-600">
            Questions, feedback or a demo request: send a message and we will reply within one working day.
          </p>
        </div>
      </section>

      <section className="container-page grid gap-8 pb-16 lg:grid-cols-3">
        <div className="space-y-4">
          {[
            { icon: 'mail', title: 'Email', text: 'support@swiftpos.example' },
            { icon: 'map', title: 'Location', text: 'Beirut, Lebanon' },
            { icon: 'clock', title: 'Working hours', text: 'Monday to Friday, 9:00 – 17:00' },
          ].map((c) => (
            <div key={c.title} className="card flex items-start gap-4 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Icon name={c.icon} />
              </span>
              <div>
                <p className="font-semibold text-slate-900">{c.title}</p>
                <p className="text-sm text-slate-500">{c.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="card p-6 sm:p-8 lg:col-span-2">
          {sent ? (
            <div className="py-10 text-center">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <Icon name="check" className="h-7 w-7" />
              </span>
              <h2 className="mt-4 text-xl font-bold text-slate-900">Message sent</h2>
              <p className="mt-2 text-sm text-slate-500">Thank you! We will get back to you soon.</p>
              <button type="button" className="btn-outline mt-6" onClick={() => setSent(false)}>Send another message</button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="label">Full name *</label>
                <input id="name" className={`input ${errors.name ? 'input-error' : ''}`} value={form.name} onChange={update('name')} autoComplete="name" />
                {errors.name && <p className="field-error">{errors.name}</p>}
              </div>
              <div>
                <label htmlFor="email" className="label">Email *</label>
                <input id="email" type="email" className={`input ${errors.email ? 'input-error' : ''}`} value={form.email} onChange={update('email')} autoComplete="email" />
                {errors.email && <p className="field-error">{errors.email}</p>}
              </div>
              <div>
                <label htmlFor="business" className="label">Business name</label>
                <input id="business" className="input" value={form.business} onChange={update('business')} placeholder="Optional" />
              </div>
              <div>
                <label htmlFor="topic" className="label">Topic</label>
                <select id="topic" className="input" value={form.topic} onChange={update('topic')}>
                  <option value="demo">Request a demo</option>
                  <option value="question">General question</option>
                  <option value="support">Technical support</option>
                  <option value="feedback">Feedback</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="message" className="label">Message *</label>
                <textarea id="message" rows={5} className={`input ${errors.message ? 'input-error' : ''}`} value={form.message} onChange={update('message')} />
                {errors.message && <p className="field-error">{errors.message}</p>}
              </div>
              <div className="sm:col-span-2">
                {sendError && <p className="mb-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">{sendError}</p>}
                <button type="submit" className="btn-primary w-full sm:w-auto" disabled={sending}>
                  {sending ? 'Sending…' : <>Send message <Icon name="arrowRight" className="h-4 w-4" /></>}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      <section className="bg-slate-50 py-16">
        <div className="container-page max-w-3xl">
          <h2 className="text-center text-2xl font-bold text-slate-900">Frequently asked questions</h2>
          <div className="mt-8 space-y-3">
            {faqs.map((f, i) => (
              <div key={f.q} className="card overflow-hidden">
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-slate-900"
                  onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                  aria-expanded={openFaq === i}
                >
                  {f.q}
                  <Icon name="chevronDown" className={`h-5 w-5 shrink-0 text-slate-400 transition ${openFaq === i ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === i && <p className="px-5 pb-4 text-sm text-slate-600">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
