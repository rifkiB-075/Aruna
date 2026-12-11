'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  IdCard,
  MapPin,
  MessageSquare,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { ScopeNotice } from '@/components/features/ScopeNotice';
import { PiiWarning } from '@/components/features/PiiWarning';

/* -------------------------------------------------------------------------- */
/*  Konstanta                                                                 */
/* -------------------------------------------------------------------------- */

const TOTAL_STEPS = 3;

const STEP_LABELS = ['Jenis', 'Kondisi', 'Hasil'] as const;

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

const serviceOptions: ServiceOption[] = [
  { value: 'ktp-el', label: 'KTP-el', desc: 'Kartu Tanda Penduduk elektronik', icon: IdCard },
  { value: 'kk', label: 'Kartu Keluarga', desc: 'Kartu Keluarga (KK)', icon: Users },
  { value: 'akta', label: 'Akta Pencatatan Sipil', desc: 'Akta Kelahiran, Kematian, Perkawinan, Perceraian', icon: FileText },
  { value: 'pindah', label: 'Pindah / Datang', desc: 'Surat Pindah & Surat Datang', icon: MapPin },
  { value: 'ikd', label: 'Identitas Kependudukan Digital (IKD)', desc: 'Identitas digital terverifikasi', icon: BadgeCheck },
];

const documentTypes: Record<string, DocumentOption[]> = {
  'ktp-el': [
    { value: 'baru', label: 'KTP-el Baru', desc: 'Pembuatan KTP-el pertama kali' },
    { value: 'kinerja-hilang', label: 'KTP-el Hilang', desc: 'Dokumen hilang dan perlu penggantian' },
    { value: 'kinerja-rusak', label: 'KTP-el Rusak', desc: 'Dokumen rusak dan perlu penggantian' },
    { value: 'perubahan', label: 'Perubahan Data KTP-el', desc: 'Data pada dokumen perlu diubah' },
  ],
  kk: [
    { value: 'baru', label: 'KK Baru', desc: 'Pembentukan KK baru' },
    { value: 'tambah', label: 'Tambah Anggota', desc: 'Kelahiran, perkawinan, pindah masuk' },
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

/* -------------------------------------------------------------------------- */
/*  Komponen kecil                                                            */
/* -------------------------------------------------------------------------- */

type ChoiceCardProps = {
  groupName: string;
  value: string;
  selected: boolean;
  onSelect: () => void;
  label: string;
  desc?: string;
  icon?: LucideIcon;
};

/**
 * Pilihan radio native di dalam <label>: panah keyboard, Space, dan
 * pengumuman screen reader mengikuti pola radio standar tanpa
 * mengimplementasikan roving tabindex manual.
 */
function ChoiceCard({ groupName, value, selected, onSelect, label, desc, icon: Icon }: ChoiceCardProps) {
  return (
    <label
      className={`relative flex min-h-[44px] cursor-pointer flex-col rounded-xl border-2 p-space-md text-left transition-colors focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-primary ${
        selected
          ? 'border-primary bg-primary-fixed/20'
          : 'border-neutral-border hover:border-primary-hover hover:bg-surface-container'
      }`}
    >
      <input
        type="radio"
        name={groupName}
        value={value}
        checked={selected}
        onChange={onSelect}
        className="sr-only"
      />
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
    </label>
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

/**
 * Wizard ini hanya merangkum pilihan warga. Syarat, biaya, dan waktu TIDAK
 * ditampilkan sebagai fakta dari file ini: rincian wajib berasal dari
 * sumber resmi (Asisten Aruna/RAG dengan sitasi). Langkah kecamatan/
 * kelurahan dihapus karena data wilayahnya belum terverifikasi dan tidak
 * memengaruhi hasil.
 */
export default function CekKebutuhankuPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [service, setService] = useState('');
  const [documentType, setDocumentType] = useState('');

  const selectedService = serviceOptions.find((s) => s.value === service);
  const selectedDocument = documentTypes[service]?.find((d) => d.value === documentType);

  const canGoNext = (() => {
    switch (currentStep) {
      case 1: return service !== '';
      case 2: return documentType !== '';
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
  };

  const progress = (currentStep / TOTAL_STEPS) * 100;
  const chatQuestion = `Apa syarat dan alur ${selectedService?.label ?? 'layanan'} untuk ${selectedDocument?.label ?? 'kebutuhan saya'}?`;

  return (
    <div className="min-h-screen bg-page-bg">
      <div className="mx-auto max-w-5xl px-gutter py-space-xl lg:px-space-xl">
        <header className="mb-space-xl">
          <h1 className="text-headline-display-mobile font-bold text-on-surface md:text-headline-display">Cek Kebutuhanku</h1>
          <p className="mt-space-sm text-body-lg text-on-surface-variant">
            Rangkum kebutuhan Anda dalam dua pilihan, lalu tanyakan rincian bersumber ke Asisten Aruna.
          </p>
        </header>

        <ScopeNotice variant="disclaimer" title="Disclaimer">
          Halaman ini tidak menampilkan syarat, biaya, atau waktu sebagai fakta. Rincian hanya diberikan
          Asisten Aruna berdasarkan sumber resmi dengan sitasi, atau melalui kanal resmi Disdukcapil.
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
            className="sr-only grid-cols-3 gap-space-xs text-center text-label-md sm:not-sr-only sm:mt-space-sm sm:grid"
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
                    groupName="jenis-layanan"
                    value={opt.value}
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

          {/* Langkah 2: Kondisi Dokumen */}
          {currentStep === 2 && (
            <div className="space-y-space-md">
              <div>
                <h2 className="text-h2 font-semibold text-on-surface">Langkah 2 dari {TOTAL_STEPS}: Pilih Kondisi Dokumen</h2>
                <p className="mt-space-xs text-body-md text-on-surface-variant">
                  Kondisi {selectedService?.label} apa yang Anda alami?
                </p>
              </div>
              <div role="radiogroup" aria-label="Pilih kondisi dokumen" className="grid grid-cols-1 gap-space-md sm:grid-cols-2 lg:grid-cols-3">
                {(documentTypes[service] ?? []).map((opt) => (
                  <ChoiceCard
                    key={opt.value}
                    groupName="kondisi-dokumen"
                    value={opt.value}
                    selected={documentType === opt.value}
                    onSelect={() => setDocumentType(opt.value)}
                    label={opt.label}
                    desc={opt.desc}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Langkah 3: Hasil */}
          {currentStep === 3 && (
            <div className="space-y-space-md">
              <div>
                <h2 className="text-h2 font-semibold text-on-surface">Langkah {TOTAL_STEPS} dari {TOTAL_STEPS}: Hasil</h2>
                <p className="mt-space-xs text-body-md text-on-surface-variant">
                  Ringkasan pilihan Anda. Rincian syarat, biaya, dan waktu mengikuti sumber resmi.
                </p>
              </div>

              <div className="rounded-xl border border-primary-fixed-dim bg-primary-fixed/20 p-space-md">
                <h3 className="text-label-md font-semibold text-on-primary-fixed">Ringkasan Pilihan</h3>
                <dl className="mt-space-sm grid grid-cols-1 gap-space-sm text-body-md sm:grid-cols-2">
                  <SummaryItem label="Layanan" value={selectedService?.label ?? '-'} />
                  <SummaryItem label="Kondisi" value={selectedDocument?.label ?? '-'} />
                </dl>
              </div>

              <div className="rounded-xl border border-warning/30 bg-warning/10 p-space-md">
                <p className="text-body-md text-on-surface">
                  Maaf, rincian syarat, biaya, dan waktu untuk pilihan ini belum tersedia sebagai panduan
                  tertulis di halaman ini. Jangan datang hanya berdasarkan ringkasan ini — tanyakan
                  rincian bersumber ke Asisten Aruna, atau hubungi kanal resmi Disdukcapil Kota Semarang.
                </p>
              </div>

              <div className="flex flex-col gap-space-md border-t border-neutral-border pt-space-md sm:flex-row">
                <Link
                  href={`/chat?q=${encodeURIComponent(chatQuestion)}`}
                  className="inline-flex min-h-[48px] items-center justify-center gap-space-sm rounded-xl bg-primary px-space-md py-space-sm text-label-md font-semibold text-on-primary no-underline transition-colors hover:bg-primary-hover focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
                >
                  <MessageSquare className="h-5 w-5" aria-hidden="true" />
                  Tanya Asisten dengan Ringkasan Ini
                </Link>
                <Link
                  href="/konten"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-neutral-border bg-surface-container px-space-md py-space-sm text-label-md font-semibold text-on-surface no-underline transition-colors hover:bg-surface-container-high focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
                >
                  Baca Panduan Layanan
                </Link>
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

        {currentStep === 3 && (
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
