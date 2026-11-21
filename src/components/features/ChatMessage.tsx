'use client';

import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import { Bot, User } from 'lucide-react';
import type { Citation } from './CitationList';

interface ChatMessageProps {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  citations?: Citation[]; // TODO: extract from content and pass as prop
}

/**
 * Whitelist elemen markdown yang diizinkan:
 * - paragraf (p)
 * - tebal (strong)
 * - miring (em)
 * - daftar bernomor (ol > li)
 * - daftar berpoin (ul > li)
 * - tautan (a) dengan rel="noopener noreferrer"
 * 
 * Tidak diizinkan: gambar, HTML mentah
 */
const markdownComponents = {
  a: ({ href, children }: { href?: string; children?: React.ReactNode }) => {
    if (!href) return <span>{children}</span>;
    return (
      <a
        href={href}
        rel="noopener noreferrer"
        className="text-primary underline hover:text-primary-hover focus:outline-none focus:ring-2 focus:ring-primary rounded"
      >
        {children}
      </a>
    );
  },
  p: ({ children }: { children?: React.ReactNode }) => (
    <p className="text-body-lg leading-[30px] text-on-surface mb-3 last:mb-0 max-w-[70ch]">{children}</p>
  ),
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="list-disc pl-6 mb-3 space-y-2">{children}</ul>
  ),
  ol: ({ children }: { children?: React.ReactNode }) => (
    <ol className="list-decimal pl-6 mb-3 space-y-2">{children}</ol>
  ),
  li: ({ children }: { children?: React.ReactNode }) => (
    <li className="text-body-lg leading-[30px] text-on-surface pl-1">{children}</li>
  ),
  strong: ({ children }: { children?: React.ReactNode }) => (
    <strong className="font-semibold text-on-surface">{children}</strong>
  ),
  em: ({ children }: { children?: React.ReactNode }) => (
    <em className="italic">{children}</em>
  ),
  // Render citation markers as superscript chips
  sup: ({ children }: { children?: React.ReactNode }) => {
    const text = String(children);
    if (/^\[\d+(?:,\s*\d+)*\]$/.test(text)) {
      return (
        <sup className="text-xs text-on-surface-variant bg-surface-container px-1 py-0.5 rounded ml-0.5 align-super">
          {children}
        </sup>
      );
    }
    return <sup className="text-body-lg align-super">{children}</sup>;
  },
};

export function ChatMessage({ id, role, content, createdAt, citations = [] }: ChatMessageProps) {
  const isUser = role === 'user';

  return (
    <div
      className={`flex gap-space-md ${isUser ? 'justify-end' : 'justify-start'}`}
      id={id}
      role="article"
      aria-label={isUser ? 'Pesan Anda' : 'Jawaban asisten AI'}
    >
      {!isUser && (
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shrink-0" aria-hidden="true">
          <Bot className="w-5 h-5 text-on-primary" />
        </div>
      )}
      <div
        className={`
          px-space-md py-space-sm rounded-xl max-w-[75%]
          ${isUser 
            ? 'bg-primary text-on-primary' 
            : 'bg-surface-container text-on-surface'
          }
        `}
      >
        {isUser ? (
          <p className="text-body-lg whitespace-pre-wrap">{content}</p>
        ) : (
          <div className="prose prose-sm max-w-none">
            <ReactMarkdown
              rehypePlugins={[rehypeSanitize]}
              components={markdownComponents}
            >
              {content}
            </ReactMarkdown>
            {/* Render sitasi manual dari konten - hanya jika lengkap dan tidak terpotong */}
            {!citations.length && (
              (() => {
                // Cek apakah ada sitasi yang lengkap di konten (tidak terpotong)
                // Sitasi valid: [n] atau [n, m] dengan penutup ]
                const fullCitationMatch = content.match(/\[\d+(?:,\s*\d+)*\](?!\w)/);
                return fullCitationMatch ? (
                  <sup className="text-xs text-on-surface-variant ml-1">
                    {fullCitationMatch[0]}
                  </sup>
                ) : null;
              })()
            )}
          </div>
        )}
      </div>
      {isUser && (
        <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center shrink-0" aria-hidden="true">
          <User className="w-5 h-5 text-on-surface-variant" />
        </div>
      )}
      {/* CitationList untuk data terstruktur (bukan tugas ini) */}
    </div>
  );
}