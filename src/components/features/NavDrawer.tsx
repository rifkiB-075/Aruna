'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X, Home, MessageSquare, ClipboardCheck, Shield, FileText, ListChecks, ShieldCheck } from 'lucide-react';
import { AuthButton } from '@/components/features/AuthButton';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  children?: NavItem[];
}

const navItems: NavItem[] = [
  { href: '/', label: 'Beranda', icon: Home },
  { href: '/chat', label: 'Tanya Asisten', icon: MessageSquare },
  { href: '/cek-kebutuhan', label: 'Cek Kebutuhanku', icon: ClipboardCheck },
  { href: '/cek-hoaks', label: 'Cek Hoaks', icon: Shield },
  { href: '/konten', label: 'Pusat Konten', icon: FileText },
  { href: '/kuis', label: 'Kuis', icon: ListChecks },
];

const serviceItems: NavItem[] = [
  { href: '/layanan/ktp-el', label: 'KTP-el', icon: ShieldCheck },
  { href: '/layanan/kk', label: 'Kartu Keluarga', icon: ShieldCheck },
  { href: '/layanan/akta', label: 'Akta Pencatatan Sipil', icon: ShieldCheck },
  { href: '/layanan/pindah-datang', label: 'Pindah / Datang', icon: ShieldCheck },
  { href: '/layanan/ikd', label: 'Identitas Kependudukan Digital', icon: ShieldCheck },
];

interface NavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  isLoggedIn: boolean;
  email: string | null;
}

export function NavDrawer({ isOpen, onClose, triggerRef, isLoggedIn, email }: NavDrawerProps) {
  const pathname = usePathname();
  const [isServicesOpen, setIsServicesOpen] = useState(true);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  // Focus trap and ESC handling
  useEffect(() => {
    if (isOpen) {
      // Simpan elemen yang fokus sebelum drawer terbuka
      previousActiveElement.current = document.activeElement as HTMLElement;
      // Kunci scroll body
      document.body.style.overflow = 'hidden';
      // Pindahkan fokus ke tombol close
      setTimeout(() => closeButtonRef.current?.focus(), 10);
    } else {
      // Buka kunci scroll
      document.body.style.overflow = '';
      // Kembalikan fokus ke trigger
      if (previousActiveElement.current) {
        previousActiveElement.current.focus();
        previousActiveElement.current = null;
      }
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isOpen && e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      {/* Scrim - full viewport overlay */}
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="fixed left-0 top-0 z-50 h-screen w-[280px] bg-surface border-r border-neutral-border shadow-[0_1px_8px_rgba(0,0,0,0.03)] flex flex-col lg:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Menu navigasi"
      >
        {/* Header */}
        <div className="border-b border-neutral-border px-space-md py-space-md flex items-center justify-between">
          <Link href="/" className="flex items-center gap-space-sm no-underline flex-1 min-w-0" onClick={onClose}>
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-on-primary flex-shrink-0">
              <ShieldCheck className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0 overflow-hidden">
              <span className="text-h3 font-semibold text-on-surface truncate">Aruna</span>
              <span className="text-label-sm text-on-surface-variant truncate">Portal Edukasi Disdukcapil</span>
            </div>
          </Link>
          <button
            ref={closeButtonRef}
            onClick={onClose}
            className="w-11 h-11 rounded-lg hover:bg-surface-container-low flex items-center justify-center text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Tutup menu"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* New Chat Button */}
        <div className="px-space-md py-space-md">
          <Link
            href="/chat"
            onClick={onClose}
            className="w-full min-h-[48px] px-space-md py-space-sm bg-primary text-on-primary hover:bg-primary-hover rounded-xl flex items-center justify-center gap-space-sm transition-colors shadow-card no-underline"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            <span className="font-label-md text-label-md">Obrolan baru</span>
          </Link>
        </div>

        {/* Navigation */}
        <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-space-sm py-space-md">
          <ul className="flex flex-col gap-space-xs">
            {navItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    className={`flex items-center gap-space-md px-space-md py-space-sm rounded-xl text-body-md font-medium transition-colors no-underline min-h-[44px] ${
                      isActive
                        ? 'bg-primary-container text-on-primary'
                        : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                    }`}
                  >
                    <item.icon className="w-5 h-5 shrink-0" aria-hidden />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
            {/* Layanan expandable */}
            <details className="group" open={isServicesOpen} onToggle={() => setIsServicesOpen(!isServicesOpen)}>
              <summary className="flex items-center justify-between px-space-md py-space-sm rounded-xl text-on-surface-variant hover:bg-surface-container hover:text-on-surface cursor-pointer list-none transition-colors font-label-md text-label-md">
                <div className="flex items-center gap-space-md">
                  <span className="material-symbols-outlined text-[22px]">account_balance</span>
                  <span>Layanan</span>
                </div>
                <span className={`material-symbols-outlined text-[20px] transition-transform ${isServicesOpen ? 'rotate-180' : ''}`}>expand_more</span>
              </summary>
              <div className="flex flex-col pl-space-xl pr-space-xs py-space-xs gap-space-xs">
                {serviceItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className="px-space-sm py-space-xs rounded-lg text-label-sm font-label-sm text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors no-underline"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </details>
          </ul>
        </nav>

        {/* Auth */}
        <div className="border-t border-neutral-border px-space-md py-space-md">
          <AuthButton isLoggedIn={isLoggedIn} email={email} />
        </div>

        {/* Footer */}
        <div className="border-t border-neutral-border px-space-md py-space-sm">
          <div className="flex flex-col gap-space-xs">
            <p className="text-label-sm text-on-surface-variant">
              v0.1.0 • <Link href="/privasi" className="text-primary hover:text-primary-hover">Privasi</Link>
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}