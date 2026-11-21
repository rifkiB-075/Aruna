'use client';

import { Suspense } from 'react';
import { ChatPageContent } from '@/components/features/ChatPageContent';

export default function ChatPage() {
  return (
    <Suspense fallback={
      <div className="fixed inset-0 flex items-center justify-center bg-surface">
        <p className="text-body-md text-on-surface-variant">Memuat chat...</p>
      </div>
    }>
      <ChatPageContent />
    </Suspense>
  );
}
