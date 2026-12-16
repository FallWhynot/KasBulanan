import { useEffect, useRef, useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface InstallPwaButtonProps {
  tone?: 'default' | 'hero';
  onInstalled?: () => void;
}

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaStandalone = window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone =
    'standalone' in window.navigator &&
    Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return mediaStandalone || iosStandalone;
}

function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua);
}

export function InstallPwaButton({
  tone = 'default',
  onInstalled,
}: InstallPwaButtonProps) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(isRunningStandalone);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pointerDownOnBackdropRef = useRef(false);

  useEffect(() => {
    const handleBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setIsGuideOpen(false);
      onInstalled?.();
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [onInstalled]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isGuideOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isGuideOpen]);

  if (isInstalled) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return;
    }
    setIsGuideOpen(true);
  };

  const ios = isIosDevice();

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        aria-label="Pasang aplikasi ke HP"
        title="Pasang aplikasi ke HP"
        className={
          tone === 'hero'
            ? 'hover-lift inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/14 text-white hover:bg-white/24 sm:h-11 sm:w-11'
            : 'hover-lift inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--ink-primary)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-ink)] sm:h-11 sm:w-11'
        }
      >
        <Download className="h-[18px] w-[18px] sm:h-5 sm:w-5" aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        {...({ closedby: 'any' } as Record<string, string>)}
        onClose={(e) => {
          if (e.target !== e.currentTarget) return;
          setIsGuideOpen(false);
        }}
        onPointerDown={(e) => {
          pointerDownOnBackdropRef.current = e.target === e.currentTarget;
        }}
        onPointerUp={(e) => {
          if (pointerDownOnBackdropRef.current && e.target === e.currentTarget) {
            setIsGuideOpen(false);
          }
          pointerDownOnBackdropRef.current = false;
        }}
        aria-labelledby="install-pwa-title"
        className="m-auto w-[min(92vw,420px)] rounded-3xl border border-[var(--border-ledger)] bg-[var(--surface-card)] p-0 text-[var(--ink-primary)] shadow-2xl"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-ink)]"
                aria-hidden="true"
              >
                <Smartphone className="h-5 w-5" />
              </span>
              <div>
                <h2
                  id="install-pwa-title"
                  className="font-ledger text-base font-bold text-[var(--ink-primary)]"
                >
                  Pasang KasBulanan di HP
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Buka layar penuh &amp; tetap jalan 100% offline
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsGuideOpen(false)}
              aria-label="Tutup panduan pasang aplikasi"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <ol className="mt-5 space-y-3 text-sm text-[var(--ink-primary)]">
            {ios ? (
              <>
                <li className="flex items-start gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-ink)]">
                    1
                  </span>
                  <span>
                    Ketuk ikon <strong className="inline-flex items-center gap-1">Bagikan <Share className="h-3.5 w-3.5" aria-hidden="true" /></strong> di bilah bawah Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-ink)]">
                    2
                  </span>
                  <span>
                    Gulir lalu pilih <strong>Tambahkan ke Layar Utama</strong> (Add to Home Screen).
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-ink)]">
                    3
                  </span>
                  <span>
                    Ketuk <strong>Tambah</strong>. Ikon KasBulanan akan muncul di layar utama HP Anda.
                  </span>
                </li>
              </>
            ) : (
              <>
                <li className="flex items-start gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-ink)]">
                    1
                  </span>
                  <span>
                    Buka tautan ini menggunakan browser <strong>Chrome</strong> atau <strong>Edge</strong> di HP.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-ink)]">
                    2
                  </span>
                  <span>
                    Ketuk menu <strong>titik tiga (⋮)</strong> di pojok kanan atas browser.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-xs font-bold text-[var(--accent-ink)]">
                    3
                  </span>
                  <span>
                    Pilih <strong>Instal aplikasi</strong> atau <strong>Tambahkan ke layar utama</strong>.
                  </span>
                </li>
              </>
            )}
          </ol>

          <button
            type="button"
            onClick={() => setIsGuideOpen(false)}
            className="hover-lift mt-6 min-h-[44px] w-full rounded-full bg-[var(--accent-primary)] px-4 text-sm font-bold text-white hover:bg-[var(--accent-hover)]"
          >
            Mengerti
          </button>
        </div>
      </dialog>
    </>
  );
}
