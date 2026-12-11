import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const quizQuestionSchema = z.object({
  id: z.string(),
  question: z.string(),
  options: z.array(z.string()).min(2),
  answer_key: z.string().min(1),
  explanation: z.string(),
  quiz_id: z.string(),
  quiz_title: z.string(),
  source_title: z.string(),
  source_effective_date: z.string().nullable(),
});

export type QuizQuestion = z.infer<typeof quizQuestionSchema>;

/**
 * GET /api/quiz
 * Hanya soal dari kuis berstatus published (sudah ditinjau admin).
 * Setiap soal wajib memiliki source_id; judul sumber ikut dikirim agar
 * UI dapat menampilkan sitasi per soal.
 */
export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('quiz_questions')
    .select(
      'id, question, options, answer_key, explanation, quiz_id, quizzes!inner(title, status), sources(title, effective_date)',
    )
    .eq('quizzes.status', 'published')
    .limit(50);

  if (error) {
    console.error('Quiz fetch error:', error);
    return NextResponse.json({ error: 'Gagal memuat kuis.' }, { status: 500 });
  }

  const questions: QuizQuestion[] = [];
  for (const row of data ?? []) {
    const quiz = (row as { quizzes?: { title?: string } | Array<{ title?: string }> }).quizzes;
    const source = (row as { sources?: { title?: string; effective_date?: string | null } | Array<{ title?: string; effective_date?: string | null }> }).sources;
    const quizObj = Array.isArray(quiz) ? quiz[0] : quiz;
    const sourceObj = Array.isArray(source) ? source[0] : source;
    const parsed = quizQuestionSchema.safeParse({
      id: row.id,
      question: row.question,
      options: row.options,
      answer_key: row.answer_key,
      explanation: row.explanation,
      quiz_id: row.quiz_id,
      quiz_title: quizObj?.title ?? 'Kuis',
      source_title: sourceObj?.title ?? '',
      source_effective_date: sourceObj?.effective_date ?? null,
    });
    // Soal tanpa sumber yang terbaca tidak ditampilkan.
    if (parsed.success && parsed.data.source_title) questions.push(parsed.data);
  }

  return NextResponse.json({ questions });
}
