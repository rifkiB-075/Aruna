import { scanAndRedact } from "@/lib/privacy";
import {
  generatedQuizSchema,
  type GeneratedQuiz,
  type GeneratedQuizQuestion,
} from "@/lib/ai/prompts/quiz.v1";

/**
 * Pemurnian & validasi keluaran model untuk pembuatan soal kuis.
 * Keluaran LLM adalah data tidak tepercaya (AGENTS A8): parse JSON,
 * validasi Zod, cek rujukan chunk, angka harus ada di konteks, tanpa PII.
 */

export interface QuizContextChunk {
  content: string;
  sectionRef?: string | null;
}

/** Bungkus chunk sebagai data bernomor; netralkan pembatas palsu di isi dokumen. */
export function buildQuizContext(chunks: QuizContextChunk[]): string {
  return chunks
    .map((chunk, idx) => {
      const ref = chunk.sectionRef ? ` [${chunk.sectionRef}]` : "";
      const body = chunk.content.replaceAll("<<<", "‹‹‹").replaceAll(">>>", "›››");
      return `[${idx + 1}]${ref} ${body}`;
    })
    .join("\n\n");
}

function extractJsonObject(text: string): string {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) {
    throw new Error("Model tidak mengembalikan format soal yang diharapkan. Coba buat lagi.");
  }
  return text.slice(start, end + 1);
}

/** Angka sebagai digit terstrip pemisah ribuan/desimal agar "1.000" cocok dengan "1000". */
export function numbersOf(text: string): Set<string> {
  const found = new Set<string>();
  for (const match of text.matchAll(/\d[\d.,]*\d|\d/g)) {
    found.add(match[0].replace(/[.,]/g, "").replace(/^0+(?=\d)/, ""));
  }
  return found;
}

function assertGrounded(question: GeneratedQuizQuestion, contextNumbers: Set<string>): void {
  const used = numbersOf([question.question, ...question.options, question.explanation].join(" "));
  for (const n of used) {
    if (!contextNumbers.has(n)) {
      throw new Error(
        "Ada angka pada soal buatan AI yang tidak ada di sumber resmi. Soal ditolak agar tidak menyesatkan; coba buat lagi atau unggah soal manual."
      );
    }
  }
}

function assertNoPii(question: GeneratedQuizQuestion): void {
  const fields = [question.question, ...question.options, question.explanation];
  for (const field of fields) {
    if (scanAndRedact(field).hasPii) {
      throw new Error("Soal buatan AI terdeteksi memuat data pribadi. Soal ditolak; periksa kembali sumbernya lalu coba lagi.");
    }
  }
}

/**
 * Parse dan validasi JSON model terhadap konteks chunk yang dikirim.
 * `chunkCount` adalah jumlah chunk pada konteks; rujukan di luar itu ditolak.
 */
export function parseGeneratedQuiz(text: string, context: string, chunkCount: number): GeneratedQuiz {
  let raw: unknown;
  try {
    raw = JSON.parse(extractJsonObject(text));
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Model tidak")) throw error;
    throw new Error("Model tidak mengembalikan format soal yang diharapkan. Coba buat lagi.");
  }

  const parsed = generatedQuizSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error("Soal buatan AI tidak lolos pemeriksaan bentuk. Coba buat lagi.");
  }

  const seen = new Set<string>();
  const contextNumbers = numbersOf(context);
  for (const question of parsed.data.questions) {
    for (const idx of question.chunk_indexes) {
      if (idx < 1 || idx > chunkCount) {
        throw new Error("Soal buatan AI merujuk chunk di luar sumber yang diberikan. Soal ditolak.");
      }
    }
    const key = question.question.toLowerCase();
    if (seen.has(key)) {
      throw new Error("Soal buatan AI berisi pertanyaan duplikat. Coba buat lagi.");
    }
    seen.add(key);
    assertNoPii(question);
    assertGrounded(question, contextNumbers);
  }

  return parsed.data;
}
