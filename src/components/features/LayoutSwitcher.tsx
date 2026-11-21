'use client';

import { useState } from 'react';
import { AppSidebar } from '@/components/features/AppSidebar';

interface LayoutSwitcherProps {
  children: React.ReactNode;
  adminRole?: string;
  userEmail?: string | null;
  isLoggedIn?: boolean;
}

/**
 * Layout terpadu untuk semua route dengan sidebar. Dirender SATU kali di root layout.
 * Data sesi (adminRole, userEmail, isLoggedIn) datang dari server, jadi selalu segar.
 */
export function LayoutSwitcher({
  children,
  adminRole,
  userEmail = null,
  isLoggedIn = false,
}: LayoutSwitcherProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => setSidebarOpen((open) => !open);

  return (
    <>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:bg-surface focus:p-3 focus:z-50"
      >
        Lewati ke konten utama
      </a>
      <AppSidebar
        isOpen={sidebarOpen}
        onToggle={toggleSidebar}
        role={adminRole}
        userEmail={userEmail}
        isLoggedIn={isLoggedIn}
      />
      <main id="konten" className={`min-h-screen ${sidebarOpen ? 'pl-[280px]' : 'pl-[72px]'}`}>
        {children}
      </main>
    </>
  );
}