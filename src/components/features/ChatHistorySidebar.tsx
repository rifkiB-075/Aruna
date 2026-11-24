'use client';

import { useEffect, useState } from 'react';
import { Plus, MessageSquare, Trash2 } from 'lucide-react';
import Link from 'next/link';

interface ChatSession {
  id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
}

interface ChatHistorySidebarProps {
  currentSessionId?: string;
  onNewChat: () => void;
}

export function ChatHistorySidebar({ currentSessionId, onNewChat }: ChatHistorySidebarProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSessions();
  }, []);

  async function loadSessions() {
    try {
      const res = await fetch('/api/chat/history');
      if (res.ok) {
        const data = await res.json();
        setSessions(data.sessions || []);
      }
    } catch {
      // silent fail
    } finally {
      setLoading(false);
    }
  }

  async function deleteSession(id: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    
    if (!confirm('Hapus percakapan ini?')) return;
    
    try {
      await fetch('/api/chat/history', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: id }),
      });
      setSessions(prev => prev.filter(s => s.id !== id));
      if (currentSessionId === id) {
        onNewChat();
      }
    } catch {
      alert('Gagal menghapus');
    }
  }

  return (
    <aside className="fixed left-0 top-0 flex h-dvh w-[min(20rem,100%)] flex-col border-r border-outline bg-surface-container-low">
      {/* Header */}
      <div className="border-b border-outline-variant px-space-md py-space-md">
        <button
          onClick={onNewChat}
          className="w-full flex items-center justify-center gap-space-sm px-space-md py-space-sm bg-primary text-on-primary rounded-xl hover:bg-primary-hover transition-colors min-h-[44px] text-label-md font-medium"
        >
          <Plus className="w-5 h-5" />
          <span>Chat Baru</span>
        </button>
      </div>

      {/* Sessions List */}
      <nav className="flex-1 overflow-y-auto px-space-sm py-space-md">
        {loading ? (
          <p className="text-center text-body-md text-on-surface-variant py-space-lg">Memuat...</p>
        ) : sessions.length === 0 ? (
          <div className="text-center py-space-xl px-space-md">
            <MessageSquare className="w-12 h-12 mx-auto mb-space-sm text-outline" />
            <p className="text-body-md text-on-surface-variant">Belum ada riwayat chat</p>
          </div>
        ) : (
          <ul className="space-y-space-xs">
            {sessions.map((session) => {
              const isActive = currentSessionId === session.id;
              const title = session.title || 'Chat tanpa judul';
              
              return (
                <li key={session.id}>
                  <Link
                    href={`/chat?session=${session.id}`}
                    className={`
                      group flex items-center justify-between gap-space-sm px-space-md py-space-sm rounded-xl
                      text-body-md transition-colors no-underline min-h-[44px]
                      ${isActive 
                        ? 'bg-surface-container text-on-surface' 
                        : 'text-on-surface-variant hover:bg-surface-container/50 hover:text-on-surface'
                      }
                    `}
                  >
                    <div className="flex items-center gap-space-sm flex-1 min-w-0">
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      <span className="truncate">{title}</span>
                    </div>
                    <button
                      onClick={(e) => deleteSession(session.id, e)}
                      className="flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-error focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
                      aria-label="Hapus percakapan"
                    >
                      <Trash2 className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      {/* Footer */}
      <div className="border-t border-outline-variant px-space-md py-space-sm">
        <p className="text-label-md text-on-surface-variant">
          <Link
            href="/"
            className="inline-flex min-h-touch items-center text-primary hover:text-primary-hover"
          >
            ← Kembali ke Beranda
          </Link>
        </p>
      </div>
    </aside>
  );
}
