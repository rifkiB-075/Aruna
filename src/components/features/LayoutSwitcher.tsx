'use client';

import { SiteFooter } from '@/components/features/SiteFooter';
import { SiteHeader } from '@/components/features/SiteHeader';
import { id } from '@/lib/i18n';
import type { AdminRole } from '@/types';

interface LayoutSwitcherProps {
  children: React.ReactNode;
  adminRole?: AdminRole | null;
  userEmail?: string | null;
  isLoggedIn?: boolean;
}

/**
 * Shell aplikasi dirender satu kali di root layout. Navigasi utama memakai
 * header horizontal di md+ dan drawer overlay di bawahnya.
 *
 * Tinggi shell dibatasi ke viewport (`h-dvh`) dan <main> adalah area scroll
 * (`flex-1 min-h-0 overflow-y-auto`). Tanpa batas ini, rantai flex
 * `min-h-0` pada halaman chat tumbuh mengikuti konten: area pesan tidak
 * pernah benar-benar overflow, sehingga roda mouse tidak menggulir apa pun
 * (ditambah `overscroll-contain` yang memblokir chaining ke halaman).
 * Footer berada di dalam <main> agar halaman chat tetap terisi penuh
 * sedangkan halaman lain menggulir secara alami di dalam main.
 */
export function LayoutSwitcher({
  children,
  adminRole,
  userEmail = null,
  isLoggedIn = false,
}: LayoutSwitcherProps) {
  return (
    <div className="flex h-dvh flex-col">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[60] focus:bg-surface focus:p-3"
      >
        {id.nav.skipToContent}
      </a>
      <SiteHeader adminRole={adminRole} userEmail={userEmail} isLoggedIn={isLoggedIn} />
      <main id="konten" className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {children}
        <SiteFooter />
      </main>
    </div>
  );
}
