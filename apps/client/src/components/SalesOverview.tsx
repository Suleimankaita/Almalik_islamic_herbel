import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { ChevronDown } from 'lucide-react';
import type { SalesPoint } from '../types';
import Loader from "../components/Loader"

function formatNaira(value: number) {
  return `₦${(value / 1000).toFixed(0)}K`;
}

function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 shadow-lg">
      <p className="text-[11px] text-gray-400">{label}</p>
      <p className="text-[13px] font-bold text-brand-green">₦{payload[0].value.toLocaleString()}</p>
    </div>
  );
}

interface Props {
  sales?: SalesPoint[];
  isLoading?: boolean;
  isEmpty?: boolean;
  includeExpenses?: boolean;
  canAdjustExpenses?: boolean;
  onToggleExpenses?: () => void;
  preferenceSaveError?: boolean;
  expenseError?: boolean;
}

export default function SalesOverview({
  sales = [],
  isLoading = false,
  isEmpty = false,
  includeExpenses = false,
  canAdjustExpenses = false,
  onToggleExpenses,
  preferenceSaveError = false,
  expenseError = false,
}: Props) {
  const chartData = Array.isArray(sales) && sales.length ? sales : [];
  const total = chartData.reduce((sum: number, p: SalesPoint) => sum + (p?.sales ?? 0), 0);

  if (expenseError) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm dark:border-amber-800 dark:bg-slate-900">
        <h3 className="text-[15px] font-bold text-gray-900 dark:text-slate-100">Sales Overview</h3>
        <p role="alert" className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Could not load expenses, so the net Sales Overview is unavailable. Try refreshing the dashboard.
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <Loader/>
      </div>
    );
  }

  return (
    <div className="max-h-96 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-[15px] font-bold text-gray-900 dark:text-slate-100">Sales Overview</h3>
        {canAdjustExpenses ? (
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-medium text-gray-600 dark:text-slate-300">Deduct expenses</span>
            <button
              type="button"
              role="switch"
              aria-label="Deduct expenses from Sales Overview"
              aria-checked={includeExpenses}
              onClick={onToggleExpenses}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                includeExpenses ? 'bg-emerald-700' : 'bg-slate-300 dark:bg-slate-600'
              }`}
            >
              <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                includeExpenses ? 'translate-x-5' : 'translate-x-0.5'
              }`} />
            </button>
          </div>
        ) : (
          <button className="flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-[12px] font-medium text-gray-600 dark:border-slate-700 dark:text-slate-300">
            This Month
            <ChevronDown size={13} />
          </button>
        )}
      </div>

      <div className="mb-1 flex items-baseline gap-2">
        <p className="text-[26px] font-extrabold tracking-tight text-gray-900 dark:text-slate-100">
          ₦{total.toLocaleString()}
        </p>
      </div>
      <p className="mb-4 flex items-center gap-1 text-[12px] font-semibold text-emerald-600">
        {includeExpenses ? 'Net after expenses' : 'Total Sales'}
        <span>{isEmpty ? 'No sales for selected range' : 'Live results for selected range'}</span>
      </p>
      {preferenceSaveError && (
        <p role="status" className="mb-3 text-xs text-amber-700 dark:text-amber-300">
          This choice is active for this session, but could not be saved on this device.
        </p>
      )}

      {chartData.length ? (
        <div className="h-55 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22C55E" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#22C55E" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#F1F5F9" />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: '#9CA3AF' }}
              axisLine={false}
              tickLine={false}
              interval={2}
            />
            <YAxis
              tickFormatter={formatNaira}
              tick={{ fontSize: 11, fill: '#9CA3AF' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="sales"
              stroke="#22C55E"
              strokeWidth={2.5}
              fill="url(#salesGradient)"
              dot={false}
              activeDot={{ r: 4, fill: '#22C55E' }}
            />
          </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="flex h-55 items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50 text-[13px] text-gray-500">
            No sales data available for this range.
          </div>
        )}
    </div>
  );
}
