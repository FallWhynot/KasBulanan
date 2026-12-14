import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingDown, TrendingUp } from 'lucide-react';
import type { MonthlyTrendPoint } from '../hooks/useExpenses';
import { formatIDRMasked, formatMonthLabelID } from '../utils/format';

interface MonthlyComparisonChartProps {
  id?: string;
  monthlyTrend: MonthlyTrendPoint[];
  isPrivacyMode?: boolean;
  onSelectMonth: (monthKey: string) => void;
}

function formatCompactAxis(value: number): string {
  if (value >= 1_000_000) {
    const jt = value / 1_000_000;
    return `${Number.isInteger(jt) ? jt : jt.toFixed(1)}jt`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}rb`;
  }
  return String(value);
}

export function MonthlyComparisonChart({
  id,
  monthlyTrend,
  isPrivacyMode = false,
  onSelectMonth,
}: MonthlyComparisonChartProps) {
  const hasAnyData = monthlyTrend.some((point) => point.total > 0 || point.budget > 0);
  const currentPoint = monthlyTrend[monthlyTrend.length - 1];
  const prevPoint = monthlyTrend[monthlyTrend.length - 2];

  const hasBudgetSeries = monthlyTrend.some((point) => point.budget > 0);

  const sixMonthTotal = monthlyTrend.reduce((acc, p) => acc + p.total, 0);
  const activeMonthsCount = monthlyTrend.filter((p) => p.total > 0).length;
  const avgPerActiveMonth =
    activeMonthsCount > 0 ? Math.round(sixMonthTotal / activeMonthsCount) : 0;

  let momDelta: {
    diff: number;
    pct: number;
    prevLabel: string;
  } | null = null;

  if (currentPoint && prevPoint && prevPoint.total > 0) {
    const diff = currentPoint.total - prevPoint.total;
    const pct = Math.round((diff / prevPoint.total) * 1000) / 10;
    momDelta = {
      diff,
      pct,
      prevLabel:
        formatMonthLabelID(prevPoint.monthKey).split(' ')[0] ?? prevPoint.label,
    };
  }

  return (
    <section
      id={id}
      aria-label="Grafik perbandingan pengeluaran per bulan"
      className="scroll-mt-20 border-b border-[var(--border-ledger)]/70 pb-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-ledger text-[17px] font-bold text-[var(--ink-primary)] sm:text-[19px]">
            Perbandingan per bulan
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)] sm:text-[13px]">
            Tren pengeluaran 6 bulan terakhir (klik batang untuk pindah bulan)
          </p>
        </div>

        {momDelta && (
          <span
            className={
              momDelta.diff > 0
                ? 'inline-flex items-center gap-1 rounded-full bg-[#FFE4E6] px-3 py-1 text-xs font-semibold text-[#9F1239] tabular-nums dark:bg-[#3F121D] dark:text-[#FECDD3]'
                : momDelta.diff < 0
                  ? 'inline-flex items-center gap-1 rounded-full bg-[#E6F5EF] px-3 py-1 text-xs font-semibold text-[#045D41] tabular-nums dark:bg-[#0B2E24] dark:text-[#A7F3D0]'
                  : 'inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-xs font-semibold text-[var(--ink-secondary)] tabular-nums'
            }
          >
            {momDelta.diff > 0 ? (
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : momDelta.diff < 0 ? (
              <TrendingDown className="h-3.5 w-3.5" aria-hidden="true" />
            ) : null}
            {momDelta.diff > 0 ? '+' : ''}
            {momDelta.pct.toFixed(1)}% vs {momDelta.prevLabel}
          </span>
        )}
      </div>

      {!hasAnyData ? (
        <div className="mt-4 py-8 text-center">
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            Belum ada data perbandingan bulanan
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--ink-secondary)]">
            Catat pengeluaran pada bulan ini atau bulan sebelumnya untuk membandingkan tren 6 bulan terakhir secara otomatis.
          </p>
        </div>
      ) : (
        <>
          {/* 6-month compact summary strip */}
          <div className="mt-4 flex flex-wrap gap-6 text-xs">
            <div>
              <span className="block text-[var(--ink-secondary)]">
                Total 6 bulan
              </span>
              <span className="mt-0.5 block text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                {formatIDRMasked(sixMonthTotal, isPrivacyMode)}
              </span>
            </div>
            <div>
              <span className="block text-[var(--ink-secondary)]">
                Rata-rata bulan aktif
              </span>
              <span className="mt-0.5 block text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                {formatIDRMasked(avgPerActiveMonth, isPrivacyMode)}
              </span>
            </div>
          </div>

          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monthlyTrend}
                barGap={6}
                margin={{ top: 8, right: 6, left: -10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border-ledger)"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--ink-secondary)', fontSize: 12, fontWeight: 600 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    isPrivacyMode ? '•••' : formatCompactAxis(v)
                  }
                  tick={{ fill: 'var(--ink-secondary)', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'var(--surface-subtle)', opacity: 0.6 }}
                  formatter={(value: number, name: string) => [
                    formatIDRMasked(value, isPrivacyMode),
                    name === 'budget' ? 'Batas Anggaran' : 'Pengeluaran',
                  ]}
                  labelFormatter={(_label, payload) => {
                    const item = payload?.[0]?.payload as MonthlyTrendPoint | undefined;
                    return item ? formatMonthLabelID(item.monthKey) : '';
                  }}
                  contentStyle={{
                    backgroundColor: 'var(--surface-card)',
                    borderColor: 'var(--border-ledger)',
                    borderRadius: '14px',
                    color: 'var(--ink-primary)',
                    fontSize: '12px',
                  }}
                  labelStyle={{
                    color: 'var(--ink-secondary)',
                    fontWeight: 700,
                    marginBottom: '4px',
                  }}
                />
                {hasBudgetSeries && (
                  <Bar
                    dataKey="budget"
                    name="budget"
                    fill="var(--border-ledger)"
                    radius={[6, 6, 2, 2]}
                    maxBarSize={22}
                    isAnimationActive={false}
                    onClick={(entry) => {
                      const key = (entry as unknown as MonthlyTrendPoint)?.monthKey;
                      if (key) onSelectMonth(key);
                    }}
                    className="cursor-pointer"
                  />
                )}
                <Bar
                  dataKey="total"
                  name="total"
                  radius={[8, 8, 2, 2]}
                  maxBarSize={hasBudgetSeries ? 24 : 36}
                  isAnimationActive={false}
                  onClick={(entry) => {
                    const key = (entry as unknown as MonthlyTrendPoint)?.monthKey;
                    if (key) onSelectMonth(key);
                  }}
                  className="cursor-pointer"
                >
                  {monthlyTrend.map((point) => (
                    <Cell
                      key={point.monthKey}
                      fill={
                        point.isSelected
                          ? 'var(--accent-primary)'
                          : 'var(--ink-secondary)'
                      }
                      fillOpacity={point.isSelected ? 1 : 0.58}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Legend */}
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs font-medium text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]"
                aria-hidden="true"
              />
              Bulan terpilih
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full bg-[var(--ink-secondary)]/60"
                aria-hidden="true"
              />
              Bulan lainnya
            </span>
            {hasBudgetSeries && (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full bg-[var(--border-ledger)]"
                  aria-hidden="true"
                />
                Batas anggaran
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}
