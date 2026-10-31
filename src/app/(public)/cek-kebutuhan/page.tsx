'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Check, HelpCircle } from 'lucide-react';
import { ScopeNotice } from '@/components/features/ScopeNotice';
import { PiiWarning } from '@/components/features/PiiWarning';
import { NewChatButton } from '@/components/features/NewChatButton';

const steps = [
  { id: 1, label: 'Jenis Layanan', short: 'Jenis' },
  { id: 2, label: 'Jenis Dokumen', short: 'Dokumen' },
  { id: 3, label: 'Kecamatan', short: 'Kecamatan' },
  { id: 4, label: 'Kelurahan', short: 'Kelurahan' },
  { id: 5, label: 'Alamat', short: 'Alamat' },
  { id: 6, label: 'Detail', short: 'Detail' },
];

const serviceOptions = [
  { value: 'ktp-el', label: 'KTP-el', desc: 'Kartu Tanda Penduduk Elektronik', icon: 'credit_card' },
  { value: 'kk', label: 'Kartu Keluarga', desc: 'Kartu Keluarga (KK)', icon: 'group' },
  { value: 'akta', label: 'Akta Pencatatan Sipil', desc: 'Akta Kelahiran, Kematian, Perkawinan, Perceraian', icon: 'description' },
  { value: 'pindah', label: 'Pindah / Datang', desc: 'Surat Pindah & Surat Datang', icon: 'location_on' },
  { value: 'ikd', label: 'Identitas Kependudukan Digital (IKD)', desc: 'Identitas digital terverifikasi', icon: 'badge' },
];

const documentTypes = {
  'ktp-el': [
    { value: 'baru', label: 'KTP-el Baru', desc: 'Pembuatan KTP-el pertama kali' },
    { value: 'perpanjang', label: 'Perpanjangan KTP-el', desc: 'Masa berlaku habis/akan habis' },
    { value: 'ganti', label: 'Ganti KTP-el', desc: 'Hilang, rusak, atau perubahan data' },
  ],
  'kk': [
    { value: 'baru', label: 'KK Baru', desc: 'Pembentukan KK baru' },
    { value: 'tambah', label: 'Tambah Anggota', desc: 'Kelahiran, nikah, pindah masuk' },
    { value: 'hapus', label: 'Hapus Anggota', desc: 'Kematian, pindah keluar, perceraian' },
    { value: 'ganti', label: 'Ganti KK', desc: 'Hilang, rusak, atau perubahan data' },
  ],
  'akta': [
    { value: 'kelahiran', label: 'Akta Kelahiran', desc: 'Bayi baru lahir' },
    { value: 'kematian', label: 'Akta Kematian', desc: 'Wafat' },
    { value: 'perkawinan', label: 'Akta Perkawinan', desc: 'Menikah' },
    { value: 'perceraian', label: 'Akta Perceraian', desc: 'Talak/cerai gugat' },
  ],
  'pindah': [
    { value: 'pindah', label: 'Surat Pindah', desc: 'Pindah ke kelurahan/kecamatan lain' },
    { value: 'datang', label: 'Surat Datang', desc: 'Pindah masuk ke kelurahan/kecamatan ini' },
  ],
  'ikd': [
    { value: 'aktivasi', label: 'Aktivasi IKD', desc: 'Mengaktifkan identitas digital' },
    { value: 'perbarui', label: 'Perbarui IKD', desc: 'Perubahan data identitas' },
  ],
};

const kecamatanList = [
  'Banyumanik', 'Candisari', 'Gajah Mungkur', 'Gayamsari', 'Genuk', 'Gunungpati',
  'Mijen', 'Ngaliyan', 'Pedurungan', 'Semarang Barat', 'Semarang Selatan',
  'Semarang Tengah', 'Semarang Timur', 'Semarang Utara', 'Tembalang', 'Tugu',
];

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

const requirementTemplates: Record<string, Record<string, { syarat: string[]; biaya: string; waktu: string; catatan?: string }>> = {
  'ktp-el': {
    'baru': {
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
    'perpanjang': {
      syarat: [
        'KTP-el lama (asli & fotokopi)',
        'KK asli & fotokopi',
        'Surat Pengantar RT/RW',
        'Foto 3x4 berwarna (2 lembar)',
      ],
      biaya: 'Gratis',
      waktu: '1-3 hari kerja',
    },
    'ganti': {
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
  'kk': {
    'baru': {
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
    'tambah': {
      syarat: [
        'KK asli & fotokopi',
        'KTP Ketua KK asli & fotokopi',
        'Akta Kelahiran (bayi) / Akta Perkawinan (suami/istri) / Surat Pindah (pindah masuk)',
        'Surat Pengantar RT/RW',
      ],
      biaya: 'Gratis',
      waktu: '1-3 hari kerja',
    },
    'hapus': {
      syarat: [
        'KK asli & fotokopi',
        'KTP Ketua KK asli & fotokopi',
        'Akta Kematian (wafat) / Surat Pindah (pindah keluar) / Akta Perceraian',
        'Surat Pengantar RT/RW',
      ],
      biaya: 'Gratis',
      waktu: '1-3 hari kerja',
    },
    'ganti': {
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

export default function CekKebutuhankuPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [service, setService] = useState<string>('');
  const [documentType, setDocumentType] = useState<string>('');
  const [kecamatan, setKecamatan] = useState<string>('');
  const [kelurahan, setKelurahan] = useState<string>('');
  const [alamat, setAlamat] = useState('');

  const canGoNext = () => {
    switch (currentStep) {
      case 1: return !!service;
      case 2: return !!documentType;
      case 3: return !!kecamatan;
      case 4: return !!kelurahan;
      case 5: return alamat.trim().length >= 10;
      default: return false;
    }
  };

  const handleNext = () => {
    if (canGoNext() && currentStep < 6) setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep(currentStep - 1);
  };

  const resetAll = () => {
    setCurrentStep(1);
    setService('');
    setDocumentType('');
    setKecamatan('');
    setKelurahan('');
    setAlamat('');
  };

  const getResult = () => {
    const svc = requirementTemplates[service]?.[documentType];
    if (!svc) return null;
    return svc;
  };

  const progress = (currentStep / 6) * 100;

  if (currentStep <= 6) {
    return (
      <div className="min-h-screen bg-page-bg">
        {/* Progress Bar */}
        <div className="sticky top-16 z-20 bg-surface border-b border-neutral-border lg:hidden">
          <div className="mx-auto max-w-5xl px-gutter py-space-sm">
            <div className="h-1.5 bg-neutral-border rounded-full overflow-hidden" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
            <div className="flex justify-between text-label-sm text-on-surface-variant mt-space-xs">
              {steps.map((s, i) => (
                <span key={s.id} className={i < currentStep ? 'text-primary font-semibold' : ''}>{s.short}</span>
              ))}
            </div>
          </div>
        </div>

        <main className="mx-auto max-w-5xl px-gutter py-space-xl lg:px-space-xl">
          {/* Header */}
          <div className="mb-space-xl">
            <h1 className="text-headline-display font-bold text-on-surface">Cek Kebutuhanku</h1>
            <p className="text-body-lg text-on-surface-variant mt-space-sm">
              Temukan syarat, biaya, dan waktu layanan kependudukan sesuai kebutuhan Anda
            </p>
          </div>

          {/* Scope Notice */}
          <ScopeNotice variant="disclaimer" title="Disclaimer">
            Informasi ini bersifat edukasi dan referensi. Syarat, biaya, dan waktu dapat berubah. Selalu konfirmasi ke kantor Disdukcapil Kota Semarang atau saluran resmi sebelum mengajukan.
          </ScopeNotice>

          {/* PII Warning */}
          <PiiWarning className="my-space-md" />

          {/* Desktop Progress */}
          <div className="hidden lg:block mb-space-xl">
            <div className="flex items-center gap-space-md mb-space-sm">
              {steps.map((step, i) => (
                <div key={step.id}>
                  <div className={`flex-1 h-1.5 rounded-full transition-colors ${i < currentStep - 1 ? 'bg-primary' : i === currentStep - 1 ? 'bg-primary' : 'bg-neutral-border'}`} />
                  {i < steps.length - 1 && <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center" />}
                </div>
              ))}
            </div>
            <div className="flex justify-between text-label-sm">
              {steps.map((step, i) => (
                <div key={step.id} className={`w-24 text-center ${i === currentStep - 1 ? 'text-primary font-semibold' : 'text-on-surface-variant'}`}>
                  <div className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center mb-1 transition-colors ${i < currentStep - 1 ? 'bg-primary text-on-primary' : i === currentStep - 1 ? 'bg-primary text-on-primary' : 'bg-surface-container border border-neutral-border text-on-surface-variant'}`}>
                    {i < currentStep - 1 ? <Check className="w-5 h-5" /> : <span className="font-medium">{i + 1}</span>}
                  </div>
                  <span className="block whitespace-nowrap">{step.short}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Step Content */}
          <div className="bg-surface rounded-2xl border border-neutral-border p-space-xl lg:p-space-2xl shadow-card">
            {/* Step 1: Jenis Layanan */}
            {currentStep === 1 && (
              <div className="space-y-space-md">
                <div>
                  <h2 className="text-h2 font-semibold text-on-surface">Langkah 1 dari 6: Pilih Jenis Layanan</h2>
                  <p className="text-body-md text-on-surface-variant mt-space-xs">Apa yang ingin Anda urus?</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-space-md" role="radiogroup" aria-label="Pilih jenis layanan">
                  {serviceOptions.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setService(opt.value)}
                      className={`relative p-space-md rounded-xl border-2 transition-all min-h-[140px] flex flex-col ${
                        service === opt.value
                          ? 'border-primary bg-primary-fixed/20'
                          : 'border-neutral-border hover:border-primary-hover hover:bg-surface-container'
                      }`}
                      role="radio"
                      aria-checked={service === opt.value}
                    >
                      <span className="material-symbols-outlined text-3xl mb-space-sm text-on-surface-variant" aria-hidden>{opt.icon}</span>
                      <h3 className="text-label-md font-semibold text-on-surface">{opt.label}</h3>
                      <p className="text-label-sm text-on-surface-variant mt-space-xs flex-1">{opt.desc}</p>
                      {service === opt.value && (
                        <Check className="absolute top-2 right-2 w-5 h-5 text-primary" aria-hidden />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 2: Jenis Dokumen */}
            {currentStep === 2 && (
              <div className="space-y-space-md">
                <div>
                  <h2 className="text-h2 font-semibold text-on-surface">Langkah 2 dari 6: Pilih Jenis Dokumen</h2>
                  <p className="text-body-md text-on-surface-variant mt-space-xs">Jenis {serviceOptions.find(s => s.value === service)?.label} apa yang dibutuhkan?</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md" role="radiogroup" aria-label="Pilih jenis dokumen">
                  {documentTypes[service as keyof typeof documentTypes]?.map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setDocumentType(opt.value)}
                      className={`relative p-space-md rounded-xl border-2 transition-all min-h-[100px] flex flex-col ${
                        documentType === opt.value
                          ? 'border-primary bg-primary-fixed/20'
                          : 'border-neutral-border hover:border-primary-hover hover:bg-surface-container'
                      }`}
                      role="radio"
                      aria-checked={documentType === opt.value}
                    >
                      <h3 className="text-label-md font-semibold text-on-surface">{opt.label}</h3>
                      <p className="text-label-sm text-on-surface-variant mt-space-xs flex-1">{opt.desc}</p>
                      {documentType === opt.value && (
                        <Check className="absolute top-2 right-2 w-5 h-5 text-primary" aria-hidden />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 3: Kecamatan */}
            {currentStep === 3 && (
              <div className="space-y-space-md">
                <div>
                  <h2 className="text-h2 font-semibold text-on-surface">Langkah 3 dari 6: Pilih Kecamatan</h2>
                  <p className="text-body-md text-on-surface-variant mt-space-xs">Di kecamatan mana Anda berdomisili?</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-space-sm max-h-96 overflow-y-auto" role="radiogroup" aria-label="Pilih kecamatan">
                  {kecamatanList.map((kec) => (
                    <button
                      key={kec}
                      onClick={() => { setKecamatan(kec); setKelurahan(''); }}
                      className={`p-space-md rounded-xl border-2 transition-all text-left ${
                        kecamatan === kec
                          ? 'border-primary bg-primary-fixed/20'
                          : 'border-neutral-border hover:border-primary-hover hover:bg-surface-container'
                      }`}
                      role="radio"
                      aria-checked={kecamatan === kec}
                    >
                      <span className="font-label-md text-on-surface">{kec}</span>
                      {kecamatan === kec && <Check className="absolute top-2 right-2 w-5 h-5 text-primary" aria-hidden />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 4: Kelurahan */}
            {currentStep === 4 && (
              <div className="space-y-space-md">
                <div>
                  <h2 className="text-h2 font-semibold text-on-surface">Langkah 4 dari 6: Pilih Kelurahan</h2>
                  <p className="text-body-md text-on-surface-variant mt-space-xs">Di kelurahan mana Anda berdomisili?</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-space-sm max-h-96 overflow-y-auto" role="radiogroup" aria-label="Pilih kelurahan">
                  {kelurahanByKecamatan[kecamatan]?.map((kel) => (
                    <button
                      key={kel}
                      onClick={() => setKelurahan(kel)}
                      className={`p-space-md rounded-xl border-2 transition-all text-left ${
                        kelurahan === kel
                          ? 'border-primary bg-primary-fixed/20'
                          : 'border-neutral-border hover:border-primary-hover hover:bg-surface-container'
                      }`}
                      role="radio"
                      aria-checked={kelurahan === kel}
                    >
                      <span className="font-label-md text-on-surface">{kel}</span>
                      {kelurahan === kel && <Check className="absolute top-2 right-2 w-5 h-5 text-primary" aria-hidden />}
                    </button>
                  ))}
                </div>
                {!kelurahanByKecamatan[kecamatan]?.length && (
                  <p className="text-body-md text-on-surface-variant">Tidak ada data kelurahan untuk kecamatan ini.</p>
                )}
              </div>
            )}

            {/* Step 5: Alamat */}
            {currentStep === 5 && (
              <div className="space-y-space-md">
                <div>
                  <h2 className="text-h2 font-semibold text-on-surface">Langkah 5 dari 6: Masukkan Alamat Lengkap</h2>
                  <p className="text-body-md text-on-surface-variant mt-space-xs">Alamat lengkap tempat tinggal (RT/RW, nama jalan, dll.)</p>
                </div>
                <textarea
                  value={alamat}
                  onChange={(e) => setAlamat(e.target.value)}
                  placeholder="Contoh: Jl. Pemuda No. 123, RT 03/RW 05, Kel. Jomblang, Kec. Candisari"
                  className="w-full min-h-[120px] p-space-md rounded-xl border border-neutral-border bg-surface-container-low text-on-surface placeholder-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-fixed transition-colors"
                  rows={5}
                />
                <p className="text-label-sm text-on-surface-variant">Minimal 10 karakter</p>
              </div>
            )}

            {/* Step 6: Hasil */}
            {currentStep === 6 && (
              <div className="space-y-space-md">
                <div>
                  <h2 className="text-h2 font-semibold text-on-surface">Langkah 6 dari 6: Hasil Pencarian</h2>
                  <p className="text-body-md text-on-surface-variant mt-space-xs">Berikut syarat, biaya, dan waktu untuk layanan Anda</p>
                </div>
                {(() => {
                  const result = getResult();
                  if (!result) return <p className="text-body-md text-on-surface-variant">Data tidak ditemukan.</p>;
                  return (
                    <div className="space-y-space-md">
                      <div className="bg-primary-fixed/20 border border-primary-fixed-dim rounded-xl p-space-md">
                        <h3 className="text-label-md font-semibold text-on-primary-fixed">Ringkasan Permohonan</h3>
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm mt-space-sm text-body-md">
                          <dt className="text-on-surface-variant">Layanan</dt>
                          <dd className="font-medium text-on-surface">{serviceOptions.find(s => s.value === service)?.label}</dd>
                          <dt className="text-on-surface-variant">Jenis Dokumen</dt>
                          <dd className="font-medium text-on-surface">{documentTypes[service as keyof typeof documentTypes]?.find(d => d.value === documentType)?.label}</dd>
                          <dt className="text-on-surface-variant">Kecamatan</dt>
                          <dd className="font-medium text-on-surface">{kecamatan}</dd>
                          <dt className="text-on-surface-variant">Kelurahan</dt>
                          <dd className="font-medium text-on-surface">{kelurahan}</dd>
                          <dt className="text-on-surface-variant">Alamat</dt>
                          <dd className="font-medium text-on-surface sm:col-span-2">{alamat}</dd>
                        </dl>
                      </div>

                      <div className="bg-surface-container rounded-xl border border-neutral-border p-space-md">
                        <h3 className="text-label-md font-semibold text-on-surface flex items-center gap-space-sm">
                          <HelpCircle className="w-5 h-5 text-primary" aria-hidden />
                          Syarat Dokumen
                        </h3>
                        <ul className="mt-space-sm space-y-space-xs list-disc pl-5 text-body-md text-on-surface">
                          {result.syarat.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
                        <div className="bg-success/10 border border-success/30 rounded-xl p-space-md">
                          <h3 className="text-label-md font-semibold text-success flex items-center gap-space-sm">
                            <span className="material-symbols-outlined text-[20px]">attach_money</span>
                            Biaya
                          </h3>
                          <p className="text-h3 font-bold text-on-surface mt-space-sm">{result.biaya}</p>
                        </div>
                        <div className="bg-info/10 border border-info/30 rounded-xl p-space-md">
                          <h3 className="text-label-md font-semibold text-info flex items-center gap-space-sm">
                            <span className="material-symbols-outlined text-[20px]">schedule</span>
                            Waktu Proses
                          </h3>
                          <p className="text-h3 font-bold text-on-surface mt-space-sm">{result.waktu}</p>
                        </div>
                      </div>

                      {result.catatan && (
                        <ScopeNotice variant="warning" title="Catatan Penting">
                          {result.catatan}
                        </ScopeNotice>
                      )}

                      <div className="flex flex-col sm:flex-row gap-space-md pt-space-md border-t border-neutral-border">
                        <NewChatButton />
                        <button
                          onClick={resetAll}
                          className="min-h-[48px] px-space-md py-space-sm bg-surface-container border border-neutral-border text-on-surface hover:bg-surface-container-high rounded-xl font-label-md text-label-md transition-colors"
                        >
                          Mulai Ulang
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex justify-between mt-space-xl pt-space-lg border-t border-neutral-border">
              <button
                onClick={handleBack}
                disabled={currentStep === 1}
                className="min-h-[48px] px-space-md py-space-sm bg-surface-container border border-neutral-border text-on-surface hover:bg-surface-container-high rounded-xl font-label-md text-label-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-space-sm"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden />
                <span>Kembali</span>
              </button>
              {currentStep < 6 ? (
                <button
                  onClick={handleNext}
                  disabled={!canGoNext()}
                  className="min-h-[48px] px-space-md py-space-sm bg-primary text-on-primary hover:bg-primary-hover rounded-xl font-label-md text-label-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-space-sm"
                >
                  <span>Lanjut</span>
                  <ChevronRight className="w-5 h-5" aria-hidden />
                </button>
              ) : null}
            </div>
          </div>

          {/* Mobile Progress */}
          <div className="lg:hidden mt-space-md">
            <div className="h-1.5 bg-neutral-border rounded-full overflow-hidden" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
            </div>
            <div className="flex justify-between text-label-sm text-on-surface-variant mt-space-xs">
              {steps.map((s, i) => (
                <span key={s.id} className={i < currentStep ? 'text-primary font-semibold' : ''}>{s.short}</span>
              ))}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return null;
}
