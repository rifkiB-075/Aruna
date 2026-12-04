'use client';

import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import { Bot, User } from 'lucide-react';
import { ReportButton } from '@/components/report-button';
import { CitationList, type Citation } from './CitationList';

interface ChatMessageProps {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  citations?: Citation[];
  chatEventId?: string;
  status?: string;
  onReport?: (reason: string) => Promise<void>;
}

/**
 * Whitelist elemen markdown yang diizinkan:
 * paragraf, tebal, miring, daftar, tautan, kode, tabel, dan sitasi.
 * Gambar serta HTML mentah tetap ditolak oleh rehype-sanitize.
 */
const markdownComponents = {
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) => {
    if (!href) return <span>{children}</span>;
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded text-primary underline underline-offset-2 hover:text-primary-hover focus:outline-none focus:ring-2 focus:ring-primary"
      >
        {children}
      </a>
    );
  },
  p: ({ children }: { children?: React.ReactNode }) => (
    <p className="mb-space-sm max-w-[70ch] break-words text-body-lg text-on-surface last:mb-0">{children}</p>
  ),
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="mb-space-sm list-disc space-y-space-xs pl-space-lg">{children}</ul>
  ),
  ol: ({ children }: { children?: React.ReactNode }) => (
    <ol className="mb-space-sm list-decimal space-y-space-xs pl-space-lg">{children}</ol>
  ),
  li: ({ children }: { children?: React.ReactNode }) => (
    <li className="break-words pl-space-xs text-body-lg leading-relaxed text-on-surface">{children}</li>
  ),
  strong: ({ children }: { children?: React.ReactNode }) => (
    <strong className="font-semibold text-on-surface">{children}</strong>
  ),
  em: ({ children }: { children?: React.ReactNode }) => <em className="italic">{children}</em>,
  blockquote: ({ children }: { children?: React.ReactNode }) => (
    <blockquote className="my-space-sm border-l-4 border-primary-fixed-dim pl-space-md text-body-lg text-on-surface-variant">
      {children}
    </blockquote>
  ),
  pre: ({ children }: { children?: React.ReactNode }) => (
    <pre className="my-space-sm max-w-full overflow-x-auto rounded-lg bg-surface-container-low p-space-md text-body-md text-on-surface">
      {children}
    </pre>
  ),
  code: ({ className, children }: { className?: string; children?: React.ReactNode }) => {
    const isFenced = className?.includes('language-') ?? false;
    const codeClass = isFenced
      ? 'bg-transparent p-0 text-body-md text-on-surface'
      : 'rounded bg-surface-container px-1 py-0.5 text-body-lg text-on-surface [overflow-wrap:anywhere]';
    return (
      <code className={`${codeClass} ${className ?? ''}`}>
        {children}
      </code>
    );
  },
  table: ({ children }: { children?: React.ReactNode }) => (
    <div className="my-space-sm w-full overflow-x-auto rounded-lg border border-outline-variant">
      <table className="w-full min-w-[32rem] border-collapse text-body-md text-on-surface">{children}</table>
    </div>
  ),
  th: ({ children }: { children?: React.ReactNode }) => (
    <th className="border-b border-outline-variant bg-surface-container p-space-sm text-left font-semibold">
      {children}
    </th>
  ),
  td: ({ children }: { children?: React.ReactNode }) => (
    <td className="border-b border-outline-variant p-space-sm align-top [overflow-wrap:anywhere]">{children}</td>
  ),
  sup: ({ children }: { children?: React.ReactNode }) => {
    const text = String(children);
    if (/^\[\d+(?:,\s*\d+)*\]$/.test(text)) {
      return (
        <sup className="ml-0.5 rounded bg-surface-container px-1 py-0.5 align-super text-label-md leading-none text-on-surface-variant">
          {children}
        </sup>
      );
    }
    return <sup className="align-super text-body-lg">{children}</sup>;
  },
};

function collectCitationMarkers(content: string): string[] {
  const matches = content.match(/\[\d+(?:\s*,\s*\d+)*\]/g) ?? [];
  return [...new Set(matches)];
}

function dateKey(date: Date): string {
  return date.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}

/** Format waktu chat: "08:22 WIB", atau tanggal lengkap bila bukan hari ini. */
function formatTimestamp(date: Date): string {
  const clock = date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Jakarta',
  });
  if (dateKey(date) === dateKey(new Date())) return `${clock} WIB`;

  const day = date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
  return `${day}, ${clock} WIB`;
}

export function ChatMessage({
  id,
  role,
  content,
  createdAt,
  citations = [],
  status,
  onReport,
}: ChatMessageProps) {
  const isUser = role === 'user';
  const bubbleWidth = isUser
    ? 'max-w-[min(85%,32rem)] sm:max-w-[min(75%,32rem)]'
    : 'max-w-[min(100%,46rem)]';
  const time = new Date(createdAt);
  const timeLabel = Number.isNaN(time.getTime()) ? '' : formatTimestamp(time);

  return (
    <article
      id={id}
      className={`flex w-full gap-space-sm ${isUser ? 'justify-end' : 'justify-start'}`}
      aria-label={isUser ? 'Pesan Anda' : 'Jawaban asisten AI'}
    >
      {!isUser && (
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary"
          aria-hidden="true"
        >
          <Bot className="h-5 w-5 text-on-primary" />
        </div>
      )}
      <div
        className={`min-w-0 ${bubbleWidth} rounded-xl px-space-md py-space-sm break-words [overflow-wrap:anywhere] ${
          isUser ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface'
        }`}
      >
        {isUser ? (
          <p className="whitespace-pre-wrap text-body-lg">{content}</p>
        ) : (
          <>
            <div className="[&_li]:text-body-lg [&_p]:text-body-lg">
              <ReactMarkdown rehypePlugins={[rehypeSanitize]} components={markdownComponents}>
                {content}
              </ReactMarkdown>
            </div>
            {status === 'answered' && (
              <CitationList citations={citations} markers={collectCitationMarkers(content)} />
            )}
            <div className="mt-space-sm border-t border-outline-variant pt-space-xs">
              <ReportButton onSubmit={onReport} />
            </div>
          </>
        )}
        {timeLabel && (
          <time
            dateTime={createdAt}
            className={`mt-space-xs block text-label-md ${isUser ? 'text-on-primary' : 'text-on-surface-variant'}`}
          >
            {timeLabel}
          </time>
        )}
      </div>
      {isUser && (
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-container-high"
          aria-hidden="true"
        >
          <User className="h-5 w-5 text-on-surface-variant" />
        </div>
      )}
    </article>
  );
}
