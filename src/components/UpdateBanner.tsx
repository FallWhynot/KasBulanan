import { RefreshCw, Sparkles, X } from 'lucide-react';

interface UpdateBannerProps {
  visible: boolean;
  isUpdating: boolean;
  onUpdate: () => void;
  onDismiss: () => void;
}

export function UpdateBanner({
  visible,
  isUpdating,
  onUpdate,
  onDismiss,
}: UpdateBannerProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-[86px] z-40 mx-auto max-w-md lg:bottom-6 lg:left-auto lg:right-6"
    >
      <div className="glass-surface flex items-center justify-between gap-3 rounded-2xl px-4 py-3 shadow-xl">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-ink)]"
            aria-hidden="true"
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[var(--ink-primary)]">
              Pembaruan tersedia
            </p>
            <p className="truncate text-xs text-[var(--ink-secondary)]">
              Versi terbaru KasBulanan siap dipasang
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onUpdate}
            disabled={isUpdating}
            className="hover-lift inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-3.5 text-xs font-bold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${isUpdating ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {isUpdating ? 'Memuat...' : 'Perbarui'}
          </button>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tunda pembaruan"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
