'use client';

import { useState } from 'react';
import { Search, FileText, Video, BookOpen, Download, ChevronRight, Clock, Eye } from 'lucide-react';
import { ScopeNotice } from '@/components/features/ScopeNotice';
import { PiiWarning } from '@/components/features/PiiWarning';
import { NewChatButton } from '@/components/features/NewChatButton';

const contentData = [
  {
    id: 1,
    tipe: 'Panduan',
    judul: 'Panduan Lengkap Pembuatan KTP-el Baru',
    deskripsi: 'Langkah-langkah lengkap mulai dari persiapan dokumen, pendaftaran Sidnok, hingga pengambilan KTP-el di kantor Disdukcapil.',
    kategori: 'KTP-el',
    format: 'PDF',
    ukuran: '2.4 MB',
    halaman: 12,
    durasi: null,
    views: 15420,
    unduh: 8930,
    tags: ['KTP-el', 'Baru', 'Panduan', 'Sidnok'],
    isNew: true,
  },
  {
    id: 2,
    tipe: 'Video',
    judul: 'Cara Aktivasi IKD (Identitas Kependudukan Digital)',
    deskripsi: 'Tutorial video langkah demi langkah mengaktifkan IKD melalui aplikasi resmi. Durasi 8 menit.',
    kategori: 'IKD',
    format: 'MP4',
    ukuran: '45 MB',
    halaman: null,
    durasi: '8:32',
    views: 23100,
    unduh: 5210,
    tags: ['IKD', 'Aktivasi', 'Digital', 'Video'],
    isNew: false,
  },
  {
    id: 3,
    tipe: 'Panduan',
    judul: 'Syarat & Alur Perpanjangan KTP-el',
    deskripsi: 'Kapan harus perpanjang, dokumen apa yang dibutuhkan, dan biaya retribusi (jika ada).',
    kategori: 'KTP-el',
    format: 'PDF',
    ukuran: '1.8 MB',
    halaman: 8,
    durasi: null,
    views: 9870,
    unduh: 6540,
    tags: ['KTP-el', 'Perpanjangan', 'Syarat'],
    isNew: false,
  },
  {
    id: 4,
    tipe: 'Infografis',
    judul: 'Alur Pindah & Datang Domisili',
    deskripsi: 'Visualisasi alur lengkap surat pindah dari kelurahan asal hingga surat datang di kelurahan tujuan.',
    kategori: 'Pindah/Datang',
    format: 'PNG',
    ukuran: '890 KB',
    halaman: 1,
    durasi: null,
    views: 12300,
    unduh: 7200,
    tags: ['Pindah', 'Datang', 'Alur', 'Infografis'],
    isNew: true,
  },
  {
    id: 5,
    tipe: 'Panduan',
    judul: 'Pembuatan Kartu Keluarga (KK) Baru & Perubahan',
    deskripsi: 'Panduan lengkap pembuatan KK baru, tambah/hapus anggota, dan penggantian KK hilang/rusak.',
    kategori: 'KK',
    format: 'PDF',
    ukuran: '3.1 MB',
    halaman: 15,
    durasi: null,
    views: 18900,
    unduh: 11200,
    tags: ['KK', 'Baru', 'Tambah', 'Hapus', 'Ganti'],
    isNew: false,
  },
  {
    id: 6,
    tipe: 'Video',
    judul: 'Prosedur Pelaporan Kematian & Akta Kematian',
    deskripsi: 'Video edukasi prosedur melapor kematian, syarat dokumen, hingga penerbitan Akta Kematian. Durasi 12 menit.',
    kategori: 'Akta',
    format: 'MP4',
    ukuran: '78 MB',
    halaman: null,
    durasi: '12:15',
    views: 6750,
    unduh: 3100,
    tags: ['Kematian', 'Akta', 'Prosedur', 'Video'],
    isNew: false,
  },
  {
    id: 7,
    tipe: 'Panduan',
    judul: 'Panduan Akta Perkawinan & Perceraian',
    deskripsi: 'Syarat, dokumen, alur, dan biaya untuk pencatatan perkawinan dan perceraian di Disdukcapil.',
    kategori: 'Akta',
    format: 'PDF',
    ukuran: '2.7 MB',
    halaman: 10,
    durasi: null,
    views: 8420,
    unduh: 4890,
    tags: ['Perkawinan', 'Perceraian', 'Akta', 'Pencatatan'],
    isNew: false,
  },
  {
    id: 8,
    tipe: 'Infografis',
    judul: 'Biaya Layanan Disdukcapil Kota Semarang 2024',
    deskripsi: 'Daftar lengkap biaya retribusi layanan kependudukan sesuai Perda Kota Semarang terbaru.',
    kategori: 'Biaya',
    format: 'PNG',
    ukuran: '1.2 MB',
    halaman: 1,
    durasi: null,
    views: 21500,
    unduh: 14300,
    tags: ['Biaya', 'Retribusi', '2024', 'Infografis'],
    isNew: true,
  },
  {
    id: 9,
    tipe: 'Panduan',
    judul: 'FAQ Layanan Kependudukan Paling Sering Ditanyakan',
    deskripsi: 'Kumpulan 50+ pertanyaan jawab seputar KTP, KK, Akta, Pindah, IKD, dan layanan lainnya.',
    kategori: 'Umum',
    format: 'PDF',
    ukuran: '4.5 MB',
    halaman: 22,
    durasi: null,
    views: 31200,
    unduh: 18700,
    tags: ['FAQ', 'Umum', 'Tanya Jawab', 'Lengkap'],
    isNew: false,
  },
];

const kategoriList = ['Semua', 'KTP-el', 'KK', 'Akta', 'Pindah/Datang', 'IKD', 'Biaya', 'Umum'];
const tipeList = ['Semua', 'Panduan', 'Video', 'Infografis'];

export default function KontenPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKategori, setSelectedKategori] = useState('Semua');
  const [selectedTipe, setSelectedTipe] = useState('Semua');
  const [sortBy, setSortBy] = useState<'terbaru' | 'terpopuler' | 'terbanyak-unduh'>('terbaru');

  const filteredContent = contentData.filter((item) => {
    const matchesSearch = item.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.deskripsi.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesKategori = selectedKategori === 'Semua' || item.kategori === selectedKategori;
    const matchesTipe = selectedTipe === 'Semua' || item.tipe === selectedTipe;
    return matchesSearch && matchesKategori && matchesTipe;
  }).sort((a, b) => {
    switch (sortBy) {
      case 'terpopuler': return b.views - a.views;
      case 'terbanyak-unduh': return b.unduh - a.unduh;
      default: return 0; // terbaru - already in order
    }
  });

  const formatNumber = (n: number) => {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return n.toString();
  };

  const getTipeIcon = (tipe: string) => {
    switch (tipe) {
      case 'Panduan': return <FileText className="w-5 h-5" />;
      case 'Video': return <Video className="w-5 h-5" />;
      case 'Infografis': return <BookOpen className="w-5 h-5" />;
      default: return <FileText className="w-5 h-5" />;
    }
  };

  const getTipeColor = (tipe: string) => {
    switch (tipe) {
      case 'Panduan': return 'bg-blue-100 text-blue-700';
      case 'Video': return 'bg-purple-100 text-purple-700';
      case 'Infografis': return 'bg-green-100 text-green-700';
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
            Menampilkan <span className="font-semibold text-on-surface">{filteredContent.length}</span> dari {contentData.length} konten
          </p>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-space-md" role="list" aria-label="Daftar konten">
          {filteredContent.length === 0 ? (
            <div className="col-span-full text-center py-space-3xl bg-surface rounded-2xl border border-neutral-border">
              <FileText className="w-16 h-16 mx-auto text-on-surface-variant/50 mb-space-md" aria-hidden />
              <h2 className="text-h2 font-semibold text-on-surface">Tidak ada konten ditemukan</h2>
              <p className="text-body-md text-on-surface-variant mt-space-sm">
                Coba kata kunci lain, pilih kategori &quot;Semua&quot;, atau tipe &quot;Semua&quot;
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
                    <span className={`inline-flex items-center gap-1 px-space-sm py-space-xs rounded-full text-label-sm font-medium ${getTipeColor(item.tipe)}`}>
                      {getTipeIcon(item.tipe)}
                      <span>{item.tipe}</span>
                    </span>
                  </div>
                  {item.isNew && (
                    <span className="absolute top-space-md right-space-md px-space-sm py-space-xs rounded-full bg-secondary text-on-secondary text-label-sm font-medium">
                      Baru
                    </span>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center">
                    {getTipeIcon(item.tipe)}
                  </div>
                </div>

                {/* Content Info */}
                <div className="p-space-md flex-1 flex flex-col">
                  <div className="flex items-center gap-space-sm mb-space-xs">
                    <span className="px-space-sm py-space-xs rounded-full bg-primary-fixed/50 text-primary-fixed-dim text-label-sm font-medium">
                      {item.kategori}
                    </span>
                    {item.format && (
                      <span className="px-space-sm py-space-xs rounded-full bg-surface-container-high text-on-surface-variant text-label-sm">
                        {item.format}
                      </span>
                    )}
                  </div>
                  <h3 className="text-label-md font-semibold text-on-surface line-clamp-2 mb-space-sm flex-1">
                    {item.judul}
                  </h3>
                  <p className="text-label-sm text-on-surface-variant line-clamp-2 mb-space-md flex-1">
                    {item.deskripsi}
                  </p>

                  {/* Meta */}
                  <div className="flex flex-wrap items-center gap-space-md text-label-sm text-on-surface-variant mb-space-md">
                    {item.halaman && (
                      <span className="flex items-center gap-1">
                        <FileText className="w-4 h-4" aria-hidden />
                        {item.halaman} hal
                      </span>
                    )}
                    {item.durasi && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" aria-hidden />
                        {item.durasi}
                      </span>
                    )}
                    {item.ukuran && (
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[16px]">storage</span>
                        {item.ukuran}
                      </span>
                    )}
                    <span className="flex items-center gap-1 ml-auto">
                      <Eye className="w-4 h-4" aria-hidden />
                      {formatNumber(item.views)}
                    </span>
                    <span className="flex items-center gap-1">
                      <Download className="w-4 h-4" aria-hidden />
                      {formatNumber(item.unduh)}
                    </span>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-space-sm mb-space-md">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="px-space-sm py-space-xs rounded-full bg-neutral-border text-on-surface-variant text-label-sm">
                        {tag}
                      </span>
                    ))}
                    {item.tags.length > 3 && (
                      <span className="px-space-sm py-space-xs rounded-full bg-neutral-border text-on-surface-variant text-label-sm">
                        +{item.tags.length - 3}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-space-sm pt-space-sm border-t border-neutral-border">
                    <button className="flex-1 flex items-center justify-center gap-space-sm px-space-md py-space-sm bg-primary text-on-primary hover:bg-primary-hover rounded-xl font-label-md text-label-sm transition-colors min-h-[44px]">
                      <Download className="w-4 h-4" aria-hidden />
                      <span>Unduh</span>
                    </button>
                    <button className="flex-1 flex items-center justify-center gap-space-sm px-space-md py-space-sm bg-surface-container border border-neutral-border text-on-surface hover:bg-surface-container-high rounded-xl font-label-md text-label-sm transition-colors min-h-[44px]">
                      <ChevronRight className="w-4 h-4" aria-hidden />
                      <span>Detail</span>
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
