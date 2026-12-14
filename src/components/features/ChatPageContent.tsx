'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChatInterface } from './ChatInterface';
import { ChatHistorySidebar } from './ChatHistorySidebar';

/**
 * Halaman /chat: percakapan + panel riwayat (T-079, tutup panel T-080).
 * Desktop: panel riwayat kolom di kiri yang bisa ditutup/dibuka lagi.
 * Layar kecil: drawer overlay yang dibuka dari tombol "Riwayat" di
 * ChatInterface, ditutup dengan tombol tutup, backdrop, Esc, memilih
 * sesi, atau chat baru.
 */
export function ChatPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [initialQuery, setInitialQuery] = useState<string | undefined>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const initialQueryRef = useRef<string | undefined>(undefined);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const session = searchParams.get('session');
    const query = searchParams.get('q');
    setSessionId(session || undefined);

    // Simpan pertanyaan sebelum query param dihapus agar tidak ikut terhapus.
    if (query && query !== initialQueryRef.current) {
      initialQueryRef.current = query;
      setInitialQuery(query);
    }

    if (query) {
      const newUrl = session ? `/chat?session=${session}` : '/chat';
      router.replace(newUrl);
    }
  }, [searchParams, router]);

  // Drawer riwayat (mobile): Esc menutup, fokus ke tombol tutup saat terbuka.
  useEffect(() => {
    if (!drawerOpen) return;
    drawerCloseRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setDrawerOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  // Panel desktop ditutup: fokus berpindah ke tombol "Riwayat" pemicunya,
  // karena tombol tutup di dalam panel ikut hilang dari DOM.
  useEffect(() => {
    if (desktopCollapsed) {
      document.getElementById('buka-riwayat-chat')?.focus();
    }
  }, [desktopCollapsed]);

  function handleNewChat() {
    setDrawerOpen(false);
    setSessionId(undefined);
    initialQueryRef.current = undefined;
    setInitialQuery(undefined);
    router.push('/chat');
  }

  function handleSessionSaved(savedSessionId: string) {
    setHistoryRefreshKey((k) => k + 1);
    if (savedSessionId !== sessionId) {
      setSessionId(savedSessionId);
      router.push(`/chat?session=${savedSessionId}`);
    }
  }

  function handleToggleHistory() {
    if (window.matchMedia('(min-width: 1024px)').matches) {
      setDesktopCollapsed(false);
    } else {
      setDrawerOpen(true);
    }
  }

  function renderSidebar(onClose: () => void) {
    return (
      <ChatHistorySidebar
        currentSessionId={sessionId}
        onNewChat={handleNewChat}
        onNavigate={() => setDrawerOpen(false)}
        onClose={onClose}
        refreshKey={historyRefreshKey}
      />
    );
  }

  return (
    <div className="flex min-h-0 flex-1">
      {/* Panel riwayat: kolom di desktop, bisa ditutup */}
      {!desktopCollapsed && (
        <div className="hidden w-80 shrink-0 border-r border-outline-variant lg:block">
          {renderSidebar(() => setDesktopCollapsed(true))}
        </div>
      )}

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <ChatInterface
          sessionId={sessionId}
          onSessionSaved={handleSessionSaved}
          onToggleHistory={handleToggleHistory}
          showHistoryToggle={desktopCollapsed}
          initialQuery={initialQuery}
        />
      </div>

      {/* Panel riwayat: drawer di layar kecil */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Riwayat chat">
          <button
            ref={drawerCloseRef}
            type="button"
            aria-label="Tutup riwayat chat"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-black/50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
          />
          <div className="absolute inset-y-0 left-0 w-[min(20rem,85vw)] shadow-xl">
            {renderSidebar(() => setDrawerOpen(false))}
          </div>
        </div>
      )}
    </div>
  );
}
