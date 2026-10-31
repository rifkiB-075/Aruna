'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldAlert, Send } from 'lucide-react';
import { useConsent } from './ConsentBanner';

export function ChatDock() {
  const [input, setInput] = useState('');
  const router = useRouter();
  const hasConsent = useConsent();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    router.push(`/chat?q=${encodeURIComponent(input.trim())}`);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-outline px-space-md lg:px-space-xl py-space-md">
      <div className="max-w-4xl mx-auto flex flex-col gap-space-sm">
        {!hasConsent && (
          <div className="flex items-center gap-space-xs px-space-sm py-2 rounded-lg bg-warning-container border border-warning-700/20">
            <ShieldAlert className="w-[18px] h-[18px] text-warning-800 shrink-0" />
            <span className="text-label-sm text-on-surface">
              <span className="font-semibold text-warning-800">Perhatian:</span> Setujui pemberitahuan privasi di bawah.
            </span>
          </div>
        )}
        <div className="flex items-center gap-space-xs px-space-sm py-2 rounded-lg bg-error-container border border-danger-700/20">
          <ShieldAlert className="w-[18px] h-[18px] text-danger-700 shrink-0" />
          <span className="text-label-sm text-on-surface">
            <span className="font-semibold text-danger-700">Keamanan:</span> Jangan tulis NIK, nomor KK, alamat lengkap.
          </span>
        </div>
        <form onSubmit={handleSubmit} className="relative flex bg-surface rounded-xl border border-outline focus-within:ring-2 focus-within:ring-primary p-space-sm">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Tanyakan layanan..."
            rows={2}
            className="flex-1 resize-none bg-transparent text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || !hasConsent}
            className="ml-space-sm self-end inline-flex items-center gap-space-xs px-space-md py-space-xs bg-primary text-on-primary rounded-lg hover:bg-primary/90 disabled:bg-surface-container-high disabled:text-on-surface-variant transition-colors"
          >
            <Send className="w-5 h-5" />
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </form>
      </div>
    </div>
  );
}
