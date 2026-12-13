import type { ComponentType } from 'react';
import type { AdminRole } from '@/types';
import {
  ClipboardCheck,
  FileText,
  MessageSquare,
  Shield,
  ListChecks,
  ShieldCheck,
  BarChart3,
  FolderOpen,
  Newspaper,
  CheckSquare,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  roles?: AdminRole[];
}

/** Tautan publik di header. Wordmark, pilihan bahasa, dan akun dirender terpisah. */
export const headerNav: NavItem[] = [
  { href: '/cek-kebutuhan', label: 'Cek Kebutuhanku', icon: ClipboardCheck },
  { href: '/chat', label: 'Tanya Asisten', icon: MessageSquare },
  { href: '/cek-hoaks', label: 'Cek Hoaks', icon: Shield },
  { href: '/konten', label: 'Pusat Konten', icon: FileText },
  { href: '/kuis', label: 'Kuis', icon: ListChecks },
];

export const serviceNav: NavItem[] = [
  { href: '/layanan/ktp-el', label: 'KTP-el', icon: ShieldCheck },
  { href: '/layanan/kk', label: 'Kartu Keluarga', icon: ShieldCheck },
  { href: '/layanan/akta', label: 'Akta Pencatatan Sipil', icon: ShieldCheck },
  { href: '/layanan/pindah-datang', label: 'Pindah / Datang', icon: ShieldCheck },
  { href: '/layanan/ikd', label: 'Identitas Kependudukan Digital', icon: ShieldCheck },
];

/** Hanya menu dengan rute yang sudah ada. Audit log belum memiliki halaman. */
export const adminNav: NavItem[] = [
  { href: '/admin', label: 'Dashboard', icon: BarChart3, roles: ['super_admin'] },
  { href: '/admin/sources', label: 'Sumber', icon: FolderOpen, roles: ['editor', 'reviewer', 'super_admin'] },
  { href: '/admin/konten', label: 'Konten', icon: Newspaper, roles: ['editor', 'reviewer', 'super_admin'] },
  { href: '/admin/kuis', label: 'Kuis', icon: ListChecks, roles: ['editor', 'reviewer', 'super_admin'] },
  { href: '/admin/tinjau', label: 'Tinjau', icon: CheckSquare, roles: ['reviewer', 'super_admin'] },
];

export function visibleAdminNav(role?: AdminRole | null): NavItem[] {
  if (!role) return [];
  return adminNav.filter((item) => item.roles?.includes(role));
}
