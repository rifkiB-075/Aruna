'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, ShieldCheck } from 'lucide-react';
import { AuthButton } from '@/components/features/AuthButton';
import { LanguageToggle } from '@/components/features/LanguageToggle';
import { NavDrawer } from '@/components/features/NavDrawer';
import { primaryNav, visibleAdminNav } from '@/components/features/navigation';

interface SiteHeaderProps {
  adminRole?: string;
  userEmail?: string | null;
  isLoggedIn?: boolean;
}

export function SiteHeader({ adminRole, userEmail = null, isLoggedIn = false }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const adminItems = visibleAdminNav(adminRole);

  return (
    <>
      <header className="site-header sticky top-0 z-30 border-b border-outline-variant bg-surface">
        <div className="mx-auto flex min-h-touch max-w-7xl items-center gap-space-sm px-gutter-mobile py-space-xs sm:px-gutter">
          <Link href="/" className="flex min-h-touch items-center gap-space-sm rounded-md no-underline">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="text-h3 font-semibold text-on-surface">Aruna</span>
          </Link>

          <nav aria-label="Navigasi cepat" className="ml-auto hidden items-center gap-space-xs md:flex">
            {primaryNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={pathname === item.href ? 'page' : undefined}
                className={`inline-flex min-h-touch items-center rounded-md px-space-sm text-body-md no-underline ${
                  pathname === item.href
                    ? 'bg-primary-fixed text-on-primary-fixed-variant'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                {item.label}
              </Link>
            ))}
            {adminItems.length > 0 && (
              <span className="ml-space-xs flex items-center gap-space-xs border-l border-outline-variant pl-space-sm">
                {adminItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={pathname === item.href ? 'page' : undefined}
                    className={`inline-flex min-h-touch items-center rounded-md px-space-sm text-body-md no-underline ${
                      pathname === item.href
                        ? 'bg-primary-fixed text-on-primary-fixed-variant'
                        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </span>
            )}
          </nav>

          <div className="ml-auto hidden items-center gap-space-xs md:flex">
            <LanguageToggle />
            <AuthButton isLoggedIn={isLoggedIn} email={userEmail} />
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Buka menu navigasi"
            aria-expanded={menuOpen}
            aria-controls="app-navigation-drawer"
            className="ml-auto inline-flex min-h-touch min-w-touch items-center justify-center rounded-md text-on-surface hover:bg-surface-container focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary md:hidden"
          >
            <Menu className="h-6 w-6" aria-hidden="true" />
          </button>
        </div>
      </header>

      <NavDrawer
        isOpen={menuOpen}
        onClose={() => setMenuOpen(false)}
        isLoggedIn={isLoggedIn}
        email={userEmail}
        adminRole={adminRole}
      />
    </>
  );
}
