'use client';
/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- area pesan yang dapat digulir harus dapat difokus pengguna keyboard */

import { useState, useEffect, useRef } from 'react';
import { Send, ShieldAlert, Bot, PanelLeft } from 'lucide-react';
import { useConsent } from './ConsentBanner';
import { ChatMessage } from './ChatMessage';
import type { Citation } from './CitationList';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
  citations?: Citation[];
  chatEventId?: string;
  status?: string;
  failed?: boolean;
}

interface ChatInterfaceProps {
  sessionId?: string;
  /** Dipanggil setelah server menyimpan pesan ke riwayat (punya session_id). */
  onSessionSaved?: (sessionId: string) => void;
  /** Tombol "Riwayat" untuk membuka panel/drawer riwayat. */
  onToggleHistory?: () => void;
  /** true = tombol selalu terlihat; false/undefined = hanya di bawah `lg`
   *  (panel desktop sedang tampil, tombol tidak perlu menumpuk ruang). */
  showHistoryToggle?: boolean;
  initialQuery?: string;
}

interface StoredMessage {
  id: string;
  role: string;
  content: string;
  created_at: string;
  metadata?: {
    citations?: unknown;
    status?: unknown;
    chatEventId?: unknown;
  };
}

function toCitationList(value: unknown): Citation[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (c): c is Citation =>
      typeof c === 'object' &&
      c !== null &&
      typeof (c as Citation).title === 'string' &&
      typeof (c as Citation).effectiveDate === 'string',
  );
}

/** Petakan pesan tersimpan menjadi pesan tampilan; sitasi/status ikut pulih. */
function mapStoredMessages(stored: StoredMessage[]): Message[] {
  return stored
    .filter((m) => m.role === 'user' || m.role === 'assistant')
    .map((m) => ({
      id: m.id,
      role: m.role as 'user' | 'assistant',
      content: m.content,
      created_at: m.created_at,
      citations: m.role === 'assistant' ? toCitationList(m.metadata?.citations) : undefined,
      status: typeof m.metadata?.status === 'string' ? m.metadata.status : undefined,
      chatEventId: typeof m.metadata?.chatEventId === 'string' ? m.metadata.chatEventId : undefined,
    }));
}

export function ChatInterface({ sessionId, onSessionSaved, onToggleHistory, showHistoryToggle, initialQuery }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const hasConsent = useConsent();
  const hasSubmittedInitial = useRef(false);

  useEffect(() => {
    async function load() {
      if (sessionId) {
        setLoadingHistory(true);
        try {
          const res = await fetch(`/api/chat/history?session_id=${sessionId}`);
          if (res.ok) {
            const data = (await res.json()) as { messages?: StoredMessage[] };
            setMessages(mapStoredMessages(Array.isArray(data.messages) ? data.messages : []));
          } else {
            // Anonim/sesi tak berlaku: tampilkan percakapan kosong, bukan
            // pesan dari sesi sebelumnya.
            setMessages([]);
          }
        } catch {
          setMessages([]);
        } finally {
          setLoadingHistory(false);
        }
      } else {
        setMessages([]);
      }
    }
    load();
  }, [sessionId]);

  // Auto-submit initial query dari beranda
  useEffect(() => {
    if (initialQuery && !hasSubmittedInitial.current && hasConsent && !loading) {
      hasSubmittedInitial.current = true;
      setInput(initialQuery);
      // Submit otomatis setelah input set
      setTimeout(() => {
        const form = formRef.current;
        if (form) {
          const event = new Event('submit', { cancelable: true, bubbles: true });
          form.dispatchEvent(event);
        }
      }, 100);
    }
  }, [initialQuery, hasConsent, loading]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    messagesEndRef.current?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [messages, loading]);

  // Textarea tumbuh mengikuti isi (maks 128px, lalu gulir internal) agar
  // area input kosong tidak menyita ruang percakapan, terutama di mobile.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    // Saat kosong biarkan tinggi CSS (rows=1 + min-h-touch): scrollHeight
    // ikut menghitung placeholder yang membungkus di layar sempit.
    if (input) {
      el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
    }
  }, [input]);

  async function handleReport(reason: string, chatEventId?: string) {
    const res = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason, chatEventId }),
    });

    if (!res.ok) {
      throw new Error('Gagal mengirim laporan');
    }
  }

  async function sendMessage(userMessage: string, retryOfId?: string) {
    if (!userMessage || loading || !hasConsent) return;
    setSendError(null);

    // Optimistic update
    const tempId = `temp-${Date.now()}`;
    const newUserMsg: Message = {
      id: tempId,
      role: 'user',
      content: userMessage,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [
      ...prev.filter(m => m.id !== retryOfId),
      newUserMsg,
    ]);
    setLoading(true);

    // Jawaban asisten terakhir untuk tindak lanjut penyederhanaan
    // ("buat lebih ringkas"); teksnya dipindai ulang di server.
    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant' && !m.failed);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: userMessage,
          session_id: sessionId,
          previous_answer: lastAssistant?.content,
          previous_citations: lastAssistant?.citations,
        }),
      });

      if (!res.ok) throw new Error('Request failed');

      const data = (await res.json()) as {
        message?: string;
        status?: string;
        session_id?: string;
        chat_event_id?: string | null;
        citations?: Citation[];
      };
      const citations = Array.isArray(data.citations) ? data.citations : [];

      // Replace temp with real messages
      setMessages(prev => [
        ...prev.filter(m => m.id !== tempId),
        {
          id: `user-${Date.now()}`,
          role: 'user',
          content: userMessage,
          created_at: new Date().toISOString(),
        },
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: data.message || 'Maaf, terjadi kesalahan.',
          created_at: new Date().toISOString(),
          citations,
          chatEventId: data.chat_event_id ?? undefined,
          status: data.status,
        },
      ]);

      // Server menyimpan ke riwayat (hanya untuk akun masuk): beri tahu
      // induk agar URL sesi dan daftar riwayat diperbarui.
      if (data.session_id && onSessionSaved) {
        onSessionSaved(data.session_id);
      }
    } catch {
      // Pesan pengguna tidak dihapus: tandai gagal, kembalikan ke input,
      // dan sediakan tombol Coba lagi (tanpa alert() yang memblokir).
      setMessages(prev =>
        prev.map(m => (m.id === tempId ? { ...m, failed: true } : m)),
      );
      setInput(userMessage);
      setSendError('Pesan belum terkirim. Periksa koneksi Anda lalu tekan Coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const userMessage = input.trim();
    if (!userMessage || loading || !hasConsent) return;
    setInput('');
    await sendMessage(userMessage);
  }

  async function handleRetry(message: Message) {
    setInput('');
    await sendMessage(message.content, message.id);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Page Heading - required for accessibility */}
      {/* Banner judul dihilangkan (T-077): ruangnya dipakai area percakapan.
          Judul tetap tersedia sebagai heading untuk pembaca layar. */}
      <h1 className="sr-only">Asisten AI Layanan Kependudukan</h1>
      {/* Tombol "Riwayat": selalu terlihat di layar kecil (drawer) dan di
          desktop saat panel riwayat ditutup dengan tombol tutupnya (T-080). */}
      {onToggleHistory && (
        <div
          className={`shrink-0 border-b border-outline-variant px-gutter-mobile sm:px-gutter ${
            showHistoryToggle ? '' : 'lg:hidden'
          }`}
        >
          <button
            type="button"
            id="buka-riwayat-chat"
            onClick={onToggleHistory}
            aria-label="Buka riwayat chat"
            className="inline-flex min-h-touch items-center gap-space-xs rounded-lg border border-outline bg-surface px-space-md py-space-sm text-label-md font-medium text-on-surface hover:bg-surface-container focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
          >
            <PanelLeft className="h-5 w-5" aria-hidden="true" />
            Riwayat
          </button>
        </div>
      )}
      {/* Messages Area */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Riwayat percakapan. Gulir untuk melihat pesan lain."
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-gutter-mobile py-space-sm sm:px-gutter"
      >
        {loadingHistory ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-body-md text-on-surface-variant">Memuat riwayat...</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto text-center">
            <Bot className="w-16 h-16 text-primary mb-space-md" />
            <h2 className="text-h2 font-bold text-on-surface mb-space-sm">
              Tanyakan seputar layanan Disdukcapil
            </h2>
            <p className="text-body-md text-neutral-secondary">
              Asisten AI siap membantu pertanyaan Anda tentang syarat dokumen, alur layanan, dan informasi kependudukan.
            </p>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-4xl space-y-space-md">
            {messages.map((msg) => (
              <div key={msg.id}>
                <ChatMessage
                  id={msg.id}
                  role={msg.role}
                  content={msg.content}
                  createdAt={msg.created_at}
                  citations={msg.citations}
                  chatEventId={msg.chatEventId}
                  status={msg.status}
                  onReport={(reason) => handleReport(reason, msg.chatEventId)}
                />
                {msg.failed && (
                  <div role="alert" className="mt-space-xs flex flex-wrap items-center gap-space-sm text-body-md text-error">
                    <span>Gagal terkirim.</span>
                    <button
                      type="button"
                      onClick={() => handleRetry(msg)}
                      disabled={loading}
                      className="inline-flex min-h-touch items-center rounded-lg border border-error px-space-md py-space-sm font-semibold text-error hover:bg-error-container focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary disabled:opacity-50"
                    >
                      Coba lagi
                    </button>
                  </div>
                )}
              </div>
            ))}
            {sendError && !messages.some((m) => m.failed) && (
              <div role="alert" className="rounded-lg border border-error bg-error-container px-space-md py-space-sm text-body-md text-on-error-container">
                {sendError}
              </div>
            )}
            {loading && (
              <div
                role="status"
                aria-live="polite"
                className="flex w-full justify-start gap-space-sm"
              >
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary"
                  aria-hidden="true"
                >
                  <Bot className="h-5 w-5 text-on-primary" />
                </div>
                <div className="max-w-[min(100%,46rem)] rounded-xl bg-surface-container px-space-md py-space-sm text-on-surface">
                  <p className="text-body-lg">Aruna sedang mencari informasi resmi…</p>
                  <span className="mt-space-xs flex gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:0ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:150ms]" />
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="shrink-0 border-t border-outline bg-surface px-gutter-mobile pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-space-sm sm:px-gutter">
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-space-xs">
          {/* PII Warning */}
          <div className="flex items-center gap-space-xs rounded-lg border border-error-container bg-error-container px-space-sm py-space-xs">
            <ShieldAlert
              className="h-4 w-4 shrink-0 text-error"
              aria-hidden="true"
            />
            <span className="text-label-sm text-on-error-container">
              <span className="font-semibold">Keamanan Data:</span> Jangan tulis NIK, nomor KK, atau data pribadi sensitif.
            </span>
          </div>

          {!hasConsent && (
            <div className="rounded-lg border border-secondary-fixed-dim bg-secondary-fixed px-space-sm py-space-xs">
              <p className="text-label-sm text-on-secondary-fixed-variant">
                ⚠️ Setujui kebijakan privasi di banner bawah untuk menggunakan chat.
              </p>
            </div>
          )}

          {/* Input Form */}
          <form ref={formRef} onSubmit={handleSubmit} className="flex items-end gap-space-xs" aria-label="Form pertanyaan">
            <label htmlFor="chat-input" className="sr-only">
              Ketik pertanyaan Anda
            </label>
            <textarea
              id="chat-input"
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Tanyakan syarat atau alur layanan..."
              disabled={loading || !hasConsent}
              rows={1}
              aria-describedby="chat-hint"
              className="max-h-32 min-h-touch w-full flex-1 resize-none overflow-y-auto rounded-xl border border-outline bg-surface px-space-md py-space-sm text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading || !hasConsent}
              className="flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-lg bg-primary text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Kirim pesan"
            >
              <Send className="h-5 w-5" aria-hidden="true" />
            </button>
          </form>

          <p id="chat-hint" className="text-center text-label-sm text-on-surface-variant">
            Jawaban AI berdasarkan sumber resmi. Untuk kepastian, konfirmasi ke Disdukcapil langsung.
          </p>
        </div>
      </div>
    </div>
  );
}
