'use client';

import { useState } from 'react';
import {
  Banknote,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  IdCard,
  ListChecks,
  MapPin,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { ScopeNotice } from '@/components/features/ScopeNotice';
import { PiiWarning } from '@/components/features/PiiWarning';
import { NewChatButton } from '@/components/features/NewChatButton';

/* -------------------------------------------------------------------------- */
/*  Konstanta                                                                 */
/* -------------------------------------------------------------------------- */

const TOTAL_STEPS = 5;

const STEP_LABELS = ['Jenis', 'Dokumen', 'Kecamatan', 'Kelurahan', 'Hasil'] as const;

const FALLBACK_TEXT =
  'Maaf, informasi untuk pilihan ini belum tersedia di sumber resmi kami. Silakan hubungi Disdukcapil Kota Semarang melalui kanal resmi.';

type ServiceOption = {
  value: string;
  label: string;
  desc: string;
  icon: LucideIcon;
};

type DocumentOption = {
  value: string;
  label: string;
  desc: string;
};

type Requirement = {
  syarat: string[];
  biaya: string;
  waktu: string;
  catatan?: string;
};

const serviceOptions: ServiceOption[] = [
  { value: 'ktp-el', label: 'KTP-el', desc: 'Kartu Tanda Penduduk Elektronik', icon: IdCard },
  { value: 'kk', label: 'Kartu Keluarga', desc: 'Kartu Keluarga (KK)', icon: Users },
  { value: 'akta', label: 'Akta Pencatatan Sipil', desc: 'Akta Kelahiran, Kematian, Perkawinan, Perceraian', icon: FileText },
  { value: 'pindah', label: 'Pindah / Datang', desc: 'Surat Pindah & Surat Datang', icon: MapPin },
  { value: 'ikd', label: 'Identitas Kependudukan Digital (IKD)', desc: 'Identitas digital terverifikasi', icon: BadgeCheck },
];

const documentTypes: Record<string, DocumentOption[]> = {
  'ktp-el': [
    { value: 'baru', label: 'KTP-el Baru', desc: 'Pembuatan KTP-el pertama kali' },
    { value: 'perpanjang', label: 'Perpanjangan KTP-el', desc: 'Masa berlaku habis/akan habis' },
    { value: 'ganti', label: 'Ganti KTP-el', desc: 'Hilang, rusak, atau perubahan data' },
  ],
  kk: [
    { value: 'baru', label: 'KK Baru', desc: 'Pembentukan KK baru' },
    { value: 'tambah', label: 'Tambah Anggota', desc: 'Kelahiran, nikah, pindah masuk' },
    { value: 'hapus', label: 'Hapus Anggota', desc: 'Kematian, pindah keluar, perceraian' },
    { value: 'ganti', label: 'Ganti KK', desc: 'Hilang, rusak, atau perubahan data' },
  ],
  akta: [
    { value: 'kelahiran', label: 'Akta Kelahiran', desc: 'Bayi baru lahir' },
    { value: 'kematian', label: 'Akta Kematian', desc: 'Wafat' },
    { value: 'perkawinan', label: 'Akta Perkawinan', desc: 'Menikah' },
    { value: 'perceraian', label: 'Akta Perceraian', desc: 'Talak/cerai gugat' },
  ],
  pindah: [
    { value: 'pindah', label: 'Surat Pindah', desc: 'Pindah ke kelurahan/kecamatan lain' },
    { value: 'datang', label: 'Surat Datang', desc: 'Pindah masuk ke kelurahan/kecamatan ini' },
  ],
  ikd: [
    { value: 'aktivasi', label: 'Aktivasi IKD', desc: 'Mengaktifkan identitas digital' },
    { value: 'perbarui', label: 'Perbarui IKD', desc: 'Perubahan data identitas' },
  ],
};

const kecamatanList = [
  'Banyumanik', 'Candisari', 'Gajah Mungkur', 'Gayamsari', 'Genuk', 'Gunungpati',
  'Mijen', 'Ngaliyan', 'Pedurungan', 'Semarang Barat', 'Semarang Selatan',
  'Semarang Tengah', 'Semarang Timur', 'Semarang Utara', 'Tembalang', 'Tugu',
];

/**
 * TODO: Data kelurahan di bawah ini belum diverifikasi terhadap sumber resmi
 * dan terdapat duplikasi lintas kecamatan. Ganti dengan data resmi
 * (idealnya dari tabel service/wilayah di database) sebelum rilis.
 */
const kelurahanByKecamatan: Record<string, string[]> = {
  'Banyumanik': ['Banyumanik', 'Gunungpati', 'Kalikuning', 'Karayu', 'Patas', 'Sendangguwo', 'Sendangmulyo', 'Sombro', 'Srondol Kulon', 'Srondol Wetan', 'Sumurboto'],
  'Candisari': ['Candisari', 'Jatingaleh', 'Jomblang', 'Kalicari', 'Karanganyar', 'Kedungmundu', 'Keputran', 'Kramas', 'Panjang Jiwo', 'Pegandon', 'Pudakpayung', 'Sembiring', 'Sidorejo Lor', 'Sidorejo Kidul', 'Sukorejo', 'Tlogosari Kulon', 'Tlogosari Wetan'],
  'Gajah Mungkur': ['Gajah Mungkur', 'Gayamdompo', 'Jatibarang', 'Jatirangga', 'Jomblang', 'Kalibanteng', 'Kalibanteng Kidul', 'Karangayu', 'Kebonharjo', 'Mintaragen', 'Ngaliyan', 'Pandean Lamper', 'Pedurungan Kidul', 'Pedurungan Lor', 'Peterongan', 'Plamongansari', 'Plamongansari Kidul', 'Plamongansari Lor', 'Pleburan', 'Pucang Gading', 'Purwodinati', 'Purwosari', 'Randusari', 'Rejomulyo', 'Sekayu', 'Sendangmulyo', 'Suryodiningratan', 'Tandang', 'Tembalang', 'Tlogosari'],
  'Gayamsari': ['Gayamsari', 'Genuk', 'Karanganyar', 'Kedungmundu', 'Kramas', 'Mugosari', 'Pajang', 'Pegandon', 'Peterongan', 'Pucang Gading', 'Sembiring', 'Sidorejo', 'Sukorejo', 'Tlogosari'],
  'Genuk': ['Bandarharjo', 'Bendosari', 'Genuk', 'Karanganyar', 'Kedungmundu', 'Kramas', 'Mugosari', 'Pajang', 'Pegandon', 'Peterongan', 'Pucang Gading', 'Sembiring', 'Sidorejo', 'Sukorejo', 'Tlogosari'],
  'Gunungpati': ['Banyumanik', 'Gunungpati', 'Kalikuning', 'Karayu', 'Patas', 'Sendangguwo', 'Sendangmulyo', 'Sombro', 'Srondol Kulon', 'Srondol Wetan', 'Sumurboto'],
  'Mijen': ['Bendoharjo', 'Bendosari', 'Bulu', 'Gemolong', 'Gunungpati', 'Kaligarang', 'Kalibanteng', 'Mijen', 'Ngijo', 'Pandean Lamper', 'Pedurungan', 'Petompon', 'Plamongansari', 'Purwodinati', 'Purwosari', 'Randusari', 'Rejomulyo', 'Rowosari', 'Sekayu', 'Sendangmulyo', 'Suryodiningratan', 'Tandang', 'Tembalang', 'Tlogosari'],
  'Ngaliyan': ['Bendoharjo', 'Bendosari', 'Bulu', 'Gemolong', 'Gunungpati', 'Kaligarang', 'Kalibanteng', 'Mijen', 'Ngaliyan', 'Ngijo', 'Pandean Lamper', 'Pedurungan', 'Petompon', 'Plamongansari', 'Purwodinati', 'Purwosari', 'Randusari', 'Rejomulyo', 'Rowosari', 'Sekayu', 'Sendangmulyo', 'Suryodiningratan', 'Tandang', 'Tembalang', 'Tlogosari'],
  'Pedurungan': ['Bendoharjo', 'Bendosari', 'Bulu', 'Gemolong', 'Gunungpati', 'Kaligarang', 'Kalibanteng', 'Mijen', 'Ngaliyan', 'Ngijo', 'Pandean Lamper', 'Pedurungan', 'Petompon', 'Plamongansari', 'Purwodinati', 'Purwosari', 'Randusari', 'Rejomulyo', 'Rowosari', 'Sekayu', 'Sendangmulyo', 'Suryodiningratan', 'Tandang', 'Tembalang', 'Tlogosari'],
  'Semarang Barat': ['Bendoharjo', 'Bendosari', 'Bulu', 'Gemolong', 'Gunungpati', 'Kaligarang', 'Kalibanteng', 'Mijen', 'Ngaliyan', 'Ngijo', 'Pandean Lamper', 'Pedurungan', 'Petompon', 'Plamongansari', 'Purwodinati', 'Purwosari', 'Randusari', 'Rejomulyo', 'Rowosari', 'Sekayu', 'Sendangmulyo', 'Suryodiningratan', 'Tandang', 'Tembalang', 'Tlogosari'],
  'Semarang Selatan': ['Bendoharjo', 'Bendosari', 'Bulu', 'Gemolong', 'Gunungpati', 'Kaligarang', 'Kalibanteng', 'Mijen', 'Ngaliyan', 'Ngijo', 'Pandean Lamper', 'Pedurungan', 'Petompon', 'Plamongansari', 'Purwodinati', 'Purwosari', 'Randusari', 'Rejomulyo', 'Rowosari', 'Sekayu', 'Sendangmulyo', 'Suryodiningratan', 'Tandang', 'Tembalang', 'Tlogosari'],
  'Semarang Tengah': ['Bendoharjo', 'Bendosari', 'Bulu', 'Gemolong', 'Gunungpati', 'Kaligarang', 'Kalibanteng', 'Mijen', 'Ngaliyan', 'Ngijo', 'Pandean Lamper', 'Pedurungan', 'Petompon', 'Plamongansari', 'Purwodinati', 'Purwosari', 'Randusari', 'Rejomulyo', 'Rowosari', 'Sekayu', 'Sendangmulyo', 'Suryodiningratan', 'Tandang', 'Tembalang', 'Tlogosari'],
  'Semarang Timur': ['Bendoharjo', 'Bendosari', 'Bulu', 'Gemolong', 'Gunungpati', 'Kaligarang', 'Kalibanteng', 'Mijen', 'Ngaliyan', 'Ngijo', 'Pandean Lamper', 'Pedurungan', 'Petompon', 'Plamongansari', 'Purwodinati', 'Purwosari', 'Randusari', 'Rejomulyo', 'Rowosari', 'Sekayu', 'Sendangmulyo', 'Suryodiningratan', 'Tandang', 'Tembalang', 'Tlogosari'],
  'Semarang Utara': ['Bendoharjo', 'Bendosari', 'Bulu', 'Gemolong', 'Gunungpati', 'Kaligarang', 'Kalibanteng', 'Mijen', 'Ngaliyan', 'Ngijo', 'Pandean Lamper', 'Pedurungan', 'Petompon', 'Plamongansari', 'Purwodinati', 'Purwosari', 'Randusari', 'Rejomulyo', 'Rowosari', 'Sekayu', 'Sendangmulyo', 'Suryodiningratan', 'Tandang', 'Tembalang', 'Tlogosari'],
  'Tembalang': ['Bendoharjo', 'Bendosari', 'Bulu', 'Gemolong', 'Gunungpati', 'Kaligarang', 'Kalibanteng', 'Mijen', 'Ngaliyan', 'Ngijo', 'Pandean Lamper', 'Pedurungan', 'Petompon', 'Plamongansari', 'Purwodinati', 'Purwosari', 'Randusari', 'Rejomulyo', 'Rowosari', 'Sekayu', 'Sendangmulyo', 'Suryodiningratan', 'Tandang', 'Tembalang', 'Tlogosari'],
  'Tugu': ['Bendoharjo', 'Bendosari', 'Bulu', 'Gemolong', 'Gunungpati', 'Kaligarang', 'Kalibanteng', 'Mijen', 'Ngaliyan', 'Ngijo', 'Pandean Lamper', 'Pedurungan', 'Petompon', 'Plamongansari', 'Purwodinati', 'Purwosari', 'Randusari', 'Rejomulyo', 'Rowosari', 'Sekayu', 'Sendangmulyo', 'Suryodiningratan', 'Tandang', 'Tembalang', 'Tlogosari'],
};

/**
 * TODO: Syarat, biaya, dan waktu seharusnya berasal dari sumber resmi (RAG)
 * dengan sitasi, bukan hardcode. Sampai pipeline RAG siap, data ini hanya
 * untuk pengembangan dan wajib diverifikasi Penyetuju sebelum rilis.
 */
const requirements: Record<string, Record<string, Requirement>> = {
  'ktp-el': {
    baru: {
      syarat: [
        'KK asli & fotokopi',
        'Akta Kelahiran asli & fotokopi',
        'Surat Keterangan Pindah (jika pindah)',
        'Surat Pengantar RT/RW',
        'Foto 3x4 berwarna (2 lembar)',
        'KTP Orang Tua/Wali (jika <17 th)',
      ],
      biaya: 'Gratis',
      waktu: '1-3 hari kerja',
    },
    perpanjang: {
      syarat: [
        'KTP-el lama (asli & fotokopi)',
        'KK asli & fotokopi',
        'Surat Pengantar RT/RW',
        'Foto 3x4 berwarna (2 lembar)',
      ],
      biaya: 'Gratis',
      waktu: '1-3 hari kerja',
    },
    ganti: {
      syarat: [
        'KTP-el lama (jika rusak, asli & fotokopi)',
        'Surat Kehilangan Polisi (jika hilang)',
        'KK asli & fotokopi',
        'Surat Pengantar RT/RW',
        'Foto 3x4 berwarna (2 lembar)',
      ],
      biaya: 'Gratis',
      waktu: '1-3 hari kerja',
    },
  },
  kk: {
    baru: {
      syarat: [
        'Surat Pengantar RT/RW',
        'KTP Ketua KK asli & fotokopi',
        'Akta Perkawinan (jika menikah)',
        'Akta Kelahiran anak (jika ada)',
        'Surat Keterangan Pindah (jika pindah)',
      ],
      biaya: 'Gratis',
      waktu: '1-3 hari kerja',
    },
    tambah: {
      syarat: [
        'KK asli & fotokopi',
        'KTP Ketua KK asli & fotokopi',
        'Akta Kelahiran (bayi) / Akta Perkawinan (suami/istri) / Surat Pindah (pindah masuk)',
        'Surat Pengantar RT/RW',
      ],
      biaya: 'Gratis',
      waktu: '1-3 hari kerja',
    },
    hapus: {
      syarat: [
        'KK asli & fotokopi',
        'KTP Ketua KK asli & fotokopi',
        'Akta Kematian (wafat) / Surat Pindah (pindah keluar) / Akta Perceraian',
        'Surat Pengantar RT/RW',
      ],
      biaya: 'Gratis',
      waktu: '1-3 hari kerja',
    },
    ganti: {
      syarat: [
        'KK lama (jika rusak, asli & fotokopi)',
        'Surat Kehilangan Polisi (jika hilang)',
        'KTP Ketua KK asli & fotokopi',
        'Surat Pengantar RT/RW',
      ],
      biaya: 'Gratis',
      waktu: '1-3 hari kerja',
    },
  },
};

/* -------------------------------------------------------------------------- */
/*  Komponen kecil                                                            */
/* -------------------------------------------------------------------------- */

type ChoiceCardProps = {
  selected: boolean;
  onSelect: () => void;
  label: string;
  desc?: string;
  icon?: LucideIcon;
};

function ChoiceCard({ selected, onSelect, label, desc, icon: Icon }: ChoiceCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`relative flex min-h-[44px] flex-col rounded-xl border-2 p-space-md text-left transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-primary ${
        selected
          ? 'border-primary bg-primary-fixed/20'
          : 'border-neutral-border hover:border-primary-hover hover:bg-surface-container'
      }`}
    >
      {Icon && (
        <Icon
          aria-hidden="true"
          strokeWidth={1.75}
          className={`mb-space-sm h-10 w-10 ${selected ? 'text-primary' : 'text-on-surface-variant'}`}
        />
      )}
      <span className="text-label-md font-semibold text-on-surface">{label}</span>
      {desc && <span className={`mt-space-xs flex-1 text-body-md text-on-surface-variant ${selected ? 'pr-space-lg' : ''}`}>{desc}</span>}
      {selected && <Check aria-hidden="true" className="absolute right-3 top-3 h-5 w-5 text-primary" />}
    </button>
  );
}

type SummaryItemProps = { label: string; value: string };

function SummaryItem({ label, value }: SummaryItemProps) {
  return (
    <>
      <dt className="text-on-surface-variant">{label}</dt>
      <dd className="font-medium text-on-surface">{value}</dd>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  Halaman                                                                   */
/* -------------------------------------------------------------------------- */

export default function CekKebutuhankuPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [service, setService] = useState('');
  const [documentType, setDocumentType] = useState('');
  const [kecamatan, setKecamatan] = useState('');
  const [kelurahan, setKelurahan] = useState('');

  const selectedService = serviceOptions.find((s) => s.value === service);
  const selectedDocument = documentTypes[service]?.find((d) => d.value === documentType);
  const kelurahanOptions = kelurahanByKecamatan[kecamatan] ?? [];
  const result = requirements[service]?.[documentType] ?? null;

  const canGoNext = (() => {
    switch (currentStep) {
      case 1: return service !== '';
      case 2: return documentType !== '';
      case 3: return kecamatan !== '';
      case 4: return kelurahan !== '';
      default: return false;
    }
  })();

  const goNext = () => {
    if (canGoNext && currentStep < TOTAL_STEPS) setCurrentStep((s) => s + 1);
  };

  const goBack = () => {
    if (currentStep > 1) setCurrentStep((s) => s - 1);
  };

  const resetAll = () => {
    setCurrentStep(1);
    setService('');
    setDocumentType('');
    setKecamatan('');
    setKelurahan('');
  };

  const progress = (currentStep / TOTAL_STEPS) * 100;

  return (
    <div className="min-h-screen bg-page-bg">
      <div className="mx-auto max-w-5xl px-gutter py-space-xl lg:px-space-xl">
        <header className="mb-space-xl">
          <h1 className="text-headline-display-mobile font-bold text-on-surface md:text-headline-display">Cek Kebutuhanku</h1>
          <p className="mt-space-sm text-body-lg text-on-surface-variant">
            Temukan syarat, biaya, dan waktu layanan kependudukan sesuai kebutuhan Anda.
          </p>
        </header>

        <ScopeNotice variant="disclaimer" title="Disclaimer">
          Informasi ini bersifat edukasi dan referensi. Syarat, biaya, dan waktu dapat berubah. Selalu konfirmasi ke kantor Disdukcapil Kota Semarang atau saluran resmi sebelum datang ke loket.
        </ScopeNotice>

        <PiiWarning className="my-space-md" />

        {/* Indikator langkah */}
        <div className="mb-space-xl">
          <p className="mb-space-sm text-label-md font-semibold text-primary sm:hidden" aria-hidden="true">
            Langkah {currentStep} dari {TOTAL_STEPS}: {STEP_LABELS[currentStep - 1]}
          </p>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-neutral-border"
            role="progressbar"
            aria-label="Progres pengisian"
            aria-valuenow={currentStep}
            aria-valuemin={1}
            aria-valuemax={TOTAL_STEPS}
            aria-valuetext={`Langkah ${currentStep} dari ${TOTAL_STEPS}`}
          >
            <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
          <ol
            aria-label="Langkah-langkah Cek Kebutuhanku"
            className="sr-only grid-cols-5 gap-space-xs text-center text-label-md sm:not-sr-only sm:mt-space-sm sm:grid"
          >
            {STEP_LABELS.map((label, i) => {
              const stepNumber = i + 1;
              const isDone = stepNumber < currentStep;
              const isCurrent = stepNumber === currentStep;
              return (
                <li
                  key={label}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={isCurrent || isDone ? 'font-semibold text-primary' : 'text-on-surface-variant'}
                >
                  <span className="block break-words leading-tight">{label}</span>
                </li>
              );
            })}
          </ol>
        </div>

        <section className="mx-auto max-w-4xl rounded-2xl border border-neutral-border bg-surface p-space-md shadow-card sm:p-space-lg lg:p-space-xl">
          {/* Langkah 1: Jenis Layanan */}
          {currentStep === 1 && (
            <div className="space-y-space-md">
              <div>
                <h2 className="text-h2 font-semibold text-on-surface">Langkah 1 dari {TOTAL_STEPS}: Pilih Jenis Layanan</h2>
                <p className="mt-space-xs text-body-md text-on-surface-variant">Apa yang ingin Anda urus?</p>
              </div>
              <div role="radiogroup" aria-label="Pilih jenis layanan" className="grid grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-3">
                {serviceOptions.map((opt) => (
                  <ChoiceCard
                    key={opt.value}
                    selected={service === opt.value}
                    onSelect={() => {
                      if (opt.value !== service) {
                        setService(opt.value);
                        setDocumentType('');
                      }
                    }}
                    label={opt.label}
                    desc={opt.desc}
                    icon={opt.icon}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Langkah 2: Jenis Dokumen */}
          {currentStep === 2 && (
            <div className="space-y-space-md">
              <div>
                <h2 className="text-h2 font-semibold text-on-surface">Langkah 2 dari {TOTAL_STEPS}: Pilih Jenis Dokumen</h2>
                <p className="mt-space-xs text-body-md text-on-surface-variant">
                  Jenis {selectedService?.label} apa yang dibutuhkan?
                </p>
              </div>
              <div role="radiogroup" aria-label="Pilih jenis dokumen" className="grid grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-3">
                {(documentTypes[service] ?? []).map((opt) => (
                  <ChoiceCard
                    key={opt.value}
                    selected={documentType === opt.value}
                    onSelect={() => setDocumentType(opt.value)}
                    label={opt.label}
                    desc={opt.desc}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Langkah 3: Kecamatan */}
          {currentStep === 3 && (
            <div className="space-y-space-md">
              <div>
                <h2 className="text-h2 font-semibold text-on-surface">Langkah 3 dari {TOTAL_STEPS}: Pilih Kecamatan</h2>
                <p className="mt-space-xs text-body-md text-on-surface-variant">Di kecamatan mana Anda berdomisili?</p>
              </div>
              <div role="radiogroup" aria-label="Pilih kecamatan" className="grid max-h-96 grid-cols-1 gap-space-md overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                {kecamatanList.map((kec) => (
                  <ChoiceCard
                    key={kec}
                    selected={kecamatan === kec}
                    onSelect={() => {
                      if (kec !== kecamatan) {
                        setKecamatan(kec);
                        setKelurahan('');
                      }
                    }}
                    label={kec}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Langkah 4: Kelurahan */}
          {currentStep === 4 && (
            <div className="space-y-space-md">
              <div>
                <h2 className="text-h2 font-semibold text-on-surface">Langkah 4 dari {TOTAL_STEPS}: Pilih Kelurahan</h2>
                <p className="mt-space-xs text-body-md text-on-surface-variant">Di kelurahan mana Anda berdomisili?</p>
              </div>
              {kelurahanOptions.length > 0 ? (
                <div role="radiogroup" aria-label="Pilih kelurahan" className="grid max-h-96 grid-cols-1 gap-space-md overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">
                  {kelurahanOptions.map((kel) => (
                    <ChoiceCard
                      key={kel}
                      selected={kelurahan === kel}
                      onSelect={() => setKelurahan(kel)}
                      label={kel}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-body-md text-on-surface-variant">Tidak ada data kelurahan untuk kecamatan ini.</p>
              )}
            </div>
          )}

          {/* Langkah 5: Hasil */}
          {currentStep === 5 && (
            <div className="space-y-space-md">
              <div>
                <h2 className="text-h2 font-semibold text-on-surface">Langkah {TOTAL_STEPS} dari {TOTAL_STEPS}: Hasil</h2>
                <p className="mt-space-xs text-body-md text-on-surface-variant">
                  Berikut syarat, biaya, dan waktu untuk pilihan Anda.
                </p>
              </div>

              <div className="rounded-xl border border-primary-fixed-dim bg-primary-fixed/20 p-space-md">
                <h3 className="text-label-md font-semibold text-on-primary-fixed">Ringkasan Pilihan</h3>
                <dl className="mt-space-sm grid grid-cols-1 gap-space-sm text-body-md sm:grid-cols-2">
                  <SummaryItem label="Layanan" value={selectedService?.label ?? '-'} />
                  <SummaryItem label="Jenis Dokumen" value={selectedDocument?.label ?? '-'} />
                  <SummaryItem label="Kecamatan" value={kecamatan || '-'} />
                  <SummaryItem label="Kelurahan" value={kelurahan || '-'} />
                </dl>
              </div>

              {result ? (
                <>
                  <div className="rounded-xl border border-neutral-border bg-surface-container p-space-md">
                    <h3 className="flex items-center gap-space-sm text-label-md font-semibold text-on-surface">
                      <ListChecks className="h-5 w-5 text-primary" aria-hidden="true" />
                      Syarat Dokumen
                    </h3>
                    <ul className="mt-space-sm list-disc space-y-space-xs pl-5 text-body-md text-on-surface">
                      {result.syarat.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 gap-space-md sm:grid-cols-2">
                    <div className="rounded-xl border border-success/30 bg-success/10 p-space-md">
                      <h3 className="flex items-center gap-space-sm text-label-md font-semibold text-success">
                        <Banknote className="h-5 w-5" aria-hidden="true" />
                        Biaya
                      </h3>
                      <p className="mt-space-sm text-h3 font-bold text-on-surface">{result.biaya}</p>
                    </div>
                    <div className="rounded-xl border border-info/30 bg-info/10 p-space-md">
                      <h3 className="flex items-center gap-space-sm text-label-md font-semibold text-info">
                        <Clock className="h-5 w-5" aria-hidden="true" />
                        Waktu Proses
                      </h3>
                      <p className="mt-space-sm text-h3 font-bold text-on-surface">{result.waktu}</p>
                    </div>
                  </div>

                  {result.catatan && (
                    <ScopeNotice variant="warning" title="Catatan Penting">
                      {result.catatan}
                    </ScopeNotice>
                  )}
                </>
              ) : (
                <div className="rounded-xl border border-warning/30 bg-warning/10 p-space-md">
                  <p className="text-body-md text-on-surface">{FALLBACK_TEXT}</p>
                </div>
              )}

              <div className="flex flex-col gap-space-md border-t border-neutral-border pt-space-md sm:flex-row">
                <NewChatButton />
                <button
                  type="button"
                  onClick={resetAll}
                  className="min-h-[48px] rounded-xl border border-neutral-border bg-surface-container px-space-md py-space-sm font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
                >
                  Mulai Ulang
                </button>
              </div>
            </div>
          )}

          {/* Navigasi */}
          {currentStep < TOTAL_STEPS && (
            <div className="mt-space-xl flex justify-between border-t border-neutral-border pt-space-lg">
              <button
                type="button"
                onClick={goBack}
                disabled={currentStep === 1}
                className="flex min-h-[48px] items-center gap-space-sm rounded-xl border border-neutral-border bg-surface-container px-space-md py-space-sm font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                <span>Kembali</span>
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={!canGoNext}
                className="flex min-h-[48px] items-center gap-space-sm rounded-xl bg-primary px-space-md py-space-sm font-label-md text-label-md text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>{currentStep === TOTAL_STEPS - 1 ? 'Lihat Hasil' : 'Lanjut'}</span>
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>

        {currentStep === 5 && (
          <div className="mt-space-xl flex justify-start">
            <button
              type="button"
              onClick={goBack}
              className="flex min-h-[48px] items-center gap-space-sm rounded-xl border border-neutral-border bg-surface-container px-space-md py-space-sm font-label-md text-label-md text-on-surface transition-colors hover:bg-surface-container-high"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              <span>Ubah Pilihan</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}