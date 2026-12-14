import { useEffect, useState } from 'react';
import { BarChart3, Home, Plus, ReceiptText, Repeat } from 'lucide-react';

type NavSectionId = 'beranda' | 'statistik' | 'riwayat' | 'rutin';

const SECTION_IDS: NavSectionId[] = ['beranda', 'statistik', 'riwayat', 'rutin'];

interface MobileBottomNavProps {
  onOpenAddModal: () => void;
}

export function MobileBottomNav({ onOpenAddModal }: MobileBottomNavProps) {
  const [activeSection, setActiveSection] = useState<NavSectionId>('beranda');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id as NavSectionId);
        }
      },
      {
        rootMargin: '-20% 0px -55% 0px',
        threshold: [0.1, 0.35, 0.6],
      }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const linkClass = (id: NavSectionId) =>
    activeSection === id
      ? 'flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl bg-[var(--accent-soft)] text-[11px] font-bold text-[var(--accent-ink)] transition-colors'
      : 'flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-ink)]';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <nav
        aria-label="Navigasi utama mobile"
        className="glass-surface pointer-events-auto mx-auto max-w-md rounded-2xl px-2 py-1.5"
      >
        <div className="grid grid-cols-5 items-center gap-1">
          <a
            href="#beranda"
            onClick={() => setActiveSection('beranda')}
            aria-current={activeSection === 'beranda' ? 'location' : undefined}
            className={linkClass('beranda')}
          >
            <Home className="h-5 w-5" aria-hidden="true" />
            <span>Beranda</span>
          </a>

          <a
            href="#statistik"
            onClick={() => setActiveSection('statistik')}
            aria-current={activeSection === 'statistik' ? 'location' : undefined}
            className={linkClass('statistik')}
          >
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
            <span>Statistik</span>
          </a>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={onOpenAddModal}
              aria-label="Catat Pengeluaran"
              className="-mt-6 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-lg ring-4 ring-[var(--surface-page)] transition-colors hover:bg-[var(--accent-hover)] active:scale-[0.96]"
            >
              <Plus className="h-6 w-6" aria-hidden="true" />
            </button>
          </div>

          <a
            href="#riwayat"
            onClick={() => setActiveSection('riwayat')}
            aria-current={activeSection === 'riwayat' ? 'location' : undefined}
            className={linkClass('riwayat')}
          >
            <ReceiptText className="h-5 w-5" aria-hidden="true" />
            <span>Riwayat</span>
          </a>

          <a
            href="#rutin"
            onClick={() => setActiveSection('rutin')}
            aria-current={activeSection === 'rutin' ? 'location' : undefined}
            className={linkClass('rutin')}
          >
            <Repeat className="h-5 w-5" aria-hidden="true" />
            <span>Rutin</span>
          </a>
        </div>
      </nav>
    </div>
  );
}
