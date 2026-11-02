'use client';

import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { AppSidebar } from '@/components/features/AppSidebar';
import { NavDrawer } from '@/components/features/NavDrawer';
import Link from 'next/link';
import { BrandMark } from '@/components/features/BrandMark';
import { AuthButton } from '@/components/features/AuthButton';
import { Menu, X, ShieldCheck } from 'lucide-react';

/**
 * LayoutSwitcher: conditional layout beranda chat-first vs standard.
 * Beranda (/) + /chat pakai sidebar + full-width, lainnya pakai header + centered + NavDrawer mobile.
 * Sidebar bisa di-collapse dengan tombol burger.
 */
export function LayoutSwitcher({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isChatFirst = pathname === '/' || pathname === '/chat';
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => setSidebarOpen(!sidebarOpen);
  const sidebarWidth = sidebarOpen ? 280 : 72;

  if (isChatFirst) {
    // Chat-first layout: sidebar kiri collapsible + full-width content
    return (
      <>
        <a
          href="#konten"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-surface focus:p-3 focus:z-50"
        >
          Lewati ke konten utama
        </a>
        <AppSidebar isOpen={sidebarOpen} />
        <button
          onClick={toggleSidebar}
          className={`fixed left-0 top-0 z-50 h-12 w-12 flex items-center justify-center bg-surface border-r border-outline-variant transition-all duration-200 ${
            sidebarOpen ? 'left-[280px]' : 'left-[72px]'
          }`}
          aria-label={sidebarOpen ? 'Tutup sidebar' : 'Buka sidebar'}
          aria-expanded={sidebarOpen}
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
        <main id="konten" className={`transition-all duration-200 ${sidebarOpen ? 'ml-[280px]' : 'ml-[72px]'} min-h-screen`}>
          {children}
        </main>
      </>
    );
  }

  // Standard layout: header + centered content + NavDrawer for mobile
  return (
    <>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-surface focus:p-3 focus:z-50"
      >
        Lewati ke konten utama
      </a>
      <header className="border-b border-neutral-border bg-surface sticky top-0 z-30">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-gutter py-space-md">
          <div className="flex items-center gap-space-sm">
            <button
              onClick={toggleSidebar}
              className="lg:hidden p-2 rounded-lg hover:bg-surface-container transition-colors"
              aria-label={sidebarOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={sidebarOpen}
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <BrandMark />
          </div>
          <div className="flex items-center gap-space-md">
            <nav aria-label="Utama" className="hidden lg:flex gap-space-md text-body-md">
              <Link href="/chat" className="inline-flex min-h-[44px] items-center text-on-surface-variant hover:text-on-surface transition-colors">
                Tanya asisten
              </Link>
              <Link href="/#h-layanan" className="inline-flex min-h-[44px] items-center text-on-surface-variant hover:text-on-surface transition-colors">
                Layanan
              </Link>
            </nav>
            <AuthButton />
          </div>
        </div>
      </header>
      <main id="konten" className="mx-auto max-w-5xl px-gutter py-space-xl">
        {children}
      </main>
      <footer className="border-t border-neutral-border bg-surface">
        <div className="mx-auto max-w-5xl px-gutter py-space-xl text-body-md text-on-surface-variant space-y-space-sm">
          <p>
            Portal ini untuk sosialisasi dan edukasi. Pengajuan, pembuatan, dan perpanjangan dokumen dilakukan melalui
            kanal resmi Disdukcapil.
          </p>
          <p>Portal ini bukan situs resmi pemerintah dan tidak memakai logo resmi.</p>
          <div className="flex items-center justify-center gap-space-md pt-space-sm text-label-sm">
            <Link href="/privasi" className="text-primary hover:text-primary-hover">
              Kebijakan Privasi
            </Link>
            <span className="text-on-surface-variant">·</span>
            <a href="tel:0243515015" className="text-primary hover:text-primary-hover">
              (024) 3515015
            </a>
          </div>
        </div>
      </footer>

      <NavDrawer isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
    </>
  );
}
