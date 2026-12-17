import { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Download,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link, useLocation } from 'react-router-dom';
import { useGetExpensesQuery, type ExpenseRecord } from '../Features/api/DataSlice';
import { GetIncludeExpensesInSalesOverview, SetIncludeExpensesInSalesOverview } from '../Features/AppSlice';
import { saveIncludeExpensesInSalesOverview } from '../utils/expenseOverview';
import { formatCurrency } from '../utils/printSalesReceipt';

const PAGE_SIZE = 15;
const categories = [
  'All',
  'Inventory purchase',
  'Rent',
  'Utilities',
  'Salaries',
  'Transport',
  'Marketing',
  'Maintenance',
  'Other',
];
const chartColors = ['#176B50', '#D6A756', '#5B8C6D', '#7793B2', '#B66B5D', '#8A75AA', '#A4A85C', '#9BA3AF'];

const formatDate = (date: string) => {
  const parsed = new Date(`${date}T00:00:00`);
  return Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
};

const exportCsv = (expenses: ExpenseRecord[]) => {
  const rows = [
    ['Date', 'Title', 'Category', 'Payment method', 'Reference', 'Amount (NGN)', 'Notes'],
    ...expenses.map((expense) => [
      expense.Date,
      expense.Title,
      expense.Category,
      expense.PaymentMethod,
      expense.Reference || '',
      String(expense.Amount),
      expense.Description || '',
    ]),
  ];
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
  const link = document.createElement('a');
  const objectUrl = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  link.href = objectUrl;
  link.download = `almalik-expenses-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};

const StatCard = ({
  label,
  value,
  detail,
  icon: Icon,
  accent,
}: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Wallet;
  accent: string;
}) => (
  <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
        <p className="mt-1 text-xs text-slate-500">{detail}</p>
      </div>
      <span className={`rounded-xl p-3 ${accent}`}><Icon size={20} /></span>
    </div>
  </article>
);

export default function ExpenseHistory(): React.JSX.Element {
  const location = useLocation();
  const dispatch = useDispatch();
  const includeExpensesInSalesOverview = useSelector(GetIncludeExpensesInSalesOverview);
  const expenseSaved = Boolean((location.state as { expenseSaved?: boolean } | null)?.expenseSaved);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [preferenceSaveError, setPreferenceSaveError] = useState(false);
  const { data, isLoading, isFetching, isError, refetch } = useGetExpensesQuery({
    page,
    limit: PAGE_SIZE,
    search: search.trim() || undefined,
    category: category === 'All' ? undefined : category,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
  });

  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const values = new Map((data?.summary.monthlyExpenses ?? []).map((item) => [item.month, item.total]));
    return Array.from({ length: 6 }, (_, index) => {
      const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1));
      const key = month.toISOString().slice(0, 7);
      return {
        month: month.toLocaleDateString('en-NG', { month: 'short', timeZone: 'UTC' }),
        total: values.get(key) ?? 0,
      };
    });
  }, [data?.summary.monthlyExpenses]);

  const expenses = data?.expenses ?? [];
  const summary = data?.summary;
  const inventory = data?.inventory;
  const salesPerformance = data?.salesPerformance;
  const allTimeExpenses = summary?.totalSpent ?? 0;
  const grossProfit = salesPerformance?.grossProfit ?? 0;
  const profitAfterExpenses = grossProfit - allTimeExpenses;
  const expensesExceedProfit = allTimeExpenses > 0 && allTimeExpenses > grossProfit;
  const amountOverProfit = allTimeExpenses - grossProfit;
  const maxCategoryValue = Math.max(1, ...(inventory?.categories ?? []).map((item) => item.costValue));
  const totalPages = Math.max(1, data?.totalPages ?? 1);
  const expenseCategories = (summary?.categories ?? []).filter((item) => item.total > 0);

  const updateDate = (field: 'startDate' | 'endDate', value: string) => {
    if (field === 'startDate') setStartDate(value);
    else setEndDate(value);
    setPage(1);
  };

  const toggleExpenseAdjustment = () => {
    const nextPreference = !includeExpensesInSalesOverview;
    dispatch(SetIncludeExpensesInSalesOverview(nextPreference));

    try {
      saveIncludeExpensesInSalesOverview(nextPreference);
      setPreferenceSaveError(false);
    } catch (error) {
      console.error('Unable to save the sales overview expense preference.', error);
      setPreferenceSaveError(true);
    }
  };

  return (
    <section className="min-h-full bg-slate-50 p-4 text-slate-800 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-emerald-800">
              <Wallet size={20} />
              <p className="text-xs font-bold uppercase tracking-[0.16em]">Finance &amp; stock</p>
            </div>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-slate-900">Expenses &amp; inventory</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
              Track recorded business expenses and see the live value, retail potential, and stock health of your inventory.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
            >
              <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} /> Refresh
            </button>
            <Link to="/expenses/new" className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-900">
              <Plus size={17} /> Add expense
            </Link>
          </div>
        </header>

        {expenseSaved && (
          <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            Expense recorded successfully.
          </div>
        )}

        {isLoading ? (
          <div role="status" className="flex min-h-64 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm text-slate-500">
            <Loader2 size={19} className="animate-spin" /> Loading expense and inventory report…
          </div>
        ) : isError ? (
          <div role="alert" className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-red-200 bg-white p-6 text-center">
            <AlertTriangle size={25} className="text-red-600" />
            <p className="font-semibold text-slate-800">Expense and inventory data could not be loaded.</p>
            <p className="text-sm text-slate-500">Check your connection or access permissions, then try again.</p>
            <button type="button" onClick={() => void refetch()} className="rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900">
              Try again
            </button>
          </div>
        ) : data ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Current stock cost"
                value={formatCurrency(inventory?.costValue ?? 0)}
                detail={`${inventory?.stockUnits ?? 0} units across ${inventory?.productCount ?? 0} products`}
                icon={Boxes}
                accent="bg-emerald-50 text-emerald-800"
              />
              <StatCard
                label="Potential retail value"
                value={formatCurrency(inventory?.retailValue ?? 0)}
                detail="Current stock at listed sale prices"
                icon={ArrowUpRight}
                accent="bg-blue-50 text-blue-700"
              />
              <StatCard
                label="Potential gross margin"
                value={formatCurrency(inventory?.potentialProfit ?? 0)}
                detail="Retail value less current stock cost"
                icon={CircleDollarSign}
                accent="bg-amber-50 text-amber-700"
              />
              <StatCard
                label="Expenses this month"
                value={formatCurrency(summary?.monthSpent ?? 0)}
                detail={`${summary?.monthCount ?? 0} recorded expense${summary?.monthCount === 1 ? '' : 's'} this month`}
                icon={Wallet}
                accent="bg-rose-50 text-rose-700"
              />
            </div>

            <section aria-labelledby="profitability-heading" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 id="profitability-heading" className="font-bold text-slate-900 dark:text-slate-100">Sales revenue &amp; expense impact</h2>
                  <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 dark:text-slate-400">
                    Choose whether recorded expenses are deducted in the Dashboard Sales Overview. Gross sales and product-profit cards remain unchanged.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">Deduct expenses</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{includeExpensesInSalesOverview ? 'Included in Sales Overview' : 'Sales only'}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label="Deduct expenses from Sales Overview"
                    aria-checked={includeExpensesInSalesOverview}
                    onClick={toggleExpenseAdjustment}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                      includeExpensesInSalesOverview ? 'bg-emerald-700' : 'bg-slate-300 dark:bg-slate-600'
                    }`}
                  >
                    <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      includeExpensesInSalesOverview ? 'translate-x-5' : 'translate-x-0.5'
                    }`} />
                  </button>
                </div>
              </div>
              {preferenceSaveError && (
                <p role="status" className="text-xs text-amber-700 dark:text-amber-300">
                  This choice is active for this session, but could not be saved on this device.
                </p>
              )}
              {expensesExceedProfit && (
                <div role="alert" className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
                  <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-700" />
                  <div>
                    <p className="font-bold">Recorded expenses exceed sales gross profit by {formatCurrency(amountOverProfit)}.</p>
                    <p className="mt-1 text-sm leading-5 text-amber-900">
                      The shop may need to use its main working balance to cover this gap. This is an estimate from recorded sales and expenses, not a live cash or bank balance.
                    </p>
                  </div>
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Sales revenue"
                  value={formatCurrency(salesPerformance?.totalRevenue ?? 0)}
                  detail={`${salesPerformance?.saleCount ?? 0} recorded sale items · all time`}
                  icon={ArrowUpRight}
                  accent="bg-blue-50 text-blue-700"
                />
                <StatCard
                  label="Gross profit from sales"
                  value={formatCurrency(grossProfit)}
                  detail={`After product cost of ${formatCurrency(salesPerformance?.costOfGoodsSold ?? 0)}`}
                  icon={CircleDollarSign}
                  accent="bg-emerald-50 text-emerald-800"
                />
                <StatCard
                  label="Recorded expenses"
                  value={formatCurrency(allTimeExpenses)}
                  detail={`${summary?.expenseCount ?? 0} expense records · all time`}
                  icon={Wallet}
                  accent="bg-rose-50 text-rose-700"
                />
                <StatCard
                  label="Profit after expenses"
                  value={formatCurrency(profitAfterExpenses)}
                  detail="Sales gross profit less recorded expenses"
                  icon={profitAfterExpenses < 0 ? ArrowDownRight : ArrowUpRight}
                  accent={profitAfterExpenses < 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}
                />
              </div>
            </section>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm shadow-sm">
              <span className="font-semibold text-slate-700">Stock health</span>
              <span className="inline-flex items-center gap-1.5 text-amber-800">
                <AlertTriangle size={15} /> {inventory?.lowStockCount ?? 0} low stock (≤ {inventory?.lowStockThreshold ?? 5})
              </span>
              <span className="inline-flex items-center gap-1.5 text-red-700">
                <ArrowDownRight size={15} /> {inventory?.outOfStockCount ?? 0} out of stock
              </span>
              <span className="ml-auto text-xs text-slate-400">Inventory values use current quantity × unit cost/sale price.</span>
            </div>

            <div className="grid gap-5 xl:grid-cols-5">
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-slate-900">Expense trend</h2>
                    <p className="mt-1 text-xs text-slate-500">Recorded expenses for the last six months</p>
                  </div>
                  <span className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800">
                    All time {formatCurrency(summary?.totalSpent ?? 0)}
                  </span>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyTrend} margin={{ top: 8, right: 12, left: 4, bottom: 0 }}>
                      <defs>
                        <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#176B50" stopOpacity={0.2} />
                          <stop offset="100%" stopColor="#176B50" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="#E8EDF0" strokeDasharray="4 4" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                      <YAxis axisLine={false} tickLine={false} width={66} tick={{ fontSize: 11, fill: '#64748B' }} tickFormatter={(value: number) => value >= 1000 ? `₦${(value / 1000).toFixed(0)}k` : `₦${value}`} />
                      <Tooltip
                        contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', boxShadow: '0 8px 24px rgba(15,23,42,.08)' }}
                        formatter={(value) => [formatCurrency(Number(value ?? 0)), 'Expenses']}
                      />
                      <Area type="monotone" dataKey="total" stroke="#176B50" strokeWidth={2.5} fill="url(#expenseFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
                <div className="mb-2">
                  <h2 className="font-bold text-slate-900">Stock cost by category</h2>
                  <p className="mt-1 text-xs text-slate-500">Current inventory value at purchase cost</p>
                </div>
                {(inventory?.categories ?? []).length === 0 ? (
                  <div className="flex h-56 items-center justify-center text-sm text-slate-400">No inventory to value yet.</div>
                ) : (
                  <div className="space-y-4 py-3">
                    {inventory?.categories.map((item, index) => (
                      <div key={item.category}>
                        <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                          <span className="flex min-w-0 items-center gap-2 font-semibold text-slate-700">
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                            <span className="truncate">{item.category}</span>
                          </span>
                          <span className="shrink-0 text-slate-600">{formatCurrency(item.costValue)}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, (item.costValue / maxCategoryValue) * 100)}%`,
                              backgroundColor: chartColors[index % chartColors.length],
                            }}
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {item.stockUnits} units · potential margin {formatCurrency(item.potentialProfit)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            </div>

            <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div>
                  <h2 className="font-bold text-slate-900">Expense ledger</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {data.totalCount} record{data.totalCount === 1 ? '' : 's'} · {summary?.expenseCount ?? 0} total recorded
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => exportCsv(expenses)}
                  disabled={!expenses.length}
                  className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
                >
                  <Download size={15} /> Export this page
                </button>
              </div>

              <div className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-2 xl:grid-cols-4">
                <label className="relative sm:col-span-2 xl:col-span-1">
                  <span className="sr-only">Search expenses</span>
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                    placeholder="Search title, note, reference"
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
                <label>
                  <span className="sr-only">Filter by category</span>
                  <select
                    value={category}
                    onChange={(event) => {
                      setCategory(event.target.value);
                      setPage(1);
                    }}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  >
                    {categories.map((item) => <option key={item}>{item}</option>)}
                  </select>
                </label>
                <label className="relative">
                  <span className="sr-only">Start date</span>
                  <CalendarDays size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    value={startDate}
                    max={endDate || undefined}
                    onChange={(event) => updateDate('startDate', event.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
                <label className="relative">
                  <span className="sr-only">End date</span>
                  <CalendarDays size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(event) => updateDate('endDate', event.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
              </div>

              {isFetching && !isLoading && <div role="status" className="border-b border-slate-100 px-5 py-2 text-xs text-slate-400">Updating results…</div>}

              {expenses.length === 0 ? (
                <div className="flex min-h-56 flex-col items-center justify-center gap-2 p-6 text-center">
                  <Wallet size={30} className="text-slate-300" />
                  <p className="font-semibold text-slate-700">No expenses found</p>
                  <p className="text-sm text-slate-500">Adjust your filters or add your first expense.</p>
                  <Link to="/expenses/new" className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-900">
                    <Plus size={15} /> Add expense
                  </Link>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] text-left text-sm">
                      <thead className="bg-white text-xs uppercase tracking-wide text-slate-500">
                        <tr>
                          <th className="px-5 py-3 font-semibold">Date</th>
                          <th className="px-5 py-3 font-semibold">Expense</th>
                          <th className="px-5 py-3 font-semibold">Category</th>
                          <th className="px-5 py-3 font-semibold">Payment</th>
                          <th className="px-5 py-3 font-semibold">Reference</th>
                          <th className="px-5 py-3 text-right font-semibold">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {expenses.map((expense) => (
                          <tr key={expense._id} className="hover:bg-slate-50">
                            <td className="whitespace-nowrap px-5 py-4 text-slate-600">{formatDate(expense.Date)}</td>
                            <td className="max-w-[280px] px-5 py-4">
                              <p className="truncate font-semibold text-slate-800">{expense.Title}</p>
                              {expense.Description && <p className="mt-0.5 truncate text-xs text-slate-400">{expense.Description}</p>}
                            </td>
                            <td className="whitespace-nowrap px-5 py-4">
                              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">{expense.Category}</span>
                            </td>
                            <td className="whitespace-nowrap px-5 py-4 text-slate-600">{expense.PaymentMethod}</td>
                            <td className="whitespace-nowrap px-5 py-4 text-slate-500">{expense.Reference || '—'}</td>
                            <td className="whitespace-nowrap px-5 py-4 text-right font-bold text-slate-900">{formatCurrency(expense.Amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <footer className="flex items-center justify-between border-t border-slate-100 px-4 py-3 sm:px-5">
                    <p className="text-xs text-slate-500">Page {page} of {totalPages}</p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPage((current) => Math.max(1, current - 1))}
                        disabled={page <= 1 || isFetching}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft size={16} /> Previous
                      </button>
                      <button
                        type="button"
                        onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                        disabled={page >= totalPages || isFetching}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Next <ChevronRight size={16} />
                      </button>
                    </div>
                  </footer>
                </>
              )}
            </article>

            {expenseCategories.length > 0 && (
              <div className="grid gap-5 lg:grid-cols-[minmax(220px,0.8fr)_1.2fr]">
                <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="font-bold text-slate-900">Expense mix</h2>
                  <p className="mt-1 text-xs text-slate-500">All-time spend by category</p>
                  <div className="relative mt-2 h-52">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={expenseCategories} dataKey="total" nameKey="category" innerRadius={56} outerRadius={82} paddingAngle={3} stroke="none">
                          {expenseCategories.map((item, index) => (
                            <Cell key={item.category} fill={chartColors[index % chartColors.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => formatCurrency(Number(value ?? 0))} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div className="text-center">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Recorded</p>
                        <p className="mt-1 text-sm font-bold text-slate-800">{formatCurrency(summary?.totalSpent ?? 0)}</p>
                      </div>
                    </div>
                  </div>
                </article>
                <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="font-bold text-slate-900">Recorded expense totals</h2>
                  <p className="mt-1 text-xs text-slate-500">All-time totals. Inventory value is a separate live stock calculation.</p>
                  <div className="mt-4 divide-y divide-slate-100">
                    {expenseCategories.map((item, index) => (
                      <div key={item.category} className="flex items-center justify-between gap-4 py-3 text-sm">
                        <span className="flex min-w-0 items-center gap-2 font-medium text-slate-700">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} />
                          <span className="truncate">{item.category}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block font-semibold text-slate-800">{formatCurrency(item.total)}</span>
                          <span className="text-xs text-slate-400">{item.count} record{item.count === 1 ? '' : 's'}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </article>
              </div>
            )}
          </>
        ) : null}
      </div>
    </section>
  );
}
