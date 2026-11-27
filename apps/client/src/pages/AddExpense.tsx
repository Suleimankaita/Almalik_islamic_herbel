import { useState, type FormEvent } from 'react';
import { ArrowLeft, CircleDollarSign, ReceiptText } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCreateExpenseMutation } from '../Features/api/DataSlice';

const categories = [
  'Inventory purchase',
  'Rent',
  'Utilities',
  'Salaries',
  'Transport',
  'Marketing',
  'Maintenance',
  'Other',
];

const paymentMethods = ['Cash', 'Card', 'Bank transfer', 'Mobile money'];

const localDate = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

const apiErrorMessage = (error: unknown): string => {
  if (
    typeof error === 'object' &&
    error !== null &&
    'data' in error &&
    typeof error.data === 'object' &&
    error.data !== null &&
    'message' in error.data &&
    typeof error.data.message === 'string'
  ) {
    return error.data.message;
  }
  return 'The expense could not be saved. Please try again.';
};

export default function AddExpense(): React.JSX.Element {
  const navigate = useNavigate();
  const [createExpense, { isLoading }] = useCreateExpenseMutation();
  const [form, setForm] = useState({
    title: '',
    category: categories[0],
    amount: '',
    date: localDate(),
    paymentMethod: paymentMethods[0],
    reference: '',
    description: '',
  });
  const [error, setError] = useState('');

  const submitExpense = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');

    try {
      await createExpense({
        ...form,
        amount: Number(form.amount),
      }).unwrap();
      navigate('/expenses', { replace: true, state: { expenseSaved: true } });
    } catch (requestError) {
      setError(apiErrorMessage(requestError));
    }
  };

  return (
    <section className="min-h-full bg-slate-50 p-4 text-slate-800 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          to="/expenses"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-emerald-800"
        >
          <ArrowLeft size={17} /> Back to expenses
        </Link>

        <header className="rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-900 to-emerald-800 p-6 text-white shadow-lg sm:p-8">
          <div className="flex items-start gap-4">
            <div className="rounded-xl bg-white/10 p-3">
              <ReceiptText size={23} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-200">Expense ledger</p>
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Record an expense</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-100">
                Keep operating costs and stock purchases recorded separately from the live inventory valuation.
              </p>
            </div>
          </div>
        </header>

        <form onSubmit={submitExpense} className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          {error && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
              {error}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Expense title</span>
              <input
                required
                maxLength={120}
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                placeholder="e.g. Monthly shop rent"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>

            <label>
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Category</span>
              <select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              >
                {categories.map((category) => <option key={category}>{category}</option>)}
              </select>
            </label>

            <label>
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Amount (NGN)</span>
              <span className="relative block">
                <CircleDollarSign size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                />
              </span>
            </label>

            <label>
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Date</span>
              <input
                required
                type="date"
                value={form.date}
                onChange={(event) => setForm({ ...form, date: event.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>

            <label>
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Payment method</span>
              <select
                value={form.paymentMethod}
                onChange={(event) => setForm({ ...form, paymentMethod: event.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              >
                {paymentMethods.map((method) => <option key={method}>{method}</option>)}
              </select>
            </label>

            <label>
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Reference <span className="font-normal text-slate-400">(optional)</span></span>
              <input
                maxLength={100}
                value={form.reference}
                onChange={(event) => setForm({ ...form, reference: event.target.value })}
                placeholder="Receipt or transaction number"
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>

            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Notes <span className="font-normal text-slate-400">(optional)</span></span>
              <textarea
                rows={3}
                maxLength={500}
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Add any useful details for this expense"
                className="w-full resize-y rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
          </div>

          <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
            <Link to="/expenses" className="rounded-lg border border-slate-300 px-5 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isLoading}
              className="rounded-lg bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-900 disabled:cursor-wait disabled:opacity-60"
            >
              {isLoading ? 'Saving expense…' : 'Save expense'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
