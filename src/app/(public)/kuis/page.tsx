'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Shield, CheckCircle, XCircle, AlertCircle, ArrowRight, RotateCcw, BookOpen, Trophy, Brain, Loader2 } from 'lucide-react';
import { ScopeNotice } from '@/components/features/ScopeNotice';
import { PiiWarning } from '@/components/features/PiiWarning';
import { NewChatButton } from '@/components/features/NewChatButton';
import { Button } from '@/components/ui/button';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  answer_key: string;
  explanation: string;
  quiz_id: string;
  quiz_title: string;
  source_title: string;
  source_effective_date: string | null;
}

function correctIndex(q: QuizQuestion): number {
  const byText = q.options.indexOf(q.answer_key);
  if (byText >= 0) return byText;
  if (/^[A-Za-z]$/.test(q.answer_key.trim())) {
    return q.answer_key.trim().toUpperCase().charCodeAt(0) - 65;
  }
  const numeric = Number(q.answer_key);
  if (Number.isInteger(numeric) && numeric >= 0 && numeric < q.options.length) return numeric;
  return -1;
}

export default function KuisPage() {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedKategori, setSelectedKategori] = useState<string>('Semua');
  const [pendingKategori, setPendingKategori] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [score, setScore] = useState(0);
  const [showResult, setShowResult] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/quiz');
        if (!res.ok) throw new Error('Gagal memuat');
        const data = (await res.json()) as { questions?: QuizQuestion[] };
        if (!cancelled) setQuestions(data.questions ?? []);
      } catch {
        if (!cancelled) setLoadError('Kuis belum dapat dimuat saat ini. Coba lagi nanti atau baca Panduan Layanan.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const kategoriList = useMemo(
    () => ['Semua', ...Array.from(new Set(questions.map((q) => q.quiz_title)))],
    [questions],
  );

  const filteredQuestions = useMemo(
    () => questions.filter((q) => selectedKategori === 'Semua' || q.quiz_title === selectedKategori),
    [questions, selectedKategori],
  );

  const current = filteredQuestions[currentIndex];
  const isLastQuestion = currentIndex === filteredQuestions.length - 1;
  const progress = filteredQuestions.length > 0 ? ((currentIndex + 1) / filteredQuestions.length) * 100 : 0;
  const hasProgress = currentIndex > 0 || selectedAnswer !== null;

  function applyCategory(kat: string) {
    setSelectedKategori(kat);
    setPendingKategori(null);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setScore(0);
    setShowResult(false);
  }

  function requestCategory(kat: string) {
    if (kat === selectedKategori) return;
    // Jangan hilangkan skor tanpa peringatan.
    if (hasProgress && score + currentIndex >= 0 && (currentIndex > 0 || selectedAnswer !== null)) {
      setPendingKategori(kat);
      return;
    }
    applyCategory(kat);
  }

  const handleAnswer = (index: number) => {
    if (showExplanation || !current) return;
    setSelectedAnswer(index);
    setShowExplanation(true);
    if (index === correctIndex(current)) setScore((prev) => prev + 1);
  };

  const nextQuestion = () => {
    if (isLastQuestion) {
      setShowResult(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setShowExplanation(false);
    }
  };

  const resetQuiz = () => {
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowExplanation(false);
    setScore(0);
    setShowResult(false);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-page-bg">
        <div className="mx-auto max-w-2xl px-gutter py-space-xl lg:px-space-xl text-center" role="status">
          <Loader2 className="w-8 h-8 mx-auto animate-spin text-primary mb-space-md" aria-hidden />
          <p className="text-body-md text-on-surface-variant">Memuat kuis...</p>
        </div>
      </div>
    );
  }

  if (loadError || questions.length === 0) {
    return (
      <div className="min-h-screen bg-page-bg">
        <div className="mx-auto max-w-2xl px-gutter py-space-xl lg:px-space-xl text-center">
          <Shield className="w-16 h-16 mx-auto text-on-surface-variant/50 mb-space-md" aria-hidden />
          <h1 className="text-h1 font-bold text-on-surface">Kuis belum tersedia</h1>
          <p className="text-body-md text-on-surface-variant mt-space-sm">
            {loadError ?? 'Belum ada kuis terbit yang bersumber resmi. Soal hanya ditampilkan setelah ditinjau dan disetujui admin.'}
          </p>
          <div className="mt-space-lg flex flex-wrap justify-center gap-space-md">
            <Link href="/konten" className="inline-flex min-h-touch items-center rounded-xl bg-primary px-space-md py-space-sm font-semibold text-on-primary no-underline hover:bg-primary-hover focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary">
              Baca Panduan Layanan
            </Link>
            <NewChatButton />
          </div>
        </div>
      </div>
    );
  }

  if (showResult) {
    const pct = filteredQuestions.length > 0 ? (score / filteredQuestions.length) * 100 : 0;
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
            <Button variant="secondary" onClick={() => applyCategory('Semua')} className="w-full min-h-[48px]">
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

        <ScopeNotice variant="info" title="Catatan" className="mb-space-md">
          Kuis edukasi ini tidak mencatat identitas Anda. Setiap soal berasal dari sumber resmi yang
          ditampilkan pada penjelasan jawaban.
        </ScopeNotice>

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
                onClick={() => requestCategory(kat)}
                className={`inline-flex min-h-touch min-w-touch items-center justify-center rounded-xl px-space-md py-space-sm text-label-md transition-colors ${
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
          {pendingKategori && (
            <div role="alert" className="mt-space-md rounded-xl border border-warning/40 bg-warning/10 p-space-md">
              <p className="text-body-md text-on-surface">
                Mengganti kategori akan mengulang kuis dan menghilangkan skor sementara ({score} poin).
                Lanjutkan?
              </p>
              <div className="mt-space-sm flex flex-wrap gap-space-sm">
                <Button onClick={() => applyCategory(pendingKategori)} className="min-h-touch">
                  Ya, Mulai Kategori Baru
                </Button>
                <Button variant="secondary" onClick={() => setPendingKategori(null)} className="min-h-touch">
                  Tetap di Kategori Ini
                </Button>
              </div>
            </div>
          )}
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
          <div className="h-3 bg-surface-container rounded-full overflow-hidden" role="progressbar" aria-label="Progres kuis" aria-valuenow={formatPercentage(progress)} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${formatPercentage(progress)}% selesai`}>
            <div className="h-full bg-primary transition-all duration-normal ease-decelerate" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {/* Question Card */}
        {current && (
          <div className="bg-surface rounded-2xl border border-neutral-border shadow-card overflow-hidden mb-space-lg">
            <div className="px-space-lg py-space-md bg-surface-container border-b border-neutral-border">
              <span className="px-space-sm py-space-xs rounded-full bg-primary-fixed text-primary text-label-md font-medium">
                {current.quiz_title}
              </span>
            </div>
            <div className="p-space-lg">
              <h2 className="text-h2 font-semibold text-on-surface mb-space-lg">{current.question}</h2>

              <div className="space-y-space-sm" role="radiogroup" aria-label="Pilihan jawaban">
                {current.options.map((opt, i) => {
                  const letter = String.fromCharCode(65 + i);
                  const isSelected = selectedAnswer === i;
                  const isCorrect = i === correctIndex(current);
                  let cardClass = 'w-full rounded-xl border-2 p-space-md text-left transition-all min-h-[48px] flex items-center gap-space-sm cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-primary';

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
                    <label key={i} className={cardClass}>
                      <input
                        type="radio"
                        name="jawaban-kuis"
                        value={letter}
                        checked={isSelected}
                        disabled={showExplanation}
                        onChange={() => handleAnswer(i)}
                        className="sr-only"
                      />
                      <span className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-label-md flex-shrink-0 ${
                        !showExplanation
                          ? isSelected ? 'bg-primary text-on-primary' : 'bg-surface-container border border-neutral-border text-on-surface'
                          : isCorrect ? 'bg-success text-on-success'
                          : isSelected ? 'bg-error text-on-error'
                          : 'bg-surface-container border border-neutral-border text-on-surface-variant'
                      }`} aria-hidden="true">
                        {letter}
                      </span>
                      <span className="text-body-md text-on-surface flex-1">{opt}</span>
                      {showExplanation && isCorrect && <CheckCircle className="w-5 h-5 text-success flex-shrink-0" aria-hidden />}
                      {showExplanation && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-error flex-shrink-0" aria-hidden />}
                    </label>
                  );
                })}
              </div>

              {showExplanation && (
                <div className="mt-space-lg p-space-md rounded-xl bg-primary/5 border border-primary/20" role="status">
                  <div className="flex items-start gap-space-sm">
                    <AlertCircle className="w-5 h-5 text-primary flex-shrink-0 mt-0.5" aria-hidden />
                    <div className="min-w-0 break-words">
                      <p className="font-semibold text-on-surface">
                        {selectedAnswer === correctIndex(current) ? '✓ Benar!' : `✗ Jawaban yang benar: ${String.fromCharCode(65 + correctIndex(current))}`}
                      </p>
                      <p className="mt-space-sm text-body-md text-on-surface-variant">{current.explanation}</p>
                      <p className="mt-space-sm text-body-md text-on-surface-variant">
                        Sumber: <strong className="text-on-surface">{current.source_title}</strong>
                        {current.source_effective_date && <> (berlaku sejak {current.source_effective_date})</>}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {showExplanation && (
          <div className="flex gap-space-sm">
            <Button onClick={nextQuestion} className="flex-1 min-h-[48px] text-label-md px-space-md py-space-sm">
              {isLastQuestion ? 'Lihat Hasil' : 'Soal Berikutnya'}
              <ArrowRight className="w-5 h-5 ml-2" aria-hidden />
            </Button>
          </div>
        )}

        {!showExplanation && !showResult && (
          <div className="text-center text-label-md text-on-surface-variant">
            Skor sementara: <span className="font-semibold text-on-surface">{score}</span>
          </div>
        )}
      </div>
    </div>
  );
}
