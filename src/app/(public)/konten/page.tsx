'use client';

import { useState, useEffect } from 'react';
import { Search, FileText, Video, BookOpen, Download, ChevronRight, Clock, Eye, Loader2 } from 'lucide-react';
import { ScopeNotice } from '@/components/features/ScopeNotice';
import { PiiWarning } from '@/components/features/PiiWarning';
import { NewChatButton } from '@/components/features/NewChatButton';

interface ContentItem {
  id: string;
  title: string;
  content_type: string;
  category: string | null;
  summary: string | null;
  status: string;
  created_at: string;
}

const emptyContent: ContentItem[] = [];

const kategoriList = ['Semua', 'Umum', 'KTP-el', 'KK', 'Akta', 'Pindah', 'IKD'];
const tipeList = ['Semua', 'article', 'faq'];

export default function KontenPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKategori, setSelectedKategori] = useState('Semua');
  const [selectedTipe, setSelectedTipe] = useState('Semua');
  const [sortBy, setSortBy] = useState<'terbaru' | 'terpopuler' | 'terbanyak-unduh'>('terbaru');
  const [contents, setContents] = useState<ContentItem[]>(emptyContent);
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

  const filteredContent = contents.filter((item) => {
    const matchesSearch = !searchQuery || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.summary || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesKategori = selectedKategori === 'Semua' || item.category === selectedKategori;
    const matchesTipe = selectedTipe === 'Semua' || item.content_type === selectedTipe;
    return matchesSearch && matchesKategori && matchesTipe;
  });

  const getTipeIcon = (tipe: string) => {
    switch (tipe) {
      case 'faq': return <FileText className="w-5 h-5" />;
      case 'article': return <BookOpen className="w-5 h-5" />;
      default: return <FileText className="w-5 h-5" />;
    }
  };

  const getTipeColor = (tipe: string) => {
    switch (tipe) {
      case 'faq': return 'bg-blue-100 text-blue-700';
      case 'article': return 'bg-green-100 text-green-700';
      default: return 'bg-neutral-border text-on-surface-variant';
    }
  };

  return (
    <div className="min-h-screen bg-page-bg">
      <main className="mx-auto max-w-5xl px-gutter py-space-xl lg:px-space-xl">
        {/* Header */}
        <div className="mb-space-xl">
          <h1 className="text-headline-display font-bold text-on-surface">Pusat Konten</h1>
          <p className="text-body-lg text-on-surface-variant mt-space-sm">
            Panduan, video, & infografis resmi layanan kependudukan Disdukcapil Kota Semarang.
          </p>
        </div>

        {/* Scope Notice */}
        <ScopeNotice variant="disclaimer" title="Disclaimer">
          Konten ini bersifat edukasi & referensi. Unduh file hanya dari tautan resmi.
          Konten dapat diperbarui; periksa tanggal terbit. Jangan unduh dari sumber tidak resmi.
        </ScopeNotice>

        {/* PII Warning */}
        <PiiWarning className="my-space-md" />

        {/* Search & Filter */}
        <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card mb-space-xl">
          <div className="relative mb-space-md">
            <Search className="absolute left-space-md top-1/2 -translate-y-1/2 w-5 h-5 text-on-surface-variant" aria-hidden />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari panduan, video, infografis... (contoh: KTP, perpanjangan, biaya)"
              className="w-full pl-12 pr-space-md py-space-md rounded-xl border border-neutral-border bg-surface-container-low text-on-surface placeholder-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-fixed transition-colors"
              aria-label="Cari konten"
            />
          </div>
          <div className="flex flex-wrap gap-space-sm mb-space-md" role="group" aria-label="Filter kategori">
            {kategoriList.map((kat) => (
              <button
                key={kat}
                onClick={() => { setSelectedKategori(kat); setSelectedTipe('Semua'); }}
                className={`px-space-md py-space-sm rounded-xl font-label-sm text-label-sm transition-colors whitespace-nowrap ${
                  selectedKategori === kat
                    ? 'bg-primary text-on-primary shadow-card'
                    : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                }`}
                aria-pressed={selectedKategori === kat}
              >
                {kat}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-space-sm items-center" role="group" aria-label="Filter tipe & urutkan">
            <div className="flex flex-wrap gap-space-sm">
              {tipeList.map((tipe) => (
                <button
                  key={tipe}
                  onClick={() => setSelectedTipe(tipe)}
                  className={`px-space-md py-space-sm rounded-xl font-label-sm text-label-sm transition-colors whitespace-nowrap ${
                    selectedTipe === tipe
                      ? 'bg-secondary text-on-secondary shadow-card'
                      : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                  }`}
                  aria-pressed={selectedTipe === tipe}
                >
                  {tipe}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-space-sm ml-auto">
              <label htmlFor="sort" className="text-label-sm text-on-surface-variant">Urutkan:</label>
              <select
                id="sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-space-md py-space-sm rounded-xl border border-neutral-border bg-surface text-on-surface text-label-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-fixed"
              >
                <option value="terbaru">Terbaru</option>
                <option value="terpopuler">Terpopuler</option>
                <option value="terbanyak-unduh">Terbanyak Diunduh</option>
              </select>
            </div>
          </div>
        </div>

        {/* Results Stats */}
        <div className="mb-space-md flex items-center justify-between">
          <p className="text-body-md text-on-surface-variant">
            {loading ? 'Memuat...' : `Menampilkan ${filteredContent.length} konten`}
          </p>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-space-md" role="list" aria-label="Daftar konten">
          {loading ? (
            <div className="col-span-full text-center py-space-3xl bg-surface rounded-2xl border border-neutral-border">
              <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary mb-space-md" />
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
                {/* Thumbnail / Type Badge */}
                <div className="relative aspect-video bg-surface-container">
                  <div className="absolute top-space-md left-space-md">
                    <span className={`inline-flex items-center gap-1 px-space-sm py-space-xs rounded-full text-label-sm font-medium ${getTipeColor(item.content_type)}`}>
                      {getTipeIcon(item.content_type)}
                      <span>{item.content_type}</span>
                    </span>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    {getTipeIcon(item.content_type)}
                  </div>
                </div>

                {/* Content Info */}
                <div className="p-space-md flex-1 flex flex-col">
                  <div className="flex items-center gap-space-sm mb-space-xs">
                    <span className="px-space-sm py-space-xs rounded-full bg-primary-fixed/50 text-primary-fixed-dim text-label-sm font-medium">
                      {item.category || 'Umum'}
                    </span>
                  </div>
                  <h3 className="text-label-md font-semibold text-on-surface line-clamp-2 mb-space-sm flex-1">
                    {item.title}
                  </h3>
                  <p className="text-label-sm text-on-surface-variant line-clamp-2 mb-space-md flex-1">
                    {item.summary || 'Tidak ada deskripsi'}
                  </p>

                  {/* Actions */}
                  <div className="flex gap-space-sm pt-space-sm border-t border-neutral-border">
                    <button className="flex-1 flex items-center justify-center gap-space-sm px-space-md py-space-sm bg-surface-container border border-neutral-border text-on-surface hover:bg-surface-container-high rounded-xl font-label-md text-label-sm transition-colors min-h-[44px]">
                      <ChevronRight className="w-4 h-4" aria-hidden />
                      <span>Lihat</span>
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {/* CTA */}
        <div className="mt-space-xl bg-primary-fixed/20 border border-primary-fixed-dim rounded-2xl p-space-xl text-center">
          <h3 className="text-h2 font-semibold text-on-primary-fixed">Butuh bantuan mencari informasi?</h3>
          <p className="text-body-md text-on-primary-fixed mt-space-sm max-w-2xl mx-auto">
            Tanya Asisten Aruna untuk panduan personal sesuai kebutuhan Anda.
          </p>
          <NewChatButton className="mt-space-lg" />
        </div>
      </main>
    </div>
  );
}
