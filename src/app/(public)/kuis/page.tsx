'use client';

import { useState } from 'react';
import { Shield, CheckCircle, XCircle, AlertCircle, ArrowRight, RotateCcw, BookOpen, Trophy, Brain } from 'lucide-react';
import { ScopeNotice } from '@/components/features/ScopeNotice';
import { PiiWarning } from '@/components/features/PiiWarning';
import { NewChatButton } from '@/components/features/NewChatButton';
import { Button } from '@/components/ui/button';

const quizData = [
  {
    id: 1,
    pertanyaan: 'Apa kepanjangan dari NIK?',
    pilihan: [
      'Nomor Induk Kependudukan',
      'Nomor Identitas KTP',
      'Nomor Induk Keluarga',
      'Nomor Induk Kartu',
    ],
    kunci: 'A',
    penjelasan: 'NIK adalah Nomor Induk Kependudukan, berisi 16 digit angka unik untuk setiap warga negara Indonesia.',
    kategori: 'Dasar',
  },
  {
    id: 2,
    pertanyaan: 'Berapa digit NIK standar Indonesia?',
    pilihan: ['14 digit', '15 digit', '16 digit', '17 digit'],
    kunci: 'C',
    penjelasan: 'NIK terdiri dari 16 digit: 2 digit provinsi, 2 digit kab/kota, 2 digit kecamatan, 6 digit tanggal lahir + kode gender, dan 4 digit urut.',
    kategori: 'Dasar',
  },
  {
    id: 3,
    pertanyaan: 'KTP-el (KTP Elektronik) berbeda dengan KTP biasa pada fitur apa?',
    pilihan: [
      'Warna kertasnya biru',
      'Mengandung chip elektronik (IC) yang menyimpan data biometrik',
      'Ukurannya lebih besar',
      'Tidak ada tanggal kadaluarsa',
    ],
    kunci: 'B',
    penjelasan: 'KTP-el memiliki chip IC yang menyimpan data biometrik (sidik jari, foto wajah, iris mata) dan data demografis terenkripsi.',
    kategori: 'KTP-el',
  },
  {
    id: 4,
    pertanyaan: 'Siapa yang berwenang menerbitkan Akta Kelahiran?',
    pilihan: [
      'Kepala Desa/Lurah',
      'Camat',
      'Pejabat Pencatatan Sipil (PPS) di Disdukcapil',
      'Dokter yang melayani persalinan',
    ],
    kunci: 'C',
    penjelasan: 'PPS (Pejabat Pencatatan Sipil) di Disdukcapil/Kantor Catatan Sipil yang berwenang menerbitkan Akta Kelahiran.',
    kategori: 'Akta',
  },
  {
    id: 5,
    pertanyaan: 'Batas waktu melapor kelahiran bayi baru lahir?',
    pilihan: [
      'Maksimal 7 hari',
      'Maksimal 14 hari',
      'Maksimal 30 hari',
      'Maksimal 60 hari',
    ],
    kunci: 'D',
    penjelasan: 'Berdasarkan UU No. 23/2006 jo UU No. 24/2013, pelaporan kelahiran maksimal 60 hari sejak kelahiran. Diatas 60 hari perlu pengadilan.',
    kategori: 'Akta',
  },
  {
    id: 6,
    pertanyaan: 'Dokumen apa yang dibutuhkan untuk membuat KK (Kartu Keluarga) baru?',
    pilihan: [
      'Hanya KTP kepala keluarga',
      'KTP kepala keluarga + Akta Kelahiran anak + KTP istri/suami',
      'Surat nikah saja',
      'Surat keterangan dari RT/RW',
    ],
    kunci: 'B',
    penjelasan: 'Pembuatan KK baru memerlukan KTP kepala keluarga, Akta Kelahiran anak, KTP istri/suami, dan dokumen pendukung lain sesuai ketentuan.',
    kategori: 'KK',
  },
  {
    id: 7,
    pertanyaan: 'Apa itu IKD (Identitas Kependudukan Digital)?',
    pilihan: [
      'KTP versi cetak ulang',
      'Identitas digital berbasis aplikasi resmi yang terintegrasi dengan data kependudukan',
      'Kode QR di KTP',
      'Nomor telepon terdaftar di Dukcapil',
    ],
    kunci: 'B',
    penjelasan: 'IKD adalah identitas digital resmi yang diakses melalui aplikasi mobile, terintegrasi dengan database kependudukan pusat, berlaku sebagai alat identitas sah.',
    kategori: 'IKD',
  },
  {
    id: 8,
    pertanyaan: 'Prosedur pindah domisili ke kelurahan lain: langkah pertama?',
    pilihan: [
      'Langsung ke kelurahan tujuan',
      'Mengurus Surat Keterangan Pindah di kelurahan asal',
      'Membuat KTP baru',
      'Mengurus KK baru',
    ],
    kunci: 'B',
    penjelasan: 'Langkah pertama adalah mengurus Surat Keterangan Pindah (SKP) di kelurahan/desa asal, lalu ke kelurahan tujuan untuk Surat Keterangan Datang.',
    kategori: 'Pindah/Datang',
  },
  {
    id: 9,
    pertanyaan: 'Biaya retribusi layanan KTP-el baru (pertama kali) sesuai Perda Kota Semarang?',
    pilihan: [
      'Gratis',
      'Rp 25.000',
      'Rp 50.000',
      'Rp 100.000',
    ],
    kunci: 'A',
    penjelasan: 'Pembuatan KTP-el pertama kali (belum pernah punya NIK) gratis biaya retribusi sesuai peraturan perundang-undangan.',
    kategori: 'Biaya',
  },
  {
    id: 10,
    pertanyaan: 'Apa yang dimaksud "SIAK" dalam sistem kependudukan?',
    pilihan: [
      'Sistem Informasi Administrasi Kependudukan',
      'Sistem Identitas Akta Kelahiran',
      'Surat Izin Administrasi KTP',
      'Sistem Integrasi Akta Kematian',
    ],
    kunci: 'A',
    penjelasan: 'SIAK = Sistem Informasi Administrasi Kependudukan, aplikasi nasional terintegrasi untuk pencatatan dan pelayanan kependudukan.',
    kategori: 'Sistem',
  },
];

const kategoriList = ['Semua', 'Dasar', 'KTP-el', 'Akta', 'KK', 'IKD', 'Pindah/Datang', 'Biaya', 'Sistem'];

export default function KuisPage() {
  const [selectedKategori, setSelectedKategori] = useState('Semua');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [finished, setFinished] = useState(false);
  const [showResult, setShowResult] = useState(false);

  const filteredQuestions = quizData.filter(q =>
    selectedKategori === 'Semua' || q.kategori === selectedKategori
  );

  const current = filteredQuestions[currentIndex];
  const isLastQuestion = currentIndex === filteredQuestions.length - 1;
  const progress = ((currentIndex + 1) / filteredQuestions.length) * 100;

  const handleAnswer = (answer: string) => {
    if (showExplanation) return;
    if (!current) return;
    setSelectedAnswer(answer);
    setShowExplanation(true);
    setAnswers(prev => ({ ...prev, [current.id]: answer }));
    if (answer === current.kunci) {
      setScore(prev => prev + 1);
    }
  };

  const nextQuestion = () => {
    if (isLastQuestion) {
      setFinished(true);
      setShowResult(true);
    } else {
      setCurrentIndex(prev => prev + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    }
  };

  const resetQuiz = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setScore(0);
    setAnswers({});
    setFinished(false);
    setShowResult(false);
  };

  const retakeCategory = () => {
    setSelectedKategori('Semua');
    resetQuiz();
  };

  const formatPercentage = (val: number) => Math.round(val);

  const getScoreColor = (pct: number) => {
    if (pct >= 80) return 'text-success';
    if (pct >= 60) return 'text-warning';
    return 'text-error';
  };

  const getScoreBg = (pct: number) => {
    if (pct >= 80) return 'bg-success/10 border-success/30';
    if (pct >= 60) return 'bg-warning/10 border-warning/30';
    return 'bg-error/10 border-error/30';
  };

  if (filteredQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-page-bg">
        <div className="mx-auto max-w-2xl px-gutter py-space-xl lg:px-space-xl text-center">
          <Shield className="w-16 h-16 mx-auto text-on-surface-variant/50 mb-space-md" aria-hidden />
          <h1 className="text-h1 font-bold text-on-surface">Tidak ada soal untuk kategori ini</h1>
          <p className="text-body-md text-on-surface-variant mt-space-sm">
            Pilih kategori &quot;Semua&quot; atau kategori lain yang tersedia.
          </p>
        </div>
      </div>
    );
  }

  if (showResult) {
    const pct = (score / filteredQuestions.length) * 100;
    const passed = pct >= 70;

    return (
      <div className="min-h-screen bg-page-bg">
        <div className="mx-auto max-w-2xl px-gutter py-space-xl lg:px-space-xl">
          <ScopeNotice variant="info" title="Hasil Kuis Adminduk" className="mb-space-lg">
            Kuis ini bersifat edukasi &amp; tidak menyimpan identitas Anda. Hasil hanya ditampilkan di sesi ini.
          </ScopeNotice>

          <div className={`rounded-2xl border p-space-xl text-center ${getScoreBg(pct)}`}>
            <div className="w-24 h-24 mx-auto mb-space-md rounded-full flex items-center justify-center bg-primary/10">
              {passed ? (
                <Trophy className="w-12 h-12 text-primary" aria-hidden />
              ) : (
                <Brain className="w-12 h-12 text-warning" aria-hidden />
              )}
            </div>
            <h1 className="text-headline-lg font-bold text-on-surface">
              {passed ? 'Selamat! Anda Lulus' : 'Tetap Semangat!'}
            </h1>
            <p className="text-body-lg text-on-surface-variant mt-space-sm">
              Skor: <span className={`font-bold text-h1 ${getScoreColor(pct)}`}>{score}/{filteredQuestions.length}</span> ({formatPercentage(pct)}%)
            </p>
            <p className="text-body-md text-on-surface-variant mt-space-md max-w-md mx-auto">
              {passed
                ? 'Pemahaman Anda tentang administrasi kependudukan sudah baik. Terus tingkatkan wawasan Anda!'
                : 'Beberapa jawaban masih belum tepat. Silakan baca panduan di Pusat Konten lalu coba lagi.'}
            </p>
          </div>

          <div className="mt-space-lg space-y-space-md">
            <Button onClick={resetQuiz} className="w-full min-h-[48px]">
              <RotateCcw className="w-5 h-5 mr-2" aria-hidden />
              Coba Lagi Kategori Ini
            </Button>
            <Button variant="secondary" onClick={retakeCategory} className="w-full min-h-[48px]">
              <BookOpen className="w-5 h-5 mr-2" aria-hidden />
              Pilih Kategori Lain
            </Button>
            <NewChatButton className="w-full" />
          </div>

          <PiiWarning className="mt-space-xl" message="Kuis ini tidak menyimpan data pribadi Anda. Hasil hanya bersifat sementara di sesi browser." />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-page-bg">
      <div className="mx-auto max-w-2xl px-gutter py-space-xl lg:px-space-xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-space-lg">
          <div>
            <h1 className="text-headline-display font-bold text-on-surface">Kuis Adminduk</h1>
            <p className="text-body-md text-on-surface-variant mt-space-xs">
              Uji pemahaman Anda seputar administrasi kependudukan
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Shield className="w-6 h-6 text-primary" aria-hidden />
          </div>
        </div>

        {/* Scope Notice */}
        <ScopeNotice variant="info" title="Catatan" className="mb-space-md">
          Kuis edukasi ini tidak mencatat identitas Anda. Jawaban hanya untuk pengukuran pemahaman pribadi.
        </ScopeNotice>

        {/* PII Warning */}
        <PiiWarning className="mb-space-lg" message="Jawaban kuis tidak disimpan ke server. Data hanya bersifat lokal di browser Anda." />

        {/* Category Filter */}
        <div className="bg-surface rounded-2xl border border-neutral-border p-space-md shadow-card mb-space-lg">
          <span id="kategori-filter-label" className="mb-space-sm block text-label-md font-medium text-on-surface">
            Filter Kategori:
          </span>
          <div className="flex flex-wrap gap-space-sm" role="group" aria-labelledby="kategori-filter-label">
            {kategoriList.map((kat) => (
              <button
                key={kat}
                onClick={() => { setSelectedKategori(kat); setCurrentIndex(0); setSelectedAnswer(null); setShowExplanation(false); setScore(0); setShowResult(false); }}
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

        {/* Progress */}
        <div className="mb-space-lg">
          <div className="flex items-center justify-between mb-space-sm">
            <span className="text-label-md font-medium text-on-surface">
              Soal {currentIndex + 1} dari {filteredQuestions.length}
            </span>
            <span className="text-label-md font-medium text-on-surface-variant">
              {formatPercentage(progress)}% selesai
            </span>
          </div>
          <div className="h-2 bg-surface-container rounded-full overflow-hidden" role="progressbar" aria-valuenow={formatPercentage(progress)} aria-valuemin={0} aria-valuemax={100}>
            <div
              className="h-full bg-primary transition-all duration-normal ease-decelerate"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        {current && (
          <div className="bg-surface rounded-2xl border border-neutral-border shadow-card overflow-hidden mb-space-lg">
            <div className="px-space-lg py-space-md bg-surface-container border-b border-neutral-border">
              <span className="px-space-sm py-space-xs rounded-full bg-primary-fixed/50 text-primary-fixed-dim text-label-md font-medium">
                {current.kategori}
              </span>
            </div>
            <div className="p-space-lg">
              <h2 className="text-h2 font-semibold text-on-surface mb-space-lg">{current.pertanyaan}</h2>

              <ul className="space-y-space-sm" role="radiogroup" aria-label="Pilihan jawaban">
                {current.pilihan.map((opt, i) => {
                  const letter = String.fromCharCode(65 + i);
                  const isSelected = selectedAnswer === letter;
                  const isCorrect = letter === current.kunci;
                  let cardClass = 'w-full rounded-xl border-2 p-space-md text-left transition-all min-h-[48px] flex items-center gap-space-sm';

                  if (!showExplanation) {
                    cardClass += isSelected
                      ? ' border-primary bg-primary/5'
                      : ' border-neutral-border hover:border-primary/50 hover:bg-primary/5';
                  } else if (isCorrect) {
                    cardClass += ' border-success bg-success/5';
                  } else if (isSelected) {
                    cardClass += ' border-error bg-error/5';
                  } else {
                    cardClass += ' border-neutral-border bg-surface-container/50';
                  }

                  return (
                    <li key={i}>
                      <button
                        onClick={() => !showExplanation && handleAnswer(letter)}
                        disabled={showExplanation}
                        className={cardClass}
                        role="radio"
                        aria-checked={isSelected}
                        aria-disabled={showExplanation}
                      >
                        <span className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-label-md flex-shrink-0 ${
                          !showExplanation
                            ? isSelected ? 'bg-primary text-on-primary' : 'bg-surface-container border border-neutral-border text-on-surface'
                            : isCorrect ? 'bg-success text-on-success'
                            : isSelected ? 'bg-error text-on-error'
                            : 'bg-surface-container border border-neutral-border text-on-surface-variant'
                        }`}>
                          {letter}
                        </span>
                        <span className="text-body-md text-on-surface flex-1">{opt}</span>
                        {showExplanation && isCorrect && <CheckCircle className="w-5 h-5 text-success flex-shrink-0" aria-hidden />}
                        {showExplanation && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-error flex-shrink-0" aria-hidden />}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {showExplanation && (
                <div className="mt-space-lg p-space-md rounded-xl bg-primary/5 border border-primary/20">
                  <div className="flex items-start gap-space-sm">
                    <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" aria-hidden />
                    <div className="min-w-0 break-words">
                      <p className="font-semibold text-on-surface">
                        {selectedAnswer === current.kunci ? '✓ Benar!' : '✗ Jawaban yang benar: ' + current.kunci}
                      </p>
                      <p className="mt-space-sm text-body-md text-on-surface-variant">{current.penjelasan}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Navigation */}
        {showExplanation && (
          <div className="flex gap-space-sm">
            <Button
              onClick={nextQuestion}
              className="flex-1 min-h-[48px] text-label-md px-space-md py-space-sm"
            >
              {isLastQuestion ? 'Lihat Hasil' : 'Soal Berikutnya'}
              <ArrowRight className="w-5 h-5 ml-2" aria-hidden />
            </Button>
          </div>
        )}

        {/* Current Score (during quiz) */}
        {!showExplanation && !showResult && (
          <div className="text-center text-label-md text-on-surface-variant">
            Skor sementara: <span className="font-semibold text-on-surface">{score}</span>
          </div>
        )}
      </div>
    </div>
  );
}