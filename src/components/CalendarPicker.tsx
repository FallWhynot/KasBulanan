import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { getCurrentMonthKey, getTodayISO } from '../utils/format';

const WEEKDAYS_ID = ['SEN', 'SEL', 'RAB', 'KAM', 'JUM', 'SAB', 'MIN'] as const;

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

const MONTHS_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

interface CalendarPickerProps {
  open: boolean;
  mode: 'date' | 'month';
  value: string; // 'YYYY-MM-DD' when mode='date', 'YYYY-MM' when mode='month'
  highlightedDates?: Set<string>; // 'YYYY-MM-DD' dates with transactions
  onSelect: (nextValue: string) => void;
  onClose: () => void;
}

function parseYearMonth(value: string): { year: number; monthIndex: number } {
  const match = /^(\d{4})-(\d{2})/.exec(value);
  if (match) {
    return {
      year: Number(match[1]),
      monthIndex: Number(match[2]) - 1,
    };
  }
  const now = new Date();
  return { year: now.getFullYear(), monthIndex: now.getMonth() };
}

function toMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

function toISODate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function CalendarPicker({
  open,
  mode,
  value,
  highlightedDates,
  onSelect,
  onClose,
}: CalendarPickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const todayISO = getTodayISO();
  const currentMonthKey = getCurrentMonthKey();

  const initial = parseYearMonth(value);
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.monthIndex);
  const [navDir, setNavDir] = useState<'next' | 'prev' | 'none'>('none');
  const [activeView, setActiveView] = useState<'calendar' | 'months'>(
    mode === 'month' ? 'calendar' : 'calendar'
  );

  useEffect(() => {
    if (open) {
      const parsed = parseYearMonth(value);
      setViewYear(parsed.year);
      setViewMonth(parsed.monthIndex);
      setNavDir('none');
      setActiveView('calendar');
    }
  }, [open, value]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback for browsers without native closedby="any" support.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const daysGrid = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    // Monday = 0 ... Sunday = 6 (matches MO TU WE TH FR SA SU in reference)
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({ day: d, iso: toISODate(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setNavDir(delta > 0 ? 'next' : 'prev');
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleDayClick = (iso: string) => {
    if (mode === 'month') {
      onSelect(iso.slice(0, 7));
    } else {
      onSelect(iso);
    }
    onClose();
  };

  const handleMonthPick = (monthIdx: number) => {
    if (mode === 'month') {
      onSelect(toMonthKey(viewYear, monthIdx));
      onClose();
    } else {
      setViewMonth(monthIdx);
      setActiveView('calendar');
    }
  };

  const handleTodayClick = () => {
    if (mode === 'month') {
      onSelect(currentMonthKey);
    } else {
      onSelect(todayISO);
    }
    onClose();
  };

  const selectedMonthKey = value.slice(0, 7);

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby={titleId}
      onClose={(e) => {
        e.stopPropagation();
        onClose();
      }}
      className="dialog-bottom-sheet mb-0 mt-auto w-full max-w-none rounded-t-3xl rounded-b-none border border-[var(--border-ledger)] bg-[var(--surface-card)] p-0 pb-[env(safe-area-inset-bottom)] text-[var(--ink-primary)] shadow-2xl sm:m-auto sm:w-[min(92vw,360px)] sm:rounded-3xl sm:pb-0"
    >
      <div className="p-5 sm:p-6">
        {/* Top bar: title + pill view switcher + close */}
        <div className="flex items-center justify-between gap-2">
          <h2
            id={titleId}
            className="text-sm font-bold text-[var(--ink-primary)]"
          >
            Kalender
          </h2>

          <div
            role="tablist"
            aria-label="Mode tampilan kalender"
            className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-subtle)] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'calendar'}
              onClick={() => setActiveView('calendar')}
              className={
                activeView === 'calendar'
                  ? 'min-h-[32px] rounded-full border border-[var(--border-ledger)] bg-[var(--surface-card)] px-3 text-xs font-bold text-[var(--ink-primary)] shadow-xs'
                  : 'min-h-[32px] rounded-full px-3 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }
            >
              Tanggal
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'months'}
              onClick={() => setActiveView('months')}
              className={
                activeView === 'months'
                  ? 'min-h-[32px] rounded-full border border-[var(--border-ledger)] bg-[var(--surface-card)] px-3 text-xs font-bold text-[var(--ink-primary)] shadow-xs'
                  : 'min-h-[32px] rounded-full px-3 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }
            >
              Bulan
            </button>
          </div>

          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Tutup kalender"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Centered Month & Year Header with circular prev/next arrows */}
        <div className="mt-5 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() =>
              activeView === 'calendar'
                ? shiftMonth(-1)
                : setViewYear((y) => y - 1)
            }
            aria-label={
              activeView === 'calendar'
                ? 'Bulan sebelumnya'
                : 'Tahun sebelumnya'
            }
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveView((prev) =>
                prev === 'calendar' ? 'months' : 'calendar'
              )
            }
            className="rounded-xl px-3 py-1 text-center transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <span className="block text-xl font-bold leading-tight tracking-tight text-[var(--ink-primary)]">
              {activeView === 'calendar' ? MONTHS_ID[viewMonth] : viewYear}
            </span>
            <span className="mt-0.5 block text-xs font-semibold text-[var(--ink-secondary)] tabular-nums">
              {activeView === 'calendar' ? viewYear : 'Pilih bulan'}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              activeView === 'calendar'
                ? shiftMonth(1)
                : setViewYear((y) => y + 1)
            }
            aria-label={
              activeView === 'calendar'
                ? 'Bulan berikutnya'
                : 'Tahun berikutnya'
            }
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--ink-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] active:scale-95"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {activeView === 'calendar' ? (
          <div
            key={`${viewYear}-${viewMonth}`}
            className={`mt-5 ${
              navDir === 'next'
                ? 'animate-slide-next'
                : navDir === 'prev'
                  ? 'animate-slide-prev'
                  : ''
            }`}
          >
            {/* Weekday headers */}
            <div className="grid grid-cols-7 text-center">
              {WEEKDAYS_ID.map((day) => (
                <span
                  key={day}
                  className="py-1 text-[10px] font-bold tracking-wider text-[var(--ink-secondary)]"
                >
                  {day}
                </span>
              ))}
            </div>

            {/* Day grid */}
            <div className="mt-1.5 grid grid-cols-7 gap-y-1 text-center">
              {daysGrid.map((cell, idx) => {
                if (!cell.day || !cell.iso) {
                  return <span key={`empty-${idx}`} className="h-10 w-10" />;
                }

                const isSelectedDate = mode === 'date' && cell.iso === value;
                const isToday = cell.iso === todayISO;
                const hasActivity = highlightedDates?.has(cell.iso) ?? false;

                let cellClass =
                  'mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold tabular-nums transition-all duration-150 hover:scale-110 active:scale-95 ';

                if (isSelectedDate) {
                  cellClass +=
                    'bg-[var(--accent-primary)] text-white shadow-sm';
                } else if (hasActivity) {
                  cellClass +=
                    'bg-[var(--accent-soft)] text-[var(--accent-ink)] font-bold hover:bg-[var(--accent-primary)] hover:text-white';
                } else if (isToday) {
                  cellClass +=
                    'ring-1.5 ring-[var(--accent-primary)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]';
                } else {
                  cellClass +=
                    'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]';
                }

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    onClick={() => handleDayClick(cell.iso!)}
                    aria-pressed={isSelectedDate}
                    aria-label={`${cell.day} ${MONTHS_ID[viewMonth]} ${viewYear}${
                      hasActivity ? ', ada transaksi' : ''
                    }`}
                    className={cellClass}
                  >
                    {cell.day}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          /* 12-Month Grid */
          <div className="mt-5 grid grid-cols-3 gap-2">
            {MONTHS_SHORT_ID.map((label, idx) => {
              const key = toMonthKey(viewYear, idx);
              const isSelected = key === selectedMonthKey;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleMonthPick(idx)}
                  aria-pressed={isSelected}
                  className={
                    isSelected
                      ? 'min-h-[44px] rounded-2xl bg-[var(--accent-primary)] text-sm font-bold text-white transition-colors'
                      : 'min-h-[44px] rounded-2xl bg-[var(--surface-subtle)]/70 text-sm font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)]'
                  }
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}

        {/* Footer actions */}
        <div className="mt-5 flex items-center justify-between border-t border-[var(--border-ledger)]/60 pt-3.5">
          {mode === 'month' && highlightedDates && highlightedDates.size > 0 ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink-secondary)]">
              <span
                className="h-2.5 w-2.5 rounded-full bg-[var(--accent-soft)] ring-1 ring-[var(--accent-ink)]/30"
                aria-hidden="true"
              />
              Ada pengeluaran
            </span>
          ) : (
            <span className="text-[11px] font-medium text-[var(--ink-secondary)]">
              {mode === 'month' ? 'Pilih bulan atau tanggal' : 'Pilih tanggal'}
            </span>
          )}

          <div className="flex items-center gap-2">
            {mode === 'month' && activeView === 'calendar' && (
              <button
                type="button"
                onClick={() => {
                  onSelect(toMonthKey(viewYear, viewMonth));
                  onClose();
                }}
                className="min-h-[36px] rounded-full bg-[var(--accent-primary)] px-3.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
              >
                Pilih {MONTHS_SHORT_ID[viewMonth]}
              </button>
            )}
            <button
              type="button"
              onClick={handleTodayClick}
              className="min-h-[36px] rounded-full bg-[var(--surface-subtle)] px-3.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)]"
            >
              {mode === 'month' ? 'Bulan ini' : 'Hari ini'}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
