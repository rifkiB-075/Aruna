'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, FileText, Video, Image as ImageIcon, ChevronRight, Loader2 } from 'lucide-react';
import { ScopeNotice } from '@/components/features/ScopeNotice';
import { PiiWarning } from '@/components/features/PiiWarning';
import { NewChatButton } from '@/components/features/NewChatButton';

type Kind = 'artikel' | 'infografik' | 'video';

interface ContentItem {
  id: string;
  title: string;
  kind: Kind;
  body: string;
  video_url: string | null;
  updated_at: string;
}

const kindLabel: Record<Kind, string> = {
  artikel: 'Artikel',
  infografik: 'Infografik',
  video: 'Video',
};

const kindColor: Record<Kind, string> = {
  artikel: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-200',
  infografik: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-200',
  video: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
};

const kindFilters: Array<'Semua' | Kind> = ['Semua', 'artikel', 'infografik', 'video'];

function KindIcon({ kind, className }: { kind: Kind; className?: string }) {
  if (kind === 'video') return <Video className={className} aria-hidden />;
  if (kind === 'infografik') return <ImageIcon className={className} aria-hidden />;
  return <FileText className={className} aria-hidden />;
}

export default function KontenPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKind, setSelectedKind] = useState<'Semua' | Kind>('Semua');
  const [newestFirst, setNewestFirst] = useState(true);
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchContent() {
      try {
        const res = await fetch('/api/educational-content');
        if (res.ok) {
          const data = await res.json();
          setContents(data.contents || []);
        }
      } catch (err) {
        console.error('Failed to fetch content:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchContent();
  }, []);

  const q = searchQuery.trim().toLowerCase();
  const filteredContent = contents
    .filter((item) => {
      const matchesSearch =
        !q || item.title.toLowerCase().includes(q) || item.body.toLowerCase().includes(q);
      const matchesKind = selectedKind === 'Semua' || item.kind === selectedKind;
      return matchesSearch && matchesKind;
    })
    .sort((a, b) => {
      const diff = new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
      return newestFirst ? diff : -diff;
    });

  return (
    <div className="bg-page-bg">
      <div className="mx-auto max-w-5xl px-gutter py-space-xl lg:px-space-xl">
        <div className="mb-space-xl">
          <h1 className="text-headline-display font-bold text-on-surface">Pusat Konten</h1>
          <p className="text-body-lg text-on-surface-variant mt-space-sm">
            Panduan, video, & infografis resmi layanan kependudukan Disdukcapil Kota Semarang.
          </p>
        </div>

        <ScopeNotice variant="disclaimer" title="Disclaimer">
          Konten ini bersifat edukasi & referensi. Konten dapat diperbarui; periksa tanggal terbit.
        </ScopeNotice>

        <PiiWarning className="my-space-md" />

        <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card mb-space-xl">
          <div className="relative mb-space-md">
            <Search className="absolute left-space-md top-1/2 -translate-y-1/2 w-5 h-5 text-on-surface-variant" aria-hidden />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari panduan, video, infografis..."
              className="w-full pl-12 pr-space-md py-space-md rounded-xl border border-neutral-border bg-surface-container-low text-on-surface placeholder-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-fixed transition-colors"
              aria-label="Cari konten"
            />
          </div>
          <div className="flex flex-wrap gap-space-sm items-center" role="group" aria-label="Filter jenis dan urutan">
            <div className="flex flex-wrap gap-space-sm">
              {kindFilters.map((k) => (
                <button
                  key={k}
                  onClick={() => setSelectedKind(k)}
                  className={`inline-flex min-h-touch items-center justify-center rounded-xl px-space-md py-space-sm text-label-md transition-colors ${
                    selectedKind === k
                      ? 'bg-primary text-on-primary shadow-card'
                      : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                  }`}
                  aria-pressed={selectedKind === k}
                >
                  {k === 'Semua' ? 'Semua' : kindLabel[k]}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-space-sm ml-auto">
              <label htmlFor="sort" className="text-label-md text-on-surface-variant">Urutkan:</label>
              <select
                id="sort"
                value={newestFirst ? 'terbaru' : 'terlama'}
                onChange={(e) => setNewestFirst(e.target.value === 'terbaru')}
                className="min-h-touch rounded-xl border border-neutral-border bg-surface px-space-md py-space-sm text-label-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-fixed"
              >
                <option value="terbaru">Terbaru</option>
                <option value="terlama">Terlama</option>
              </select>
            </div>
          </div>
        </div>

        <div className="mb-space-md">
          <p className="text-body-md text-on-surface-variant">
            {loading ? 'Memuat...' : `Menampilkan ${filteredContent.length} konten`}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-space-md" role="list" aria-label="Daftar konten">
          {loading ? (
            <div className="col-span-full text-center py-space-3xl bg-surface rounded-2xl border border-neutral-border">
              <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary mb-space-md" aria-hidden />
              <p className="text-body-md text-on-surface-variant">Memuat konten...</p>
            </div>
          ) : filteredContent.length === 0 ? (
            <div className="col-span-full text-center py-space-3xl bg-surface rounded-2xl border border-neutral-border">
              <FileText className="w-16 h-16 mx-auto text-on-surface-variant/50 mb-space-md" aria-hidden />
              <h2 className="text-h2 font-semibold text-on-surface">Belum ada konten terbit</h2>
              <p className="text-body-md text-on-surface-variant mt-space-sm">
                Konten edukasi akan ditampilkan di sini setelah disetujui reviewer.
              </p>
            </div>
          ) : (
            filteredContent.map((item) => (
              <article
                key={item.id}
                className="bg-surface rounded-2xl border border-neutral-border overflow-hidden shadow-card transition-shadow hover:shadow-card-hover flex flex-col"
                role="listitem"
              >
                <div className="relative aspect-video bg-surface-container">
                  <div className="absolute top-space-md left-space-md">
                    <span className={`inline-flex items-center gap-1 rounded-full px-space-sm py-space-xs text-label-md font-medium ${kindColor[item.kind]}`}>
                      <KindIcon kind={item.kind} className="w-4 h-4" />
                      <span>{kindLabel[item.kind]}</span>
                    </span>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center text-on-surface-variant">
                    <KindIcon kind={item.kind} className="w-10 h-10" />
                  </div>
                </div>

                <div className="p-space-md flex-1 flex flex-col">
                  <h3 className="text-label-md font-semibold text-on-surface line-clamp-2 mb-space-sm">
                    {item.title}
                  </h3>
                  <p className="mb-space-md line-clamp-3 flex-1 break-words text-body-md text-on-surface-variant">
                    {item.body}
                  </p>
                  <div className="pt-space-sm border-t border-neutral-border">
                    <Link
                      href={`/konten/${item.id}`}
                      className="flex min-h-touch w-full items-center justify-center gap-space-sm rounded-xl border border-neutral-border bg-surface-container px-space-md py-space-sm text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden />
                      <span>Lihat</span>
                    </Link>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        <div className="mt-space-xl bg-primary-fixed/20 border border-primary-fixed-dim rounded-2xl p-space-xl text-center">
          <h3 className="text-h2 font-semibold text-on-primary-fixed">Butuh bantuan mencari informasi?</h3>
          <p className="text-body-md text-on-primary-fixed mt-space-sm max-w-2xl mx-auto">
            Tanya Asisten Aruna untuk panduan personal sesuai kebutuhan Anda.
          </p>
          <NewChatButton className="mt-space-lg" />
        </div>
      </div>
    </div>
  );
}