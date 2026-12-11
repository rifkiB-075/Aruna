'use client';

import { useState } from 'react';
import { Search, Shield, AlertCircle, CheckCircle, XCircle, Info, ChevronRight } from 'lucide-react';
import { ScopeNotice } from '@/components/features/ScopeNotice';
import { PiiWarning } from '@/components/features/PiiWarning';
import { NewChatButton } from '@/components/features/NewChatButton';

const hoaksData = [
  {
    id: 1,
    kategori: 'KTP-el',
    judul: 'KTP-el bisa dibuat via WhatsApp tanpa datang ke kantor',
    status: 'HOAKS',
    penjelasan: 'Waspadai penawaran pembuatan KTP-el lewat WhatsApp perorangan. Perekaman biometrik mengikuti ketentuan resmi — konfirmasi kanal resminya terlebih dahulu sebelum datang atau mengirim data apa pun.',
    sumber: 'Peraturan Menteri Dalam Negeri No. 72 Tahun 2022',
    tags: ['KTP-el', 'Biometrik', 'Wajib Datang'],
  },
  {
    id: 2,
    kategori: 'KK',
    judul: 'KK bisa ditambah anggota lewat aplikasi tanpa syarat',
    status: 'HOAKS',
    penjelasan: 'Penambahan anggota KK memerlukan dokumen pendukung: Akta Kelahiran (bayi), Akta Perkawinan (suami/istri), atau Surat Pindah (pindah masuk). Harus datang ke kantor.',
    sumber: 'Undang-Undang No. 24 Tahun 2013 Pasal 44',
    tags: ['KK', 'Tambah Anggota', 'Dokumen Wajib'],
  },
  {
    id: 3,
    kategori: 'Akta',
    judul: 'Akta Kelahiran bisa dibuat online sepenuhnya',
    status: 'HOAKS',
    penjelasan: 'Pelaporan kelahiran lewat Sidnok (online) hanya pendaftaran. Pengambilan Akta Kelahiran wajib datang ke kantor Disdukcapil dengan membawa bayi untuk verifikasi.',
    sumber: 'Peraturan Pemerintah No. 29 Tahun 2019',
    tags: ['Akta Kelahiran', 'Sidnok', 'Verifikasi'],
  },
  {
    id: 4,
    kategori: 'Biaya',
    judul: 'Semua layanan Disdukcapil berbayar mahal',
    status: 'HOAKS',
    penjelasan: 'Biaya resmi mengikuti peraturan yang berlaku. Untuk layanan tertentu dapat dikenai retribusi daerah sesuai peraturan yang dirujuk. Jangan membayar pungutan tanpa dasar resmi — periksa ketentuan resminya terlebih dahulu.',
    sumber: 'Peraturan Daerah Kota Semarang No. 5 Tahun 2021',
    tags: ['Gratis', 'Retribusi', 'Biaya Resmi'],
  },
  {
    id: 5,
    kategori: 'Pindah',
    judul: 'Surat Pindah tidak perlu dikeluarkan jika pindah dalam kota yang sama',
    status: 'HOAKS',
    penjelasan: 'Setiap perpindahan domisili (antar kelurahan/kecamatan) wajib Surat Pindah dari kelurahan asal. Tanpa Surat Pindah, tidak bisa buat KK/KTP di domisili baru.',
    sumber: 'Peraturan Menteri Dalam Negeri No. 72 Tahun 2022 Pasal 35',
    tags: ['Surat Pindah', 'Wajib', 'Domisili Baru'],
  },
  {
    id: 6,
    kategori: 'IKD',
    judul: 'IKD (Identitas Kependudukan Digital) menggantikan KTP fisik',
    status: 'BERSYARAT',
    penjelasan: 'IKD adalah identitas digital terverifikasi untuk akses layanan digital. KTP fisik tetap wajib dimiliki & dibawa untuk transaksi fisik/verifikasi di lapangan.',
    sumber: 'Peraturan Presiden No. 82 Tahun 2022',
    tags: ['IKD', 'Digital', 'KTP Fisik Tetap Wajib'],
  },
  {
    id: 7,
    kategori: 'Umum',
    judul: 'Staf Disdukcapil minta OTP/NIK lewat telepon/WA',
    status: 'HOAKS',
    penjelasan: 'Staf Disdukcapil KOTA SEMARANG TIDAK PERNAH minta NIK, No. KK, No. Akta, OTP, atau data sensitif lewat telepon, WhatsApp, atau chat. Ini penipuan.',
    sumber: 'Kebijakan Keamanan Data Disdukcapil Kota Semarang',
    tags: ['Penipuan', 'Keamanan Data', 'Jangan Beri Data'],
  },
  {
    id: 8,
    kategori: 'Umum',
    judul: 'Layanan kependudukan bisa diurus via calo/oknum dengan biaya "cepat"',
    status: 'HOAKS',
    penjelasan: 'Tidak ada jalur "cepat" resmi. Semua layanan melalui antrian standar (Sidnok/datang langsung). Menggunakan calo berisiko data dicuri & dokumen tidak sah.',
    sumber: 'Undang-Undang No. 24 Tahun 2013 & Peraturan Menteri Dalam Negeri No. 72 Tahun 2022',
    tags: ['Calo', 'Ilegal', 'Antrian Standar'],
  },
];

const kategoriList = ['Semua', 'KTP-el', 'KK', 'Akta', 'Biaya', 'Pindah', 'IKD', 'Umum'];

export default function CekHoaksPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKategori, setSelectedKategori] = useState('Semua');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const filteredHoaks = hoaksData.filter((item) => {
    const matchesSearch = item.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.penjelasan.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesKategori = selectedKategori === 'Semua' || item.kategori === selectedKategori;
    return matchesSearch && matchesKategori;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'HOAKS': return 'bg-danger/10 border-danger/30 text-danger';
      case 'BERSYARAT': return 'bg-warning/10 border-warning/30 text-on-surface';
      case 'BENAR': return 'bg-success/10 border-success/30 text-success';
      default: return 'bg-neutral-border text-on-surface-variant';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'HOAKS': return <XCircle className="w-5 h-5" />;
      case 'BERSYARAT': return <AlertCircle className="w-5 h-5" />;
      case 'BENAR': return <CheckCircle className="w-5 h-5" />;
      default: return <Info className="w-5 h-5" />;
    }
  };

  return (
    <div className="min-h-screen bg-page-bg">
      <div className="mx-auto max-w-5xl px-gutter py-space-xl lg:px-space-xl">
        {/* Header */}
        <div className="mb-space-xl">
          <h1 className="text-headline-display font-bold text-on-surface">Cek Hoaks</h1>
          <p className="text-body-lg text-on-surface-variant mt-space-sm">
            Verifikasi informasi layanan kependudukan. Jangan tertipu hoaks & calo ilegal.
          </p>
        </div>

        {/* Scope Notice */}
        <ScopeNotice variant="disclaimer" title="Catatan">
          Berikut isu yang beredar beserta penjelasan menurut rujukan yang disebutkan pada tiap item.
          Ketentuan dapat berubah — konfirmasi ke kanal resmi sebelum bertindak. Untuk memeriksa klaim
          baru, gunakan{' '}
          <a href="/hoaks" className="font-semibold text-primary underline">Verifikasi Klaim</a>{' '}
          atau tanyakan ke Asisten Aruna.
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
              placeholder="Cari hoaks... (contoh: KTP, biaya, calo, OTP)"
              className="w-full pl-12 pr-space-md py-space-md rounded-xl border border-neutral-border bg-surface-container-low text-on-surface placeholder-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-fixed transition-colors"
              aria-label="Cari hoaks"
            />
          </div>
          <div className="flex flex-wrap gap-space-sm" role="group" aria-label="Filter kategori">
            {kategoriList.map((kat) => (
              <button
                key={kat}
                onClick={() => { setSelectedKategori(kat); setExpandedId(null); }}
                className={`inline-flex min-h-touch items-center justify-center rounded-xl px-space-md py-space-sm text-label-md transition-colors ${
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
        </div>

        {/* Results */}
        <h2 className="sr-only">Daftar isu</h2>
        <div className="space-y-space-md" aria-label="Daftar hoaks">
          {filteredHoaks.length === 0 ? (
            <div className="text-center py-space-3xl bg-surface rounded-2xl border border-neutral-border">
              <Shield className="w-16 h-16 mx-auto text-on-surface-variant/50 mb-space-md" aria-hidden />
              <h2 className="text-h2 font-semibold text-on-surface">Tidak ada hoaks ditemukan</h2>
              <p className="text-body-md text-on-surface-variant mt-space-sm">
                Coba kata kunci lain atau pilih kategori &quot;Semua&quot;
              </p>
            </div>
          ) : (
            filteredHoaks.map((item) => (
              <article
                key={item.id}
                className="bg-surface rounded-2xl border border-neutral-border overflow-hidden shadow-card transition-shadow hover:shadow-card-hover"
              >
                <div className="p-space-lg">
                  <div className="flex items-start gap-space-md">
                    <div className={`flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center ${getStatusColor(item.status)}`}>
                      {getStatusIcon(item.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-space-sm mb-space-xs">
                        <span className="px-space-sm py-space-xs rounded-full bg-primary-fixed/50 text-primary text-label-md font-medium">
                          {item.kategori}
                        </span>
                        <span className={`px-space-sm py-space-xs rounded-full text-label-md font-medium ${getStatusColor(item.status)}`}>
                          {item.status}
                        </span>
                      </div>
                      <h3 className="text-h3 font-semibold text-on-surface line-clamp-2">{item.judul}</h3>
                    </div>
                    <button
                      onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                      className="flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
                      aria-expanded={expandedId === item.id}
                      aria-controls={`hoaks-detail-${item.id}`}
                      aria-label={`${expandedId === item.id ? 'Tutup' : 'Buka'} detail: ${item.judul}`}
                    >
                      <ChevronRight className={`w-5 h-5 transition-transform ${expandedId === item.id ? 'rotate-90' : ''}`} aria-hidden />
                    </button>
                  </div>
                </div>

                {/* Expanded Detail */}
                <div
                  id={`hoaks-detail-${item.id}`}
                  className={`border-t border-neutral-border bg-surface-container/50 overflow-hidden transition-all duration-300 ${expandedId === item.id ? 'max-h-[32rem] overflow-y-auto opacity-100' : 'max-h-0 opacity-0'}`}
                  role="region"
                  aria-label={`Detail ${item.judul}`}
                >
                  <div className="p-space-lg space-y-space-md">
                    <div>
                      <h4 className="text-label-md font-semibold text-on-surface flex items-center gap-space-sm">
                        <Info className="w-5 h-5 text-primary" aria-hidden />
                        Penjelasan
                      </h4>
                      <p className="text-body-md text-on-surface-variant mt-space-sm whitespace-pre-line">{item.penjelasan}</p>
                    </div>
                    <div className="bg-surface rounded-xl p-space-md border border-neutral-border">
                      <h4 className="text-label-md font-semibold text-on-surface flex items-center gap-space-sm">
                        <Shield className="w-5 h-5 text-primary" aria-hidden />
                        Sumber Resmi
                      </h4>
                      <p className="text-body-md text-on-surface-variant mt-space-sm">{item.sumber}</p>
                    </div>
                    <div className="flex flex-wrap gap-space-sm">
                      {item.tags.map((tag) => (
                        <span key={tag} className="px-space-sm py-space-xs rounded-full bg-primary-fixed/30 text-primary text-label-md">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {/* CTA */}
        <div className="mt-space-xl bg-primary-fixed/20 border border-primary-fixed-dim rounded-2xl p-space-xl text-center">
          <h3 className="text-h2 font-semibold text-on-primary-fixed">Masih ragu? Tanya Asisten Aruna</h3>
          <p className="text-body-md text-on-primary-fixed mt-space-sm max-w-2xl mx-auto">
            Ketika tidak yakin dengan informasi yang beredar, tanyakan langsung ke asisten kami.
            Data Anda aman & tidak disimpan.
          </p>
          <div className="mt-space-lg flex flex-wrap items-center justify-center gap-space-md">
            <NewChatButton />
            <a
              href="/hoaks"
              className="inline-flex min-h-touch items-center rounded-xl border border-primary bg-surface px-space-md py-space-sm font-semibold text-primary no-underline hover:bg-surface-container focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
            >
              Verifikasi Klaim Baru
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
