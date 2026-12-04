'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  CreditCard, 
  FileText, 
  AlertTriangle, 
  Wrench, 
  Edit3, 
  CheckCircle, 
  ArrowLeft,
  Printer,
  Info,
  ArrowRight,
  ClipboardList
} from 'lucide-react';

type ServiceType = 'ktp' | null;
type Scenario = 'baru' | 'hilang' | 'rusak' | 'perubahan' | null;

interface Checklist {
  service: string;
  scenario: string;
  items: string[];
  steps: string[];
}

const CHECKLISTS: Record<string, Checklist> = {
  'ktp-baru': {
    service: 'KTP Elektronik',
    scenario: 'Membuat KTP-el baru (pertama kali, usia 17 tahun)',
    items: [
      'Kartu Keluarga (KK) asli',
      'Akta Kelahiran asli',
      'Surat Keterangan dari RT/RW (jika diperlukan daerah setempat)',
      'Fotokopi dokumen pendukung (jika diminta)',
    ],
    steps: [
      'Datang ke Disdukcapil Kota Semarang dengan membawa berkas di atas',
      'Isi formulir permohonan KTP-el',
      'Foto dan rekam sidik jari',
      'Tunggu proses cetak (biasanya selesai hari itu atau beberapa hari kerja)',
      'Ambil KTP-el yang sudah jadi',
    ],
  },
  'ktp-hilang': {
    service: 'KTP Elektronik',
    scenario: 'KTP-el hilang',
    items: [
      'Kartu Keluarga (KK) asli',
      'Surat Keterangan Kehilangan dari Kepolisian',
      'Fotokopi KTP-el lama (jika masih ada salinan)',
    ],
    steps: [
      'Buat Surat Keterangan Kehilangan di kantor polisi terdekat',
      'Datang ke Disdukcapil Kota Semarang dengan membawa berkas',
      'Isi formulir permohonan penggantian KTP-el',
      'Foto dan rekam sidik jari ulang',
      'Tunggu proses cetak',
      'Ambil KTP-el pengganti',
    ],
  },
  'ktp-rusak': {
    service: 'KTP Elektronik',
    scenario: 'KTP-el rusak (tidak terbaca chip/fisik rusak)',
    items: [
      'Kartu Keluarga (KK) asli',
      'KTP-el lama yang rusak (bawa untuk ditunjukkan)',
      'Fotokopi KTP-el lama (jika masih terbaca sebagian)',
    ],
    steps: [
      'Datang ke Disdukcapil Kota Semarang dengan membawa KTP lama yang rusak',
      'Isi formulir permohonan penggantian KTP-el',
      'Foto dan rekam sidik jari ulang (jika diperlukan)',
      'Serahkan KTP-el rusak kepada petugas',
      'Tunggu proses cetak',
      'Ambil KTP-el baru',
    ],
  },
  'ktp-perubahan': {
    service: 'KTP Elektronik',
    scenario: 'Perubahan data (pindah alamat, ganti status perkawinan, dll.)',
    items: [
      'Kartu Keluarga (KK) asli yang sudah diperbarui',
      'KTP-el lama',
      'Dokumen pendukung perubahan (mis. Akta Perkawinan, Surat Keterangan Pindah, Akta Cerai, dll.)',
      'Fotokopi dokumen pendukung',
    ],
    steps: [
      'Perbarui Kartu Keluarga (KK) terlebih dahulu jika perubahan menyangkut data keluarga',
      'Datang ke Disdukcapil Kota Semarang dengan membawa berkas',
      'Isi formulir permohonan perubahan data KTP-el',
      'Foto dan rekam sidik jari ulang',
      'Serahkan KTP-el lama',
      'Tunggu proses cetak',
      'Ambil KTP-el baru dengan data yang sudah diperbarui',
    ],
  },
};

const scenarioConfig = {
  baru: {
    icon: FileText,
    title: 'Baru (pertama kali)',
    desc: 'Saya belum punya KTP-el, baru usia 17 tahun atau lebih',
  },
  hilang: {
    icon: AlertTriangle,
    title: 'Hilang',
    desc: 'KTP-el saya hilang dan perlu bikin baru',
  },
  rusak: {
    icon: Wrench,
    title: 'Rusak',
    desc: 'KTP-el rusak (chip tidak terbaca atau fisik rusak)',
  },
  perubahan: {
    icon: Edit3,
    title: 'Perubahan Data',
    desc: 'Pindah alamat, ganti status, atau ubah data lain',
  },
};

export default function CekKebutuhanku() {
  const [step, setStep] = useState(1);
  const [service, setService] = useState<ServiceType>(null);
  const [result, setResult] = useState<Checklist | null>(null);

  function reset() {
    setStep(1);
    setService(null);
    setResult(null);
  }

  function selectService(s: ServiceType) {
    setService(s);
    setStep(2);
  }

  function selectScenario(sc: Scenario) {
    const key = `ktp-${sc}`;
    setResult(CHECKLISTS[key] || null);
    setStep(3);
  }

  return (
    <div className="w-full max-w-5xl mx-auto px-space-md lg:px-space-xl pt-space-lg pb-space-3xl">
      {/* Hero Header */}
      <div className="w-full text-center max-w-3xl mx-auto mb-space-xl">
        <div className="inline-flex items-center gap-space-xs px-space-md py-1 rounded-full bg-primary-fixed text-on-primary-fixed-variant text-label-md mb-space-md shadow-sm">
          <ClipboardList className="w-[18px] h-[18px]" />
          <span>Wizard Persiapan Berkas</span>
        </div>
        <h1 className="text-display font-bold text-on-surface tracking-tight mb-space-xs">
          Cek Kebutuhanku
        </h1>
        <p className="text-body-md text-neutral-secondary max-w-2xl mx-auto">
          Jawab beberapa pertanyaan untuk mendapat daftar berkas dan langkah yang sesuai situasi Anda.
        </p>
      </div>

      {step === 1 && (
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-space-md">
          <div className="lg:col-span-8">
            <button
              onClick={() => selectService('ktp')}
              className="w-full bg-surface rounded-2xl p-space-lg text-left shadow-sm hover:shadow-md hover:bg-surface-container-low transition-all duration-200 group min-h-[200px] flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-space-sm">
                  <div className="w-14 h-14 rounded-xl bg-surface-container-high flex items-center justify-center text-primary">
                    <CreditCard className="w-8 h-8" />
                  </div>
                  <ArrowRight className="w-6 h-6 text-outline group-hover:text-primary group-hover:translate-x-1 transition-all" />
                </div>
                <h2 className="text-h2 text-on-surface mb-space-xs group-hover:text-primary transition-colors">
                  KTP Elektronik (KTP-el)
                </h2>
                <p className="text-body-md text-neutral-secondary">
                  Membuat, mengganti, atau memperbarui KTP-el. Pilih untuk melihat checklist berkas sesuai situasi Anda.
                </p>
              </div>
              <div className="mt-space-md text-primary text-label-md flex items-center gap-space-xs">
                <span>Mulai wizard</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </button>
          </div>
          
          <div className="lg:col-span-4 bg-surface-container rounded-2xl p-space-lg flex flex-col justify-between shadow-sm">
            <div>
              <div className="w-10 h-10 rounded-lg bg-surface-container-high flex items-center justify-center text-primary mb-space-sm">
                <Info className="w-6 h-6" />
              </div>
              <h3 className="text-h3 text-on-surface mb-space-xs font-semibold">
                Layanan Lain Segera Hadir
              </h3>
              <p className="text-body-md text-neutral-secondary">
                KK, Akta Kelahiran, Pindah domisili, dan layanan lain akan ditambahkan bertahap.
              </p>
            </div>
          </div>
        </div>
      )}

      {step === 2 && service === 'ktp' && (
        <div className="w-full space-y-space-lg">
          <div className="bg-surface rounded-2xl p-space-lg shadow-sm">
            <div className="flex items-center gap-space-sm mb-space-md">
              <div className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center text-label-md font-bold">
                2
              </div>
              <h2 className="text-h2 font-semibold text-on-surface">Situasi Anda saat ini?</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-space-md">
            {(Object.entries(scenarioConfig) as [Scenario, typeof scenarioConfig.baru][]).map(([key, config]) => {
              const Icon = config.icon;
              return (
                <button
                  key={key}
                  onClick={() => selectScenario(key)}
                  className="lg:col-span-6 bg-surface rounded-2xl p-space-lg text-left shadow-sm hover:shadow-md hover:bg-surface-container-low transition-all duration-200 group min-h-[160px] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-space-sm">
                      <div className="w-12 h-12 rounded-xl bg-surface-container-high flex items-center justify-center text-primary">
                        <Icon className="w-6 h-6" />
                      </div>
                      <ArrowRight className="w-[22px] h-[22px] text-outline group-hover:text-primary group-hover:translate-x-1 transition-all" />
                    </div>
                    <h3 className="text-h3 text-on-surface mb-space-xs group-hover:text-primary transition-colors">
                      {config.title}
                    </h3>
                    <p className="text-body-md text-neutral-secondary">
                      {config.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <Button 
            variant="secondary" 
            onClick={reset}
            className="min-h-touch inline-flex items-center gap-space-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </Button>
        </div>
      )}

      {step === 3 && result && (
        <div className="w-full space-y-space-lg">
          <div className="bg-primary-container rounded-2xl shadow-sm border border-primary p-space-lg">
            <div className="flex items-start gap-space-md">
              <div className="w-12 h-12 rounded-xl bg-primary flex items-center justify-center flex-shrink-0">
                <CreditCard className="w-6 h-6 text-on-primary" />
              </div>
              <div>
                <h2 className="text-h2 font-semibold text-on-surface mb-space-xs">{result.service}</h2>
                <p className="text-body-md text-on-surface">{result.scenario}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-md">
            <div className="lg:col-span-7 bg-surface rounded-2xl shadow-sm p-space-lg">
              <h3 className="text-h3 font-semibold text-on-surface mb-space-md">Berkas yang Perlu Dibawa</h3>
              <ul className="space-y-space-sm">
                {result.items.map((item, i) => (
                  <li key={i} className="flex gap-space-sm items-start">
                    <CheckCircle className="w-5 h-5 text-success-700 flex-shrink-0 mt-0.5" />
                    <span className="text-body-md text-on-surface">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 bg-surface rounded-2xl shadow-sm p-space-lg">
              <h3 className="text-h3 font-semibold text-on-surface mb-space-md">Langkah-langkah</h3>
              <ol className="space-y-space-sm">
                {result.steps.map((st, i) => (
                  <li key={i} className="flex gap-space-sm items-start">
                    <span className="w-6 h-6 rounded-full bg-primary-container text-primary flex items-center justify-center text-label-md font-bold flex-shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-body-md text-on-surface pt-0.5">{st}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="bg-surface-container rounded-2xl p-space-lg">
            <p className="text-h3 font-semibold text-on-surface mb-space-sm">Catatan Penting</p>
            <ul className="space-y-space-xs text-body-md text-neutral-secondary">
              <li className="flex gap-space-sm">
                <span>•</span>
                <span>Checklist ini alat bantu persiapan, bukan pengganti informasi resmi terbaru.</span>
              </li>
              <li className="flex gap-space-sm">
                <span>•</span>
                <span>Syarat dapat berubah. Konfirmasi ke Disdukcapil Kota Semarang sebelum datang.</span>
              </li>
              <li className="flex gap-space-sm">
                <span>•</span>
                <span>Portal ini hanya memberi informasi. Pengurusan dilakukan di kantor Disdukcapil atau kanal resmi.</span>
              </li>
            </ul>
          </div>

          <div className="flex flex-wrap gap-space-sm print:hidden">
            <Button
              onClick={() => window.print()}
              className="min-h-touch inline-flex items-center gap-space-sm"
            >
              <Printer className="w-4 h-4" />
              Cetak Checklist
            </Button>
            <Button 
              variant="secondary" 
              onClick={reset}
              className="min-h-touch inline-flex items-center gap-space-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Cek Kebutuhan Lain
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
