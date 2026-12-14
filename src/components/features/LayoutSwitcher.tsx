'use client';

import { usePathname } from 'next/navigation';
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
 * Konten dan footer dibungkus wrapper `min-h-full flex flex-col` di dalam
 * <main>: konten tumbuh mengikuti isinya dan footer selalu setelah konten.
 * Tanpa wrapper ini, root halaman `min-h-screen` menjadi flex-item yang
 * menyusut, kotaknya berhenti sebelum isinya selesai, lalu footer
 * ditempatkan tepat setelah kotak itu sehingga isi yang meluap
 * (overflow visible) menimpa footer — bug tumpang-tindih di /konten.
 * Di /chat footer tidak dirender: tingginya selalu menyita ruang
 * percakapan (di mobile sampai ~170px), padahal isinya tidak terjangkau
 * tanpa menyusutkan percakapan lebih dulu.
 *
 * Khusus /chat wrapper memakai `h-full`, bukan `min-h-full` (T-081):
 * `min-h-full` membuat tinggi wrapper mengikuti isi, sehingga percakapan
 * panjang memanjangkan halaman (dock input di luar viewport) dan roda
 * mouse di area pesan tidak menggulir apa pun karena area pesan sendiri
 * ikut tumbuh dan `overscroll-contain` menahan chaining ke <main>.
 * Dengan `h-full` rantai tinggi terkunci ke viewport dan hanya area
 * pesan yang bergulir di dalamnya.
 */
export function LayoutSwitcher({
  children,
  adminRole,
  userEmail = null,
  isLoggedIn = false,
}: LayoutSwitcherProps) {
  const pathname = usePathname();
  const isChatPage = pathname === '/chat';

  return (
    <div className="flex h-dvh flex-col">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[60] focus:bg-surface focus:p-3"
      >
        {id.nav.skipToContent}
      </a>
      <SiteHeader adminRole={adminRole} userEmail={userEmail} isLoggedIn={isLoggedIn} />
      <main id="konten" className="min-h-0 flex-1 overflow-y-auto">
        <div className={isChatPage ? "flex h-full flex-col" : "flex min-h-full flex-col"}>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
          {!isChatPage && <SiteFooter />}
        </div>
      </main>
    </div>
  );
}
