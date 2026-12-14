'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { AuthButton } from '@/components/features/AuthButton';
import { BrandMark } from '@/components/features/BrandMark';
import { LanguageToggle } from '@/components/features/LanguageToggle';
import { ThemeToggle } from '@/components/features/ThemeToggle';
import { NavDrawer } from '@/components/features/NavDrawer';
import { headerNav } from '@/components/features/navigation';
import { id } from '@/lib/i18n';
import type { AdminRole } from '@/types';

interface SiteHeaderProps {
  adminRole?: AdminRole | null;
  userEmail?: string | null;
  isLoggedIn?: boolean;
}

export function SiteHeader({ adminRole, userEmail = null, isLoggedIn = false }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();

  return (
    <>
      <header className="site-header sticky top-0 z-30 border-b border-outline-variant bg-surface">
        <div className="mx-auto flex min-h-touch max-w-7xl items-center gap-space-sm px-gutter-mobile py-space-xs sm:px-gutter">
          <Link
            href="/"
            className="flex min-h-touch items-center rounded-md no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
          >
            <BrandMark />
          </Link>

          <nav aria-label={id.nav.quickNavigation} className="ml-auto hidden items-center gap-space-xs md:flex">
            {headerNav.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex min-h-touch min-w-touch items-center justify-center whitespace-nowrap rounded-md px-space-xs text-body-md no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary ${
                    isActive
                      ? 'bg-primary-fixed font-semibold text-on-primary-fixed-variant underline decoration-2 underline-offset-4'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto hidden items-center gap-space-xs md:flex">
            <ThemeToggle />
            {/* Di md (768px) pemilih bahasa disembunyikan: baris header
                sudah penuh dengan 5 tautan nav; tanpa ini lebar 768px overflow. */}
            <LanguageToggle className="hidden lg:block" />
            <AuthButton isLoggedIn={isLoggedIn} email={userEmail} adminRole={adminRole} />
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={id.nav.openNavigation}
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
