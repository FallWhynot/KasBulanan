import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CATEGORY_META } from '../constants/categories';
import type { CategoryBreakdown, ExpenseCategory } from '../types/expense';
import { formatIDRMasked } from '../utils/format';

interface CategoryChartProps {
  breakdown: CategoryBreakdown[];
  totalSpent: number;
  selectedCategory?: ExpenseCategory | 'ALL';
  isPrivacyMode?: boolean;
  onSelectCategory?: (category: ExpenseCategory) => void;
}

export function CategoryChart({
  breakdown,
  totalSpent,
  selectedCategory = 'ALL',
  isPrivacyMode = false,
  onSelectCategory,
}: CategoryChartProps) {
  return (
    <section
      aria-label="Porsi pengeluaran per kategori"
      className="border-b border-[var(--border-ledger)]/70 pb-6 lg:border-b-0 lg:border-t lg:pb-0 lg:pt-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-ledger text-[17px] font-bold text-[var(--ink-primary)] sm:text-[19px]">
            Porsi per kategori
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)] sm:text-[13px]">
            {onSelectCategory
              ? 'Klik kategori untuk langsung menyaring daftar riwayat'
              : 'Distribusi pengeluaran tiap kategori pada bulan terpilih'}
          </p>
        </div>
        {breakdown.length > 0 && (
          <span className="text-xs font-semibold text-[var(--ink-secondary)] tabular-nums">
            {breakdown.length} kategori
          </span>
        )}
      </div>

      {breakdown.length === 0 ? (
        <div className="mt-4 py-7 text-center">
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            Belum ada distribusi kategori
          </p>
          <p className="mx-auto mt-1 max-w-xs text-xs text-[var(--ink-secondary)]">
            Grafik porsi kategori akan muncul otomatis setelah transaksi pertama dicatat pada bulan ini.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 items-center gap-5 sm:grid-cols-2 lg:grid-cols-1">
          <div className="relative mx-auto h-52 w-full max-w-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={breakdown}
                  dataKey="total"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={86}
                  paddingAngle={breakdown.length > 1 ? 2 : 0}
                  stroke={breakdown.length > 1 ? 'var(--surface-page)' : 'none'}
                  strokeWidth={breakdown.length > 1 ? 2 : 0}
                  isAnimationActive={false}
                >
                  {breakdown.map((entry) => (
                    <Cell
                      key={entry.category}
                      fill={CATEGORY_META[entry.category].chartColor}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [
                    formatIDRMasked(value, isPrivacyMode),
                    'Total',
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--surface-card)',
                    borderColor: 'var(--border-ledger)',
                    borderRadius: '12px',
                    color: 'var(--ink-primary)',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: 'var(--ink-primary)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
                Total
              </span>
              <span className="mt-0.5 text-base font-bold text-[var(--ink-primary)] tabular-nums">
                {formatIDRMasked(totalSpent, isPrivacyMode)}
              </span>
            </div>
          </div>

          <ul className="space-y-1.5">
            {breakdown.map((item) => {
              const meta = CATEGORY_META[item.category];
              const Icon = meta.icon;
              const isActive = selectedCategory === item.category;

              return (
                <li key={item.category}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory?.(item.category)}
                    aria-pressed={isActive}
                    className={
                      isActive
                        ? 'group flex w-full items-center justify-between gap-2.5 rounded-xl bg-[var(--accent-soft)] px-2.5 py-2 text-left text-sm transition-all duration-200'
                        : 'group flex w-full items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition-all duration-200 hover:translate-x-1 hover:bg-[var(--surface-subtle)]'
                    }
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110 ${meta.iconTileClass}`}
                        aria-hidden="true"
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-[var(--ink-primary)]">
                          {item.category}
                        </span>
                        <span className="text-[11px] text-[var(--ink-secondary)] tabular-nums">
                          {item.percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-[var(--ink-primary)] tabular-nums sm:text-sm">
                      {formatIDRMasked(item.total, isPrivacyMode)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
