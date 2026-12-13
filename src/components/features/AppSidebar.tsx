'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home, MessageSquare, ClipboardCheck, Shield, FileText, ListChecks,
  ShieldCheck, X, PanelLeftClose, User, FolderOpen, CheckSquare, BarChart3,
  Newspaper,
} from 'lucide-react';
import { AuthButton } from '@/components/features/AuthButton';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  /** Role yang boleh melihat item admin ini */
  roles?: string[];
}

const navItems: NavItem[] = [
  { href: '/', label: 'Beranda', icon: Home },
  { href: '/chat', label: 'Tanya Asisten', icon: MessageSquare },
  { href: '/cek-kebutuhan', label: 'Cek Kebutuhanku', icon: ClipboardCheck },
  { href: '/cek-hoaks', label: 'Cek Hoaks', icon: Shield },
  { href: '/konten', label: 'Pusat Konten', icon: FileText },
  { href: '/kuis', label: 'Kuis', icon: ListChecks },
];

const ADMIN_ROLES = ['admin', 'editor', 'reviewer', 'super_admin'];

const adminItems: NavItem[] = [
  { href: '/admin', label: 'Dashboard', icon: BarChart3, roles: ['reviewer', 'super_admin'] },
  { href: '/admin/sources', label: 'Sumber', icon: FolderOpen, roles: ADMIN_ROLES },
  { href: '/admin/konten', label: 'Konten', icon: Newspaper, roles: ['editor', 'reviewer', 'super_admin'] },
  { href: '/admin/kuis', label: 'Kuis', icon: ListChecks, roles: ['editor', 'reviewer', 'super_admin'] },
  { href: '/admin/tinjau', label: 'Tinjau', icon: CheckSquare, roles: ['reviewer', 'super_admin'] },
];

interface AppSidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  role?: string;
  userEmail?: string | null;
  isLoggedIn?: boolean;
}

function NavLink({ item, isOpen, isActive }: { item: NavItem; isOpen: boolean; isActive: boolean }) {
  return (
    <Link
      href={item.href}
      title={!isOpen ? item.label : undefined}
      className={`
        flex items-center gap-space-sm px-space-md py-space-sm rounded-xl
        text-body-md font-medium transition-colors no-underline
        min-h-[44px]
        ${isOpen ? 'justify-start' : 'justify-center'}
        ${isActive
          ? 'bg-primary-fixed text-on-primary-fixed-variant'
          : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
        }
      `}
      aria-label={!isOpen ? item.label : undefined}
    >
      <item.icon className="w-5 h-5 shrink-0" aria-hidden={isOpen} />
      {isOpen && <span className="truncate">{item.label}</span>}
    </Link>
  );
}

export function AppSidebar({
  isOpen,
  onToggle,
  role,
  userEmail = null,
  isLoggedIn = false,
}: AppSidebarProps) {
  const pathname = usePathname();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const openButtonRef = useRef<HTMLButtonElement>(null);
  const prevOpenRef = useRef(isOpen);

  // Fokus: setelah dibuka fokus ke tombol tutup; setelah ditutup fokus ke tombol buka
  useEffect(() => {
    if (isOpen && !prevOpenRef.current) {
      setTimeout(() => closeButtonRef.current?.focus(), 10);
    } else if (!isOpen && prevOpenRef.current) {
      setTimeout(() => openButtonRef.current?.focus(), 10);
    }
    prevOpenRef.current = isOpen;
  }, [isOpen]);

  const visibleAdminItems = role ? adminItems.filter((item) => item.roles?.includes(role)) : [];

  return (
    <aside
      id="app-sidebar"
      className={`fixed left-0 top-0 z-50 h-screen border-r border-outline-variant bg-surface-container-low flex flex-col transition-all duration-200 ${
        isOpen ? 'w-[280px]' : 'w-[72px]'
      }`}
    >
      {/* Logo / Brand + tombol tutup */}
      <div className="border-b border-outline-variant px-space-md py-space-md flex items-center justify-between min-h-[72px]">
        <Link href="/" className="flex items-center gap-space-sm no-underline flex-1 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center text-on-primary flex-shrink-0">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          {isOpen && (
            <div className="flex flex-col min-w-0 overflow-hidden">
              <span className="text-h3 font-semibold text-on-surface truncate">Aruna</span>
              <span className="text-label-sm text-on-surface-variant truncate">Portal Edukasi Disdukcapil</span>
            </div>
          )}
        </Link>
        {isOpen && (
          <button
            ref={closeButtonRef}
            onClick={onToggle}
            className="ml-auto w-11 h-11 rounded-lg hover:bg-surface-container flex items-center justify-center text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Tutup sidebar"
            aria-controls="app-sidebar"
            aria-expanded={isOpen}
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Tombol buka di rail */}
      {!isOpen && (
        <div className="px-space-sm py-space-sm flex justify-center border-b border-outline-variant">
          <button
            ref={openButtonRef}
            onClick={onToggle}
            className="w-11 h-11 rounded-lg hover:bg-surface-container flex items-center justify-center text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary"
            aria-label="Buka sidebar"
            aria-controls="app-sidebar"
            aria-expanded={isOpen}
          >
            <PanelLeftClose className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Navigasi */}
      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-space-sm py-space-md">
        <ul className="flex flex-col gap-space-xs">
          {navItems.map((item) => (
            <li key={item.href}>
              <NavLink item={item} isOpen={isOpen} isActive={pathname === item.href} />
            </li>
          ))}
        </ul>

        {/* Grup Admin: hanya untuk pengguna yang punya role admin */}
        {visibleAdminItems.length > 0 && (
          <>
            <div className="mt-4 mb-2 px-space-md">
              <span className="text-label-sm text-on-surface-variant font-semibold uppercase tracking-wide">
                {isOpen ? 'Admin' : ''}
              </span>
            </div>
            <ul className="flex flex-col gap-space-xs">
              {visibleAdminItems.map((item) => (
                <li key={item.href}>
                  <NavLink item={item} isOpen={isOpen} isActive={pathname === item.href} />
                </li>
              ))}
            </ul>
          </>
        )}
      </nav>

      {/* Akun */}
      <div className="border-t border-outline-variant px-space-md py-space-md">
        <AuthButton isLoggedIn={isLoggedIn} email={userEmail} />
      </div>

      {/* Footer */}
      <div className="border-t border-outline-variant px-space-md py-space-sm">
        {isOpen ? (
          <div className="flex flex-col gap-space-xs">
            <p className="text-label-sm text-on-surface-variant">
              v0.1.0 • <Link href="/privasi" className="text-primary hover:text-primary-hover">Privasi</Link>
            </p>
          </div>
        ) : (
          <div className="flex justify-center">
            <div className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center" title="Profil">
              <User className="w-4 h-4 text-on-surface-variant" aria-hidden="true" />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}