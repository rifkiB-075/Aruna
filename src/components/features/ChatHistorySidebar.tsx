'use client';

import { useCallback, useEffect, useState } from 'react';
import { LogIn, MessageSquare, PanelLeftClose, Plus, ShieldAlert, Trash2 } from 'lucide-react';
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
  /** Dipanggil saat pengguna memilih sesi / chat baru (mis. menutup drawer). */
  onNavigate?: () => void;
  /** Bila diberikan, tombol tutup panel ditampilkan (desktop & drawer). */
  onClose?: () => void;
  /** Naikkan nilai ini untuk memuat ulang daftar (mis. setelah pesan tersimpan). */
  refreshKey?: number;
}

type LoadState = 'loading' | 'ready' | 'unauthenticated' | 'admin' | 'nocitizen' | 'error';

const ADMIN_ROLE_LABELS: Record<string, string> = {
  editor: 'Editor',
  reviewer: 'Penyetuju',
  super_admin: 'Admin sistem',
};

function formatSessionDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Panel riwayat chat untuk akun warga yang masuk (T-079).
 * Riwayat memang hanya disimpan untuk akun warga (PRD 3.5, ADR 0005):
 * anonim diajak masuk, sedangkan staf/admin yang sudah login diberi
 * penjelasan bahwa akunnya bukan akun warga (T-080) — bukan ajakan login.
 */
export function ChatHistorySidebar({ currentSessionId, onNewChat, onNavigate, onClose, refreshKey = 0 }: ChatHistorySidebarProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [adminRoleLabel, setAdminRoleLabel] = useState<string>('staf');
  const [retryKey, setRetryKey] = useState(0);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setLoadState('loading');
    try {
      const res = await fetch('/api/chat/history');
      const body = (await res.json().catch(() => null)) as {
        reason?: unknown;
        role?: unknown;
        sessions?: ChatSession[];
      } | null;

      if (res.status === 401) {
        setLoadState('unauthenticated');
        return;
      }
      if (res.status === 403 && body?.reason === 'admin') {
        setAdminRoleLabel(
          typeof body.role === 'string' ? (ADMIN_ROLE_LABELS[body.role] ?? 'staf') : 'staf',
        );
        setLoadState('admin');
        return;
      }
      if (res.status === 403) {
        setLoadState('nocitizen');
        return;
      }
      if (!res.ok) {
        setLoadState('error');
        return;
      }
      setSessions(Array.isArray(body?.sessions) ? body.sessions : []);
      setLoadState('ready');
    } catch {
      setLoadState('error');
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions, refreshKey, retryKey]);

  async function confirmDelete(id: string) {
    setDeletingId(id);
    setDeleteError(null);
    try {
      const res = await fetch('/api/chat/history', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: id }),
      });
      if (!res.ok) throw new Error('Gagal menghapus');
      setSessions((prev) => prev.filter((s) => s.id !== id));
      setConfirmingId(null);
      if (currentSessionId === id) {
        onNewChat();
      }
    } catch {
      setDeleteError('Percakapan gagal dihapus. Silakan coba lagi.');
    } finally {
      setDeletingId(null);
    }
  }

  function handleNewChat() {
    onNewChat();
    onNavigate?.();
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface-container-low">
      {/* Header */}
      <div className="border-b border-outline-variant px-space-md py-space-md">
        <div className="mb-space-sm flex items-center justify-between gap-space-sm">
          <h2 className="text-label-lg font-semibold text-on-surface">Riwayat chat</h2>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel riwayat"
              className="flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
            >
              <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={handleNewChat}
          className="flex min-h-touch w-full items-center justify-center gap-space-sm rounded-xl bg-primary px-space-md py-space-sm text-label-md font-medium text-on-primary transition-colors hover:bg-primary-hover focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          <span>Chat baru</span>
        </button>
      </div>

      {/* Sessions List */}
      <nav aria-label="Daftar riwayat chat" className="min-h-0 flex-1 overflow-y-auto px-space-sm py-space-md">
        {loadState === 'loading' && (
          <p role="status" className="py-space-lg text-center text-body-md text-on-surface-variant">
            Memuat riwayat…
          </p>
        )}

        {loadState === 'unauthenticated' && (
          <div className="px-space-md py-space-lg text-center">
            <LogIn className="mx-auto mb-space-sm h-10 w-10 text-outline" aria-hidden="true" />
            <p className="text-body-md text-on-surface-variant">
              Riwayat chat hanya tersedia untuk akun warga yang masuk dan tersimpan di akun Anda.
            </p>
            <Link
              href="/login"
              onClick={onNavigate}
              className="mt-space-md inline-flex min-h-touch items-center justify-center rounded-xl bg-primary px-space-md py-space-sm text-label-md font-medium text-on-primary hover:bg-primary-hover focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
            >
              Masuk
            </Link>
            <p className="mt-space-sm text-label-sm text-on-surface-variant">
              Tanpa masuk, Anda tetap bisa bertanya. Percakapan tidak disimpan.
            </p>
          </div>
        )}

        {loadState === 'admin' && (
          <div className="px-space-md py-space-lg text-center">
            <ShieldAlert className="mx-auto mb-space-sm h-10 w-10 text-outline" aria-hidden="true" />
            <p className="text-body-md text-on-surface-variant">
              Anda sudah masuk sebagai <strong className="font-semibold text-on-surface">{adminRoleLabel}</strong>.
            </p>
            <p className="mt-space-xs text-body-md text-on-surface-variant">
              Riwayat chat hanya disimpan untuk akun warga, jadi akun staf tidak menampilkan maupun menyimpan riwayat.
            </p>
            <Link
              href="/login"
              onClick={onNavigate}
              className="mt-space-md inline-flex min-h-touch items-center justify-center rounded-xl bg-primary px-space-md py-space-sm text-label-md font-medium text-on-primary hover:bg-primary-hover focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
            >
              Masuk dengan akun warga
            </Link>
            <p className="mt-space-sm text-label-sm text-on-surface-variant">
              Chat tetap bisa dipakai. Untuk riwayat, masuk dengan akun warga yang terpisah dari akun staf.
            </p>
          </div>
        )}

        {loadState === 'nocitizen' && (
          <div className="px-space-md py-space-lg text-center">
            <ShieldAlert className="mx-auto mb-space-sm h-10 w-10 text-outline" aria-hidden="true" />
            <p className="text-body-md text-on-surface-variant">
              Anda sudah masuk, tetapi akun ini belum terdaftar sebagai akun warga sehingga riwayat belum bisa dipakai.
            </p>
            <Link
              href="/login"
              onClick={onNavigate}
              className="mt-space-md inline-flex min-h-touch items-center justify-center rounded-xl bg-primary px-space-md py-space-sm text-label-md font-medium text-on-primary hover:bg-primary-hover focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
            >
              Masuk dengan akun warga
            </Link>
            <p className="mt-space-sm text-label-sm text-on-surface-variant">
              Chat tetap bisa dipakai tanpa riwayat.
            </p>
          </div>
        )}

        {loadState === 'error' && (
          <div className="px-space-md py-space-lg text-center">
            <p role="alert" className="text-body-md text-error">
              Riwayat gagal dimuat.
            </p>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="mt-space-md inline-flex min-h-touch items-center justify-center rounded-xl border border-outline px-space-md py-space-sm text-label-md font-medium text-on-surface hover:bg-surface-container focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
            >
              Coba lagi
            </button>
          </div>
        )}

        {loadState === 'ready' && sessions.length === 0 && (
          <div className="px-space-md py-space-xl text-center">
            <MessageSquare className="mx-auto mb-space-sm h-12 w-12 text-outline" aria-hidden="true" />
            <p className="text-body-md text-on-surface-variant">Belum ada riwayat chat.</p>
            <p className="mt-space-xs text-label-sm text-on-surface-variant">
              Pertanyaan Anda saat masuk akan muncul di sini.
            </p>
          </div>
        )}

        {loadState === 'ready' && sessions.length > 0 && (
          <ul className="space-y-space-xs">
            {sessions.map((session) => {
              const isActive = currentSessionId === session.id;
              const title = session.title || 'Chat tanpa judul';
              const dateLabel = formatSessionDate(session.updated_at);

              return (
                <li key={session.id} className="rounded-xl">
                  <div className="flex items-start gap-space-xs">
                    <Link
                      href={`/chat?session=${session.id}`}
                      onClick={onNavigate}
                      aria-current={isActive ? 'true' : undefined}
                      className={`flex min-h-touch min-w-0 flex-1 items-center gap-space-sm rounded-xl px-space-md py-space-sm text-body-md no-underline transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary ${
                        isActive
                          ? 'bg-surface-container text-on-surface'
                          : 'text-on-surface-variant hover:bg-surface-container/50 hover:text-on-surface'
                      }`}
                    >
                      <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block truncate">{title}</span>
                        {dateLabel && (
                          <span className="block text-label-sm text-on-surface-variant">{dateLabel}</span>
                        )}
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmingId(session.id);
                        setDeleteError(null);
                      }}
                      className="flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-error focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
                      aria-label={`Hapus percakapan: ${title}`}
                    >
                      <Trash2 className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>

                  {confirmingId === session.id && (
                    <div className="mt-space-xs rounded-lg border border-error-container bg-error-container px-space-md py-space-sm">
                      <p className="text-body-md text-on-error-container">Hapus percakapan ini?</p>
                      <div className="mt-space-xs flex gap-space-sm">
                        <button
                          type="button"
                          onClick={() => void confirmDelete(session.id)}
                          disabled={deletingId === session.id}
                          className="inline-flex min-h-touch items-center rounded-lg bg-error px-space-md py-space-sm text-label-md font-semibold text-on-error hover:opacity-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary disabled:opacity-50"
                        >
                          {deletingId === session.id ? 'Menghapus…' : 'Ya, hapus'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingId(null)}
                          disabled={deletingId === session.id}
                          className="inline-flex min-h-touch items-center rounded-lg border border-outline bg-surface px-space-md py-space-sm text-label-md font-semibold text-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary disabled:opacity-50"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      {deleteError && (
        <p role="alert" className="border-t border-outline-variant px-space-md py-space-sm text-label-md text-error">
          {deleteError}
        </p>
      )}

      <div className="border-t border-outline-variant px-space-md py-space-sm">
        <p className="text-label-sm text-on-surface-variant">
          Hanya pertanyaan yang lolos pemeriksaan privasi yang disimpan.
        </p>
      </div>
    </div>
  );
}
