'use client';

import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { LogOut, User as UserIcon } from 'lucide-react';

interface AuthButtonClientProps {
  user: { email?: string } | null;
}

export function AuthButtonClient({ user }: AuthButtonClientProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Tutup dropdown saat klik di luar (trigger DAN menu) dan saat Escape.
  // Menu dirender lewat portal, jadi harus dikecualikan secara terpisah.
  useEffect(() => {
    if (!isOpen) return;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as Node;
      const insideTrigger = dropdownRef.current?.contains(target) ?? false;
      const insideMenu = menuRef.current?.contains(target) ?? false;
      if (!insideTrigger && !insideMenu) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex min-h-[44px] items-center rounded-lg bg-primary px-4 py-2 font-medium text-on-primary no-underline transition-colors hover:bg-primary-hover"
      >
        Masuk
      </Link>
    );
  }

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/logout', { method: 'POST' });
      if (!res.ok) {
        throw new Error('Gagal keluar');
      }
      // Reload penuh agar sesi dan state klien benar-benar bersih
      window.location.href = '/login';
    } catch {
      setError('Terjadi kesalahan saat keluar');
      setIsLoggingOut(false);
    }
  };

  const getDropdownStyle = (): React.CSSProperties => {
    if (!buttonRef.current || typeof document === 'undefined') {
      return { right: 0, bottom: '100%', marginBottom: '8px' };
    }
    const rect = buttonRef.current.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const dropdownWidth = Math.min(280, viewportWidth - 16);
    const canFitRight = viewportWidth - rect.right > dropdownWidth;

    if (canFitRight) {
      return { right: viewportWidth - rect.right, top: rect.top };
    }
    return { left: rect.left, top: rect.top };
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        ref={buttonRef}
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 py-2 transition-colors hover:bg-surface-container"
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <UserIcon className="h-5 w-5 shrink-0" aria-hidden />
        <span className="truncate text-body">{user.email}</span>
      </button>

      {isOpen &&
        isMounted &&
        createPortal(
          <div
            ref={menuRef}
            style={getDropdownStyle()}
            className="fixed z-[100] min-w-[200px] max-w-[280px] overflow-hidden rounded-lg border border-outline bg-surface-container shadow-lg"
            role="menu"
          >
            <div className="border-b border-outline-variant p-3">
              <p className="truncate text-label-md text-on-surface-variant">{user.email}</p>
            </div>
            <div className="max-h-[min(60dvh,320px)] overflow-y-auto">
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-body transition-colors hover:bg-surface-container-highest disabled:opacity-50"
                role="menuitem"
              >
                <LogOut className="h-4 w-4" aria-hidden />
                {isLoggingOut ? 'Keluar...' : 'Keluar'}
              </button>
              {error && (
                <div role="alert" aria-live="polite" className="px-space-md py-space-sm text-body-md text-error">
                  {error}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}