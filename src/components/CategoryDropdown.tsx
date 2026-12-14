import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, LayoutGrid } from 'lucide-react';
import { CATEGORY_META, EXPENSE_CATEGORIES } from '../constants/categories';
import type { ExpenseCategory } from '../types/expense';

export type CategoryFilterValue = ExpenseCategory | 'ALL';

interface CategoryDropdownProps {
  id: string;
  labelId: string;
  value: CategoryFilterValue;
  onChange: (category: CategoryFilterValue) => void;
  totalCount: number;
  categoryCounts: Partial<Record<ExpenseCategory, number>>;
}

const OPTIONS: CategoryFilterValue[] = ['ALL', ...EXPENSE_CATEGORIES];

export function CategoryDropdown({
  id,
  labelId,
  value,
  onChange,
  totalCount,
  categoryCounts,
}: CategoryDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(0, OPTIONS.indexOf(value)),
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const listboxId = useId();

  const selectedMeta = value === 'ALL' ? null : CATEGORY_META[value];
  const SelectedIcon = selectedMeta ? selectedMeta.icon : LayoutGrid;
  const selectedLabel = selectedMeta ? selectedMeta.label : 'Semua kategori';
  const selectedCount =
    value === 'ALL' ? totalCount : (categoryCounts[value] ?? 0);

  useEffect(() => {
    if (!isOpen) return;

    const currentIdx = Math.max(0, OPTIONS.indexOf(value));
    setActiveIndex(currentIdx);

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (containerRef.current && target && !containerRef.current.contains(target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, value]);

  useEffect(() => {
    if (isOpen) {
      optionRefs.current[activeIndex]?.focus();
    }
  }, [isOpen, activeIndex]);

  const handleSelect = (nextValue: CategoryFilterValue) => {
    onChange(nextValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);
    }
  };

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % OPTIONS.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + OPTIONS.length) % OPTIONS.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setActiveIndex(OPTIONS.length - 1);
    } else if (event.key === 'Tab') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-labelledby={labelId}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className="glass-dropdown-trigger flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-2xl px-3 py-1.5 text-left text-white transition-all duration-200"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white"
            aria-hidden="true"
          >
            <SelectedIcon className="h-3.5 w-3.5" />
          </span>
          <span className="truncate text-sm font-semibold text-white">
            {selectedLabel}
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-2">
          <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-white/90 tabular-nums">
            {selectedCount}
          </span>
          <ChevronDown
            className={`h-4 w-4 text-white/80 transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      {isOpen && (
        <div
          id={listboxId}
          role="listbox"
          aria-labelledby={labelId}
          onKeyDown={handleListKeyDown}
          className="glass-dropdown-panel animate-dropdown-in absolute right-0 left-0 z-40 mt-2.5 max-h-[min(430px,68dvh)] w-full overflow-y-auto rounded-[22px] p-2"
        >
          {/* Context Header */}
          <div className="flex items-center justify-between px-3 pb-2 pt-1.5 text-[11px] font-semibold tracking-wide text-[#4B4760] dark:text-[#B8B0BC]">
            <span>Pilih kategori</span>
            <span className="tabular-nums">{totalCount} catatan</span>
          </div>

          <div className="glass-dropdown-divider mx-2 mb-1.5" aria-hidden="true" />

          <div className="space-y-0.5">
            {OPTIONS.map((option, index) => {
              const isAll = option === 'ALL';
              const meta = isAll ? null : CATEGORY_META[option];
              const Icon = meta ? meta.icon : LayoutGrid;
              const label = meta ? meta.label : 'Semua kategori';
              const count = isAll ? totalCount : (categoryCounts[option] ?? 0);
              const isSelected = value === option;
              const isHighlighted = activeIndex === index;

              return (
                <div key={option}>
                  <button
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    onClick={() => handleSelect(option)}
                    className={`glass-dropdown-item flex min-h-[42px] w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-sm transition-all duration-150 ${
                      isHighlighted
                        ? 'glass-dropdown-item-active font-semibold text-[#14121F] dark:text-white'
                        : isSelected
                          ? 'font-semibold text-[#14121F] dark:text-white'
                          : 'font-medium text-[#2A263D] dark:text-[#E6E2E8]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          isSelected || isHighlighted
                            ? 'text-[#5B21B6] dark:text-[#FDA4AF]'
                            : 'text-[#535066] dark:text-[#B8B0BC]'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="truncate">{label}</span>
                    </span>

                    <span className="flex shrink-0 items-center gap-2">
                      <span
                        className={`text-xs tabular-nums ${
                          isHighlighted || isSelected
                            ? 'font-semibold text-[#4B4760] dark:text-[#E6E2E8]'
                            : 'text-[#646078] dark:text-[#9D95A3]'
                        }`}
                      >
                        {count}
                      </span>
                      {isSelected && (
                        <Check
                          className="h-4 w-4 text-[#5B21B6] dark:text-[#FDA4AF]"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  </button>

                  {isAll && (
                    <div
                      className="glass-dropdown-divider mx-2 my-1.5"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
