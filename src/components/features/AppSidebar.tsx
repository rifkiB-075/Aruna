'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, MessageSquare, ClipboardCheck, Shield, FileText, ListChecks, ShieldCheck, ChevronLeft, ChevronRight } from 'lucide-react';
import { AuthButton } from '@/components/features/AuthButton';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const navItems: NavItem[] = [
  { href: '/', label: 'Beranda', icon: Home },
  { href: '/chat', label: 'Tanya Asisten', icon: MessageSquare },
  { href: '/cek-kebutuhan', label: 'Cek Kebutuhanku', icon: ClipboardCheck },
  { href: '/cek-hoaks', label: 'Cek Hoaks', icon: Shield },
  { href: '/konten', label: 'Pusat Konten', icon: FileText },
  { href: '/kuis', label: 'Kuis', icon: ListChecks },
];

interface AppSidebarProps {
  isOpen: boolean;
}

export function AppSidebar({ isOpen }: AppSidebarProps) {
  const pathname = usePathname();
  const sidebarWidth = isOpen ? 280 : 72;

  return (
    <aside className={`fixed left-0 top-0 z-50 h-screen border-r border-outline-variant bg-surface-container-low flex flex-col transition-all duration-200 ${
      isOpen ? 'w-[280px]' : 'w-[72px]'
    }`}>
      {/* Logo / Brand */}
      <div className="border-b border-outline-variant px-space-md py-space-md flex items-center justify-between">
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
                  className={`
                    flex items-center gap-space-sm px-space-md py-space-sm rounded-xl
                    text-body-md font-medium transition-colors no-underline
                    min-h-[44px]
                    ${isActive
                      ? 'bg-primary-fixed text-on-primary-fixed-variant'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                    }
                  `}
                >
                  <item.icon className="w-5 h-5 shrink-0" aria-hidden />
                  {isOpen && <span className="truncate">{item.label}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Auth */}
      <div className="border-t border-outline-variant px-space-md py-space-md">
        <AuthButton />
      </div>

      {/* Footer info */}
      <div className="border-t border-outline-variant px-space-md py-space-sm">
        {isOpen && (
          <p className="text-label-sm text-on-surface-variant">
            v0.1.0 • <Link href="/privasi" className="text-primary hover:text-primary-hover">Privasi</Link>
          </p>
        )}
      </div>
    </aside>
  );
}
