'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';

export function NewChatButton({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/chat"
      className={`inline-flex items-center gap-space-sm min-h-[48px] px-space-md py-space-sm bg-primary text-on-primary hover:bg-primary-hover rounded-xl font-label-md text-label-md transition-colors shadow-card ${className}`}
      aria-label="Mulai obrolan baru"
    >
      <Plus className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span>Obrolan baru</span>
    </Link>
  );
}