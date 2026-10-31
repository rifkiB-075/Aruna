'use client';

import Link from 'next/link';
import { useState, useRef, useEffect } from 'react';
import { User } from '@supabase/supabase-js';
import { LogOut, User as UserIcon } from 'lucide-react';

interface AuthButtonClientProps {
  user: User | null;
}

export function AuthButtonClient({ user }: AuthButtonClientProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [isOpen]);

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex min-h-[44px] items-center px-4 py-2 rounded-lg bg-primary text-on-primary font-medium hover:bg-primary-hover transition-colors"
      >
        Masuk
      </Link>
    );
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex min-h-[44px] items-center gap-2 px-3 py-2 rounded-lg hover:bg-surface-container transition-colors"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <UserIcon className="w-5 h-5" aria-hidden />
        <span className="text-body">{user.email}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1 w-56 rounded-lg bg-surface-container border border-outline shadow-lg z-50">
          <div className="p-3 border-b border-outline-variant">
            <p className="text-label-sm text-on-surface-variant truncate">{user.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-body hover:bg-surface-container-highest transition-colors text-left"
          >
            <LogOut className="w-4 h-4" aria-hidden />
            Keluar
          </button>
        </div>
      )}
    </div>
  );
}
