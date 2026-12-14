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
    <div className="w-full bg-surface border-t border-outline px-space-md py-space-md">
      <div className="max-w-4xl mx-auto flex flex-col gap-space-sm">
        {!hasConsent && (
          <div className="flex items-center gap-space-xs rounded-lg border border-secondary-fixed-dim bg-secondary-fixed px-space-sm py-2">
            <ShieldAlert className="h-[18px] w-[18px] shrink-0 text-secondary" aria-hidden="true" />
            <span className="text-body-md text-on-secondary-fixed-variant">
              <span className="font-semibold">Perhatian:</span> Setujui pemberitahuan privasi di bawah.
            </span>
          </div>
        )}
        <div className="flex items-center gap-space-xs rounded-lg border border-error-container bg-error-container px-space-sm py-2">
          <ShieldAlert className="h-[18px] w-[18px] shrink-0 text-error" aria-hidden="true" />
          <span className="text-body-md text-on-error-container">
            <span className="font-semibold">Keamanan:</span> Jangan tulis NIK, nomor KK, alamat lengkap.
          </span>
        </div>
        <form onSubmit={handleSubmit} className="relative flex bg-surface rounded-2xl border border-outline focus-within:ring-2 focus-within:ring-primary p-space-sm">
          <label htmlFor="chat-dock-input" className="sr-only">Tanyakan layanan</label>
          <textarea
            id="chat-dock-input"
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
            aria-label="Kirim pertanyaan"
            className="ml-space-sm inline-flex min-h-touch min-w-touch items-center justify-center gap-space-xs self-end rounded-xl bg-primary px-space-md py-space-xs text-on-primary transition-colors hover:bg-primary/90 disabled:bg-surface-container-high disabled:text-on-surface-variant"
          >
            <Send className="h-5 w-5" aria-hidden="true" />
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </form>
      </div>
    </div>
  );
}
