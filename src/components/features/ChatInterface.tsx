'use client';

import { useState, useEffect, useRef } from 'react';
import { Send, ShieldAlert, Bot, User } from 'lucide-react';
import { useConsent } from './ConsentBanner';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface ChatInterfaceProps {
  sessionId?: string;
  onNewSession?: (sessionId: string) => void;
  initialQuery?: string;
}

export function ChatInterface({ sessionId, onNewSession, initialQuery }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasConsent = useConsent();
  const hasSubmittedInitial = useRef(false);

  useEffect(() => {
    async function load() {
      if (sessionId) {
        setLoadingHistory(true);
        try {
          const res = await fetch(`/api/chat/history?session_id=${sessionId}`);
          if (res.ok) {
            const data = await res.json();
            setMessages(data.messages || []);
          }
        } catch {
          // silent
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
        const form = document.querySelector('form');
        if (form) {
          const event = new Event('submit', { cancelable: true, bubbles: true });
          form.dispatchEvent(event);
        }
      }, 100);
    }
  }, [initialQuery, hasConsent, loading]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || loading || !hasConsent) return;

    const userMessage = input.trim();
    setInput('');
    
    // Optimistic update
    const tempId = `temp-${Date.now()}`;
    const newUserMsg: Message = {
      id: tempId,
      role: 'user',
      content: userMessage,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, newUserMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          question: userMessage,
          session_id: sessionId,
        }),
      });

      if (!res.ok) throw new Error('Request failed');

      const data = await res.json();
      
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
        },
      ]);

      // If new session created, notify parent
      if (data.session_id && !sessionId && onNewSession) {
        onNewSession(data.session_id);
      }
    } catch {
      setMessages(prev => prev.filter(m => m.id !== tempId));
      alert('Gagal mengirim pesan. Coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Page Heading - required for accessibility */}
      <header className="px-space-lg py-space-md border-b border-outline bg-surface">
        <h1 className="sr-only">Chat Asisten AI Disdukcapil</h1>
        <h2 className="text-h2 font-bold text-on-surface">Asisten AI Layanan Kependudukan</h2>
        <p className="text-body-md text-on-surface-variant mt-1">
          Tanyakan syarat dokumen, alur layanan, atau informasi kependudukan
        </p>
      </header>
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-space-lg py-space-lg">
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
          <div className="space-y-space-md">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-space-md ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0">
                    <Bot className="w-5 h-5 text-on-primary" />
                  </div>
                )}
                <div
                  className={`
                    px-space-md py-space-sm rounded-xl max-w-[75%]
                    ${msg.role === 'user' 
                      ? 'bg-primary text-on-primary' 
                      : 'bg-surface-container text-on-surface'
                    }
                  `}
                >
                  <p className="text-body-md whitespace-pre-wrap">{msg.content}</p>
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center shrink-0">
                    <User className="w-5 h-5 text-on-surface-variant" />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-outline bg-surface px-space-lg py-space-md">
        <div className="space-y-space-sm">
          {/* PII Warning */}
          <div className="flex items-start gap-space-xs px-space-sm py-2 rounded-lg bg-error-container border border-danger-700/20">
            <ShieldAlert className="w-[18px] h-[18px] text-danger-700 shrink-0 mt-0.5" />
            <span className="text-label-sm text-on-surface">
              <span className="font-semibold text-danger-700">Keamanan Data:</span> Jangan tulis NIK, nomor KK, atau data pribadi sensitif.
            </span>
          </div>

          {!hasConsent && (
            <div className="rounded-lg border border-warning-700/30 bg-warning-700/10 px-space-md py-space-sm">
              <p className="text-body-md text-on-surface">
                ⚠️ Setujui kebijakan privasi di banner bawah untuk menggunakan chat.
              </p>
            </div>
          )}

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              placeholder="Ketik pertanyaan Anda... (Enter untuk kirim, Shift+Enter untuk baris baru)"
              disabled={loading || !hasConsent}
              rows={3}
              className="w-full resize-none rounded-xl border border-outline bg-surface px-space-md py-space-sm pr-14 text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading || !hasConsent}
              className="absolute bottom-space-sm right-space-sm w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              aria-label="Kirim pesan"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>

          <p className="text-label-sm text-on-surface-variant text-center">
            Jawaban AI berdasarkan sumber resmi. Untuk kepastian, konfirmasi ke Disdukcapil langsung.
          </p>
        </div>
      </div>
    </div>
  );
}
