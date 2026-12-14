import { useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  formatMonthLabelID,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/format';
import { CalendarPicker } from './CalendarPicker';

interface MonthSelectorProps {
  selectedMonthKey: string;
  slideDirection?: 'next' | 'prev' | 'none';
  highlightedDates?: Set<string>;
  onChangeMonth: (monthKey: string) => void;
}

export function MonthSelector({
  selectedMonthKey,
  slideDirection = 'none',
  highlightedDates,
  onChangeMonth,
}: MonthSelectorProps) {
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const currentMonthKey = getCurrentMonthKey();
  const isCurrentMonth = selectedMonthKey === currentMonthKey;

  const [monthName, yearLabel] = formatMonthLabelID(selectedMonthKey).split(' ');
  const slideClass =
    slideDirection === 'next'
      ? 'animate-slide-next'
      : slideDirection === 'prev'
        ? 'animate-slide-prev'
        : '';

  return (
    <section
      aria-label="Pemilih bulan"
      className="flex items-center justify-between gap-2"
    >
      <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => onChangeMonth(shiftMonthKey(selectedMonthKey, -1))}
          aria-label="Bulan sebelumnya"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] active:scale-[0.98] sm:h-11 sm:w-11"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setIsCalendarOpen(true)}
          aria-label={`Buka kalender, periode saat ini ${formatMonthLabelID(selectedMonthKey)}`}
          className="min-w-[138px] overflow-hidden rounded-2xl px-2.5 py-1 text-center transition-colors hover:bg-[var(--surface-subtle)] sm:min-w-[184px] sm:px-3"
        >
          <span key={selectedMonthKey} className={`block ${slideClass}`}>
            <span className="font-ledger block truncate text-xl font-bold leading-tight tracking-tight text-[var(--ink-primary)] sm:text-2xl">
              {monthName}
            </span>
            {yearLabel && (
              <span className="block text-xs font-semibold text-[var(--ink-secondary)] tabular-nums">
                {yearLabel}
              </span>
            )}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onChangeMonth(shiftMonthKey(selectedMonthKey, 1))}
          aria-label="Bulan berikutnya"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] active:scale-[0.98] sm:h-11 sm:w-11"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        {!isCurrentMonth && (
          <button
            type="button"
            onClick={() => onChangeMonth(currentMonthKey)}
            className="min-h-[40px] rounded-full bg-[var(--surface-subtle)] px-3 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] active:scale-[0.98] sm:min-h-[44px] sm:px-4 sm:text-sm"
          >
            Bulan ini
          </button>
        )}

        <button
          type="button"
          onClick={() => setIsCalendarOpen(true)}
          aria-label="Buka kalender periode"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] active:scale-[0.98] sm:h-11 sm:w-11"
        >
          <Calendar className="h-[18px] w-[18px] sm:h-5 sm:w-5" aria-hidden="true" />
        </button>
      </div>

      <CalendarPicker
        open={isCalendarOpen}
        mode="month"
        value={selectedMonthKey}
        highlightedDates={highlightedDates}
        onSelect={onChangeMonth}
        onClose={() => setIsCalendarOpen(false)}
      />
    </section>
  );
}
