'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChatInterface } from './ChatInterface';

export function ChatPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sessionId, setSessionId] = useState<string | undefined>();
  const [initialQuery, setInitialQuery] = useState<string | undefined>();
  const initialQueryRef = useRef<string | undefined>(undefined);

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

  function handleNewChat() {
    setSessionId(undefined);
    initialQueryRef.current = undefined;
    setInitialQuery(undefined);
    router.push('/chat');
  }

  function handleNewSession(newSessionId: string) {
    router.push(`/chat?session=${newSessionId}`);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ChatInterface 
        sessionId={sessionId}
        onNewSession={handleNewSession}
        initialQuery={initialQuery}
      />
    </div>
  );
}
