/**
 * Guard keluaran jawaban: membuang potongan dokumen mentah yang bocor dan
 * mendeteksi kontradiksi syarat KTP hilang vs rusak.
 */

export type KtpCondition = "hilang" | "rusak" | "keduanya" | null;

export interface ConsistencyIssue {
  code: "ktp_lama_untuk_hilang" | "surat_hilang_untuk_rusak";
  line: string;
}

const KTP_MENTION = /\b(?:ktp|e-ktp)\b/i;
const LOST = /\b(?:hilang|kehilangan|ilang)\b/i;
const DAMAGED = /\b(?:rusak|dirusak|patah|sobek)\b/i;
const OLD_KTP =
  /\bktp(?:[\s-]*(?:el|elektronik))?\b[^.\n]{0,25}\b(?:lama|rusak)\b/i;
const POLICE_LOSS =
  /(?:surat\s*(?:keterangan\s*)?kehilangan|surat\s*(?:keterangan\s*)?(?:dari\s+)?kepolisian|sk\s+kepolisian)/i;
const NEGATION =
  /\b(?:tidak\s+(?:perlu|wajib|memerlukan|harus)|bukan\s+syarat|tidak\s+menjadi\s+syarat)\b/i;

/** Tentukan kondisi KTP yang ditanyakan. Null bila bukan pertanyaan KTP. */
export function detectKtpCondition(question: string): KtpCondition {
  const text = question.normalize("NFKC");
  if (!KTP_MENTION.test(text)) return null;

  const lost = LOST.test(text);
  const damaged = DAMAGED.test(text);
  if (lost && damaged) return "keduanya";
  if (lost) return "hilang";
  if (damaged) return "rusak";
  return null;
}

/**
 * Cari baris jawaban yang bertentangan dengan kondisi pada pertanyaan.
 * KTP hilang tidak boleh mensyaratkan KTP lama; KTP rusak tidak boleh
 * mensyaratkan surat kehilangan kepolisian.
 */
export function findConsistencyIssues(
  question: string,
  answer: string
): ConsistencyIssue[] {
  const condition = detectKtpCondition(question);
  if (!condition || condition === "keduanya") return [];

  const issues: ConsistencyIssue[] = [];
  for (const rawLine of answer.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || NEGATION.test(line)) continue;

    if (condition === "hilang" && OLD_KTP.test(line)) {
      issues.push({ code: "ktp_lama_untuk_hilang", line });
    }
    if (condition === "rusak" && POLICE_LOSS.test(line)) {
      issues.push({ code: "surat_hilang_untuk_rusak", line });
    }
  }
  return issues;
}

/**
 * Urutkan ulang nomor daftar setelah ada butir yang dibuang, agar tidak
 * tersisa urutan bolong seperti 1, 3, 4.
 */
function renumberLists(value: string): string {
  let counter = 0;
  return value
    .split("\n")
    .map((line) => {
      if (line.trim().length === 0) return line;
      const match = line.match(/^(\s*)(\d+)([.)])\s+(.*)$/);
      if (!match) {
        counter = 0;
        return line;
      }
      counter += 1;
      return `${match[1]}${counter}${match[3]} ${match[4]}`;
    })
    .join("\n");
}

/** Buang baris yang sudah ditandai kontradiktif. */
export function stripContradictoryLines(
  answer: string,
  issues: ConsistencyIssue[]
): string {
  if (issues.length === 0) return answer;

  const bad = new Set(issues.map((issue) => issue.line.trim()));
  const kept = answer
    .split(/\r?\n/)
    .filter((line) => !bad.has(line.trim()))
    .join("\n");

  return renumberLists(cleanup(kept));
}

const RAW_LINE_PATTERNS: RegExp[] = [
  /^\s*\[?\d+\]?\s*sumber\s*:/i,
  /^\s*sumber\s*:/i,
  /^\s*sitasi\s*:/i,
  /^\s*referensi\s*:/i,
  /dataset\s+data\s+dukung\s+resmi\s+sidnok/i,
  /^\s*\[?\d+\]?\s*ma\s*\(/i,
  /^\s*[-*]?\s*[a-z]\.\s+[^()]*\(\s*[^)]*$/i,
  /\bjelaskan\s+dua\s+kemungkinan\b/i,
  /\bsesuai\s+kondisi\s+masing-masing\b/i,
];

const CITATION_ONLY_LINE = /^\s*(?:\[\d+\]\s*[,;]?\s*)+$/;
const LOWER_LETTER_FRAGMENT = /^\s*[-*]?\s*[a-z]\.\s+/;

function normalizeForMatch(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function cleanup(value: string): string {
  const lines = value
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .split("\n");

  while (
    lines.length > 0 &&
    /^(?:catatan|sumber|sitasi|referensi)\s*:?\s*$/i.test(
      lines[lines.length - 1]!.trim()
    )
  ) {
    lines.pop();
  }

  return lines.join("\n").trim();
}

/**
 * Bersihkan keluaran model dari potongan chunk retrieval mentah.
 * `chunks` dipakai untuk mendeteksi baris ekor yang identik dengan dokumen.
 */
export function stripRawSourceLeaks(
  answer: string,
  chunks: Array<{ content: string }> = []
): string {
  const normalizedChunks = chunks
    .map((chunk) => normalizeForMatch(chunk.content))
    .filter((content) => content.length > 0);

  const kept = answer
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => {
      const trimmed = line.trim();
      if (!trimmed) return true;
      if (RAW_LINE_PATTERNS.some((pattern) => pattern.test(trimmed))) {
        return false;
      }
      if (CITATION_ONLY_LINE.test(trimmed)) return false;
      return true;
    });

  // Buang fragmen daftar huruf kecil yang tersisa di ekor jawaban.
  const nonEmpty = kept
    .map((line, index) => (line.trim() ? index : -1))
    .filter((index) => index >= 0);
  for (const index of nonEmpty.slice(-4)) {
    if (LOWER_LETTER_FRAGMENT.test(kept[index]!)) kept[index] = "";
  }

  // Buang baris ekor yang identik dengan isi chunk (bocoran dokumen mentah).
  const remaining = kept
    .map((line, index) => (line.trim() ? index : -1))
    .filter((index) => index >= 0);
  for (const index of remaining.slice(-3)) {
    const normalizedLine = normalizeForMatch(kept[index]!);
    if (normalizedLine.length < 12) continue;
    if (normalizedChunks.some((chunk) => chunk.includes(normalizedLine))) {
      kept[index] = "";
    }
  }

  // Buang baris duplikat (model kadang mengulang jawaban ringkas).
  const seen = new Set<string>();
  for (let index = 0; index < kept.length; index++) {
    const normalizedLine = normalizeForMatch(
      kept[index]!.replace(/^\s*\[\d+\]\s*/, "")
    );
    if (normalizedLine.length < 12) continue;
    if (seen.has(normalizedLine)) {
      kept[index] = "";
      continue;
    }
    seen.add(normalizedLine);
  }

  return renumberLists(cleanup(kept.join("\n")));
}
