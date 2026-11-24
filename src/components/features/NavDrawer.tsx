'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronDown, Landmark, Plus, ShieldCheck, X } from 'lucide-react';
import { AuthButton } from '@/components/features/AuthButton';
import { LanguageToggle } from '@/components/features/LanguageToggle';
import { primaryNav, serviceNav, visibleAdminNav } from '@/components/features/navigation';

interface NavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  isLoggedIn: boolean;
  email: string | null;
  adminRole?: string;
}

export function NavDrawer({ isOpen, onClose, isLoggedIn, email, adminRole }: NavDrawerProps) {
  const pathname = usePathname();
  const [servicesOpen, setServicesOpen] = useState(true);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const adminItems = visibleAdminNav(adminRole);

  useEffect(() => {
    if (!isOpen) return;

    previousActiveElement.current = document.activeElement as HTMLElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => closeButtonRef.current?.focus());

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !drawerRef.current) return;

      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), select, summary, [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousActiveElement.current?.focus();
      previousActiveElement.current = null;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={onClose} aria-hidden="true" />
      <aside
        id="app-navigation-drawer"
        ref={drawerRef}
        className="fixed left-0 top-0 z-50 flex h-dvh w-[min(280px,calc(100vw-2rem))] flex-col border-r border-outline-variant bg-surface shadow-card md:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Menu navigasi"
      >
        <div className="flex items-center justify-between gap-space-sm border-b border-outline-variant px-space-md py-space-md">
          <Link
            href="/"
            onClick={onClose}
            className="flex min-w-0 flex-1 items-center gap-space-sm rounded-md no-underline"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-col overflow-hidden">
              <span className="truncate text-h3 font-semibold text-on-surface">Aruna</span>
              <span className="truncate text-body-md text-on-surface-variant">Portal Edukasi Disdukcapil</span>
            </span>
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-space-md py-space-md">
          <Link
            href="/chat"
            onClick={onClose}
            className="flex min-h-touch w-full items-center justify-center gap-space-sm rounded-xl bg-primary px-space-md py-space-sm text-label-md text-on-primary no-underline hover:bg-primary-hover"
          >
            <Plus className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Obrolan baru</span>
          </Link>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-space-sm py-space-md">
          <ul className="flex flex-col gap-space-xs">
            {primaryNav.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex min-h-touch items-center gap-space-md rounded-xl px-space-md py-space-sm text-body-md no-underline ${
                      isActive
                        ? 'bg-primary-fixed text-on-primary-fixed-variant'
                        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                    }`}
                  >
                    <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
            <li>
              <details className="group" open={servicesOpen} onToggle={() => setServicesOpen(!servicesOpen)}>
                <summary className="flex min-h-touch cursor-pointer list-none items-center justify-between rounded-xl px-space-md py-space-sm text-label-md text-on-surface-variant hover:bg-surface-container hover:text-on-surface">
                  <span className="flex items-center gap-space-md">
                    <Landmark className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>Layanan</span>
                  </span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 transition-transform ${servicesOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </summary>
                <ul className="flex flex-col gap-space-xs px-space-md py-space-xs">
                  {serviceNav.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        className="flex min-h-touch items-center rounded-lg px-space-sm py-space-xs text-body-md text-on-surface-variant no-underline hover:bg-surface-container-low hover:text-on-surface"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
            {adminItems.length > 0 && (
              <>
                <li className="px-space-md pt-space-md text-label-md font-semibold uppercase text-on-surface-variant">
                  Admin
                </li>
                {adminItems.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onClose}
                      aria-current={pathname === item.href ? 'page' : undefined}
                      className={`flex min-h-touch items-center gap-space-md rounded-xl px-space-md py-space-sm text-body-md no-underline ${
                        pathname === item.href
                          ? 'bg-primary-fixed text-on-primary-fixed-variant'
                          : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                      }`}
                    >
                      <item.icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  </li>
                ))}
              </>
            )}
          </ul>
        </nav>

        <div className="flex items-center gap-space-sm border-t border-outline-variant px-space-md py-space-md">
          <LanguageToggle />
          <div className="min-w-0 flex-1">
            <AuthButton isLoggedIn={isLoggedIn} email={email} />
          </div>
        </div>
        <div className="border-t border-outline-variant px-space-md py-space-sm">
          <p className="text-body-md text-on-surface-variant">
            v0.1.0 • <Link href="/privasi" onClick={onClose} className="text-primary">Privasi</Link>
          </p>
        </div>
      </aside>
    </>
  );
}
