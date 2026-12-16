import { useId, useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Flame,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import type { MonthlyTrendPoint } from '../hooks/useExpenses';
import { formatIDRMasked, formatMonthLabelID } from '../utils/format';

interface MonthlyComparisonChartProps {
  id?: string;
  monthlyTrend: MonthlyTrendPoint[];
  isPrivacyMode?: boolean;
  onSelectMonth: (monthKey: string) => void;
}

interface ChartTrendRow extends MonthlyTrendPoint {
  budgetLine: number | null;
  isOverBudget: boolean;
}

interface ComparisonTooltipProps {
  active?: boolean;
  payload?: Array<{
    dataKey?: string;
    value?: number;
    payload?: ChartTrendRow;
  }>;
  isPrivacyMode: boolean;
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

function ComparisonTooltip({
  active,
  payload,
  isPrivacyMode,
}: ComparisonTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const hasBudget = row.budget > 0;
  const diffBudget = hasBudget ? row.budget - row.total : null;

  return (
    <div className="glass-surface min-w-[208px] rounded-2xl px-3.5 py-2.5 text-xs shadow-lg">
      <p className="font-ledger font-bold text-[var(--ink-primary)]">
        {formatMonthLabelID(row.monthKey)}
      </p>

      <div className="mt-2 space-y-1.5">
        <div className="flex items-center justify-between gap-5">
          <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
            <span
              className="h-2 w-2 rounded-full bg-[var(--accent-primary)]"
              aria-hidden="true"
            />
            Pengeluaran
          </span>
          <span className="font-bold text-[var(--ink-primary)] tabular-nums">
            {formatIDRMasked(row.total, isPrivacyMode)}
          </span>
        </div>

        {hasBudget && (
          <div className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)]">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: 'var(--chart-budget-line)' }}
                aria-hidden="true"
              />
              Anggaran
            </span>
            <span className="font-semibold text-[var(--ink-primary)] tabular-nums">
              {formatIDRMasked(row.budget, isPrivacyMode)}
            </span>
          </div>
        )}
      </div>

      {diffBudget !== null && (
        <div className="mt-2 border-t border-[var(--border-ledger)]/70 pt-1.5">
          <span
            className={
              diffBudget >= 0
                ? 'font-semibold text-[#045D41] tabular-nums dark:text-[#6EE7B7]'
                : 'font-semibold text-[#BE123C] tabular-nums dark:text-[#FDA4AF]'
            }
          >
            {diffBudget >= 0
              ? `Hemat ${formatIDRMasked(diffBudget, isPrivacyMode)}`
              : `Lebih ${formatIDRMasked(Math.abs(diffBudget), isPrivacyMode)}`}
          </span>
        </div>
      )}
    </div>
  );
}

export function MonthlyComparisonChart({
  id,
  monthlyTrend,
  isPrivacyMode = false,
  onSelectMonth,
}: MonthlyComparisonChartProps) {
  const [rangeMonths, setRangeMonths] = useState<3 | 6>(6);
  const uid = useId().replace(/:/g, '');

  const visibleTrend = useMemo<ChartTrendRow[]>(() => {
    const sliced =
      rangeMonths === 3 ? monthlyTrend.slice(-3) : monthlyTrend;
    return sliced.map((point) => ({
      ...point,
      budgetLine: point.budget > 0 ? point.budget : null,
      isOverBudget: point.budget > 0 && point.total > point.budget,
    }));
  }, [monthlyTrend, rangeMonths]);

  const hasAnyData = visibleTrend.some(
    (point) => point.total > 0 || point.budget > 0
  );
  const currentPoint = visibleTrend[visibleTrend.length - 1];
  const prevPoint = visibleTrend[visibleTrend.length - 2];

  const hasBudgetSeries = visibleTrend.some((point) => point.budget > 0);
  const hasOverBudgetMonth = visibleTrend.some((point) => point.isOverBudget);

  const periodTotal = visibleTrend.reduce((acc, p) => acc + p.total, 0);
  const activeMonths = visibleTrend.filter((p) => p.total > 0);
  const avgPerActiveMonth =
    activeMonths.length > 0
      ? Math.round(periodTotal / activeMonths.length)
      : 0;

  const highestPoint = useMemo<ChartTrendRow | null>(() => {
    let best: ChartTrendRow | null = null;
    for (const point of visibleTrend) {
      if (point.total > 0 && (!best || point.total > best.total)) {
        best = point;
      }
    }
    return best;
  }, [visibleTrend]);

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

  const activeGradId = `bar-active-${uid}`;
  const mutedGradId = `bar-muted-${uid}`;
  const overGradId = `bar-over-${uid}`;

  return (
    <section
      id={id}
      aria-label="Grafik perbandingan pengeluaran per bulan"
      className="glass-surface scroll-mt-20 rounded-[28px] p-5 sm:p-6"
    >
      {/* Card Header: Title + MoM Delta + Range Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-ledger text-[17px] font-bold text-[var(--ink-primary)] sm:text-[19px]">
            Perbandingan per bulan
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)] sm:text-[13px]">
            Tren pengeluaran {rangeMonths} bulan terakhir
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {momDelta && (
            <span
              className={
                momDelta.diff > 0
                  ? 'inline-flex items-center gap-1 rounded-full bg-[#FFE4E6] px-2.5 py-1 text-xs font-semibold text-[#9F1239] tabular-nums dark:bg-[#3F121D] dark:text-[#FECDD3]'
                  : momDelta.diff < 0
                    ? 'inline-flex items-center gap-1 rounded-full bg-[#E6F5EF] px-2.5 py-1 text-xs font-semibold text-[#045D41] tabular-nums dark:bg-[#0B2E24] dark:text-[#A7F3D0]'
                    : 'inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--ink-secondary)] tabular-nums'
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

          <div
            role="group"
            aria-label="Rentang bulan grafik"
            className="inline-flex rounded-full border border-[var(--border-ledger)] bg-[var(--surface-subtle)]/90 p-0.5"
          >
            {([3, 6] as const).map((months) => {
              const active = rangeMonths === months;
              return (
                <button
                  key={months}
                  type="button"
                  onClick={() => setRangeMonths(months)}
                  aria-pressed={active}
                  className={
                    active
                      ? 'min-h-[30px] rounded-full bg-[var(--accent-primary)] px-3 text-[11px] font-semibold text-white shadow-xs transition-colors'
                      : 'min-h-[30px] rounded-full px-3 text-[11px] font-semibold text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]'
                  }
                >
                  {months} Bln
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {!hasAnyData ? (
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-[var(--border-ledger)] bg-[var(--surface-subtle)]/45 px-4 py-8 text-center">
          <span
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-ink)]"
            aria-hidden="true"
          >
            <BarChart3 className="h-5 w-5" />
          </span>
          <p className="mt-3 text-sm font-semibold text-[var(--ink-primary)]">
            Belum ada data perbandingan bulanan
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--ink-secondary)]">
            Catat pengeluaran pada bulan ini atau bulan sebelumnya untuk melihat tren {rangeMonths} bulan terakhir secara otomatis.
          </p>
        </div>
      ) : (
        <>
          {/* 3-Column Insight Metric Strip */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-ledger)]/75 bg-[var(--surface-subtle)]/65 px-3.5 py-2.5">
              <span className="block text-[11px] font-medium text-[var(--ink-secondary)]">
                Total {rangeMonths} bulan
              </span>
              <span className="mt-0.5 block truncate text-sm font-bold text-[var(--ink-primary)] tabular-nums sm:text-[15px]">
                {formatIDRMasked(periodTotal, isPrivacyMode)}
              </span>
            </div>

            <div className="rounded-2xl border border-[var(--border-ledger)]/75 bg-[var(--surface-subtle)]/65 px-3.5 py-2.5">
              <span className="block text-[11px] font-medium text-[var(--ink-secondary)]">
                Rata-rata aktif
              </span>
              <span className="mt-0.5 block truncate text-sm font-bold text-[var(--ink-primary)] tabular-nums sm:text-[15px]">
                {formatIDRMasked(avgPerActiveMonth, isPrivacyMode)}
              </span>
            </div>

            <div className="col-span-2 rounded-2xl border border-[var(--border-ledger)]/75 bg-[var(--surface-subtle)]/65 px-3.5 py-2.5 sm:col-span-1">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                <Flame
                  className="h-3 w-3 text-[var(--accent-primary)]"
                  aria-hidden="true"
                />
                Paling tinggi
              </span>
              {highestPoint ? (
                <span className="mt-0.5 block truncate text-sm font-bold text-[var(--ink-primary)] tabular-nums sm:text-[15px]">
                  {highestPoint.label} ·{' '}
                  {formatIDRMasked(highestPoint.total, isPrivacyMode)}
                </span>
              ) : (
                <span className="mt-0.5 block text-sm font-bold text-[var(--ink-secondary)]">
                  Belum ada
                </span>
              )}
            </div>
          </div>

          {/* Composed Chart: Gradient Bars + Average Reference Line + Dashed Budget Line */}
          <div className="mt-5 h-56 w-full sm:h-60">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={visibleTrend}
                margin={{ top: 10, right: 8, left: -12, bottom: 2 }}
              >
                <defs>
                  <linearGradient id={activeGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="var(--chart-bar-active-start)"
                      stopOpacity={1}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--chart-bar-active-end)"
                      stopOpacity={0.92}
                    />
                  </linearGradient>
                  <linearGradient id={mutedGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="var(--chart-bar-muted-start)"
                      stopOpacity={1}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--chart-bar-muted-end)"
                      stopOpacity={1}
                    />
                  </linearGradient>
                  <linearGradient id={overGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor="var(--chart-bar-over-start)"
                      stopOpacity={0.96}
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--chart-bar-over-end)"
                      stopOpacity={0.82}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 4"
                  vertical={false}
                  stroke="var(--border-ledger)"
                  strokeOpacity={0.8}
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{
                    fill: 'var(--ink-secondary)',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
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
                  cursor={{
                    fill: 'var(--accent-soft)',
                    fillOpacity: 0.35,
                    radius: 10,
                  }}
                  content={
                    <ComparisonTooltip isPrivacyMode={isPrivacyMode} />
                  }
                />

                {avgPerActiveMonth > 0 && activeMonths.length >= 2 && (
                  <ReferenceLine
                    y={avgPerActiveMonth}
                    stroke="var(--chart-avg-line)"
                    strokeDasharray="4 4"
                    strokeWidth={1.25}
                  />
                )}

                <Bar
                  dataKey="total"
                  name="Pengeluaran"
                  radius={[10, 10, 4, 4]}
                  maxBarSize={rangeMonths === 3 ? 52 : 36}
                  isAnimationActive={false}
                  onClick={(entry) => {
                    const key = (entry as unknown as MonthlyTrendPoint)
                      ?.monthKey;
                    if (key) onSelectMonth(key);
                  }}
                  className="cursor-pointer"
                >
                  {visibleTrend.map((point) => (
                    <Cell
                      key={point.monthKey}
                      fill={
                        point.isOverBudget && !point.isSelected
                          ? `url(#${overGradId})`
                          : point.isSelected
                            ? `url(#${activeGradId})`
                            : `url(#${mutedGradId})`
                      }
                    />
                  ))}
                </Bar>

                {hasBudgetSeries && (
                  <Line
                    type="monotone"
                    dataKey="budgetLine"
                    name="Batas Anggaran"
                    stroke="var(--chart-budget-line)"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    connectNulls={false}
                    isAnimationActive={false}
                    dot={{
                      r: 3.5,
                      fill: 'var(--surface-card)',
                      stroke: 'var(--chart-budget-line)',
                      strokeWidth: 2,
                      strokeDasharray: '0',
                    }}
                    activeDot={{
                      r: 5,
                      fill: 'var(--chart-budget-line)',
                      stroke: 'var(--surface-card)',
                      strokeWidth: 2,
                      strokeDasharray: '0',
                    }}
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          {/* Interactive Month Pill Switcher (touch-friendly even for Rp 0 months) */}
          <div
            role="group"
            aria-label="Pilih bulan dari grafik perbandingan"
            className={`mt-4 grid gap-1.5 ${
              rangeMonths === 3 ? 'grid-cols-3' : 'grid-cols-3 sm:grid-cols-6'
            }`}
          >
            {visibleTrend.map((point) => (
              <button
                key={point.monthKey}
                type="button"
                onClick={() => onSelectMonth(point.monthKey)}
                aria-pressed={point.isSelected}
                aria-label={`Lihat ${formatMonthLabelID(point.monthKey)}`}
                className={
                  point.isSelected
                    ? 'hover-lift inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-2 text-xs font-bold text-white shadow-xs'
                    : 'hover-lift inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-ledger)]/80 bg-[var(--surface-subtle)]/70 px-2 text-xs font-semibold text-[var(--ink-secondary)] hover:border-[var(--accent-primary)]/40 hover:text-[var(--ink-primary)]'
                }
              >
                <span>{point.label}</span>
                {point.isOverBudget ? (
                  <span
                    className={
                      point.isSelected
                        ? 'h-1.5 w-1.5 rounded-full bg-[#FECDD3]'
                        : 'h-1.5 w-1.5 rounded-full bg-[#E11D48] dark:bg-[#FB7185]'
                    }
                    aria-hidden="true"
                  />
                ) : point.total > 0 && !point.isSelected ? (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]/60"
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            ))}
          </div>

          {/* Compact Legend */}
          <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]"
                aria-hidden="true"
              />
              Bulan terpilih
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: 'var(--chart-bar-muted-start)' }}
                aria-hidden="true"
              />
              Bulan lainnya
            </span>
            {hasOverBudgetMonth && (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full bg-[#E11D48] dark:bg-[#FB7185]"
                  aria-hidden="true"
                />
                Melebihi anggaran
              </span>
            )}
            {hasBudgetSeries && (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-0.5 w-3.5 rounded-full"
                  style={{
                    borderTop: '2px dashed var(--chart-budget-line)',
                  }}
                  aria-hidden="true"
                />
                Batas anggaran
              </span>
            )}
            {avgPerActiveMonth > 0 && activeMonths.length >= 2 && (
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-0.5 w-3.5 rounded-full"
                  style={{
                    borderTop: '1.5px dashed var(--chart-avg-line)',
                  }}
                  aria-hidden="true"
                />
                Rata-rata
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}
