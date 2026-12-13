import { z } from "zod";

const SOURCE_ID_MESSAGE =
  "sourceId harus berupa UUID sumber resmi aktif. Pilih dari daftar sumber aktif, atau salin UUID sumbernya persis.";

/** UUID sering tersalin dengan huruf besar atau kurung kurawal; normalkan sebelum validasi. */
function normalizeUuid(value: string): string {
  return value.trim().replace(/^\{|\}$/g, "").trim().toLowerCase();
}

/**
 * Format saja (36 karakter hex berkala strip): keberadaan dan status aktif
 * sumber diverifikasi service terhadap tabel sources sebelum insert, plus FK
 * database. Validasi UUID ketat Zod menolak UUID pola berulang yang sah
 * sebagai format (variant nibble), sehingga tidak dipakai di sini.
 */
const sourceIdSchema = z
  .string()
  .trim()
  .transform(normalizeUuid)
  .pipe(z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/, SOURCE_ID_MESSAGE));

const questionFields = {
  question: z.string().trim().min(10, "Pertanyaan minimal 10 karakter").max(500),
  options: z
    .array(z.string().trim().min(1, "Pilihan tidak boleh kosong").max(300))
    .min(2, "Pilihan jawaban minimal 2")
    .max(5, "Pilihan jawaban maksimal 5"),
  answerKey: z.string().trim().min(1, "Kunci jawaban wajib diisi").max(300),
  explanation: z.string().trim().min(10, "Penjelasan minimal 10 karakter").max(2000),
};

function refineQuestion(
  val: { options: string[]; answerKey: string },
  ctx: z.RefinementCtx
): void {
  if (new Set(val.options).size !== val.options.length) {
    ctx.addIssue({ code: "custom", path: ["options"], message: "Pilihan jawaban harus berbeda satu sama lain" });
  }
  if (!val.options.includes(val.answerKey)) {
    ctx.addIssue({
      code: "custom",
      path: ["answerKey"],
      message: "Kunci jawaban harus sama persis dengan salah satu pilihan",
    });
  }
}

/** Satu soal masukan admin (unggah JSON) atau hasil normalisasi AI. Selalu bersumber. */
export const quizQuestionInputSchema = z
  .object({ ...questionFields, sourceId: sourceIdSchema })
  .superRefine(refineQuestion);

/**
 * Berkas JSON yang diunggah editor: judul kuis + daftar soal.
 * `sourceId` boleh diisi sekali di tingkat kuis (berlaku untuk semua soal) dan
 * soal tanpa `sourceId` sendiri memakai nilai itu; tanpa keduanya, soal ditolak.
 */
export const quizUploadSchema = z
  .object({
    title: z.string().trim().min(5, "Judul kuis minimal 5 karakter").max(150),
    sourceId: sourceIdSchema.optional(),
    questions: z
      .array(z.object({ ...questionFields, sourceId: sourceIdSchema.optional() }).superRefine(refineQuestion))
      .min(1, "Minimal 1 soal")
      .max(20, "Maksimal 20 soal per berkas"),
  })
  .superRefine((val, ctx) => {
    val.questions.forEach((q, i) => {
      if (!q.sourceId && !val.sourceId) {
        ctx.addIssue({
          code: "custom",
          path: ["questions", i, "sourceId"],
          message:
            "sourceId soal ini kosong. Isi UUID sumber aktif pada soal ini, atau sekali di tingkat kuis, atau pilih sumber resmi di form unggah.",
        });
      }
    });
  })
  .transform((val) => ({
    title: val.title,
    questions: val.questions.map((q) => ({ ...q, sourceId: q.sourceId ?? val.sourceId ?? "" })),
  }));

export type QuizQuestionInput = z.infer<typeof quizQuestionInputSchema>;
export type QuizUploadInput = z.infer<typeof quizUploadSchema>;

/** Permintaan pembuatan soal dari satu sumber resmi aktif. */
export const generateQuizInputSchema = z.object({
  title: z.string().trim().min(5).max(150).optional(),
  topic: z.string().trim().max(200).optional(),
  sourceId: sourceIdSchema,
  count: z.number().int().min(1).max(10).default(5),
});

export type GenerateQuizInput = z.infer<typeof generateQuizInputSchema>;

export const rejectQuizInputSchema = z.object({
  note: z.string().trim().min(5, "Catatan penolakan wajib diisi").max(1000),
});

export function firstIssue(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Data tidak valid";
  const path = issue.path.filter((part) => part !== "").join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}
