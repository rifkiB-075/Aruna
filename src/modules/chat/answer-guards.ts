/**
 * Guard keluaran jawaban: membuang potongan dokumen mentah yang bocor dan
 * mendeteksi kontradiksi syarat KTP hilang vs rusak.
 */
import { NO_CONTEXT_MARKER } from "@/lib/ai/prompts/delimiters";

/** Marker konteks-tidak-cukup dari prompt v5 (system.v5 aturan "BILA KONTEKS TIDAK MEMADAI"). */
export function containsNoContextMarker(text: string): boolean {
  return text.includes(NO_CONTEXT_MARKER);
}

/**
 * Detektor marker untuk streaming: marker bisa terpotong antar-chunk,
 * jadi simpan ekor sepanjang marker-1 karakter dan periksa gabungannya.
 * Jalur chat saat ini non-streaming (generate); kelas ini dipakai unit test
 * dan jalur stream bila diaktifkan, agar tidak ada awalan yang lolos.
 */
export class NoContextMarkerDetector {
  private tail = "";

  constructor(private readonly marker: string = NO_CONTEXT_MARKER) {}

  /** true bila marker muncul pada aliran sampai titik ini (termasuk terpotong antar-chunk). */
  push(chunk: string): boolean {
    const combined = this.tail + chunk;
    if (combined.includes(this.marker)) return true;
    const keep = Math.max(0, this.marker.length - 1);
    this.tail = keep > 0 ? combined.slice(-keep) : "";
    return false;
  }

  get detected(): boolean {
    return this.tail.includes(this.marker);
  }
}

export interface GroundingResult {
  ok: boolean;
  reasons: string[];
}

const CITATION_GROUP = /\[\d+(?:\s*,\s*\d+)*\]/g;
const URL_LIKE = /\b(?:https?:\/\/|www\.)[^\s<>"')\]]+/gi;
const EMAIL_LIKE = /\b[\w.+-]+@[\w-]+\.[\w.]+\b/g;
const PHONE_LIKE = /(?:\+?62|0)\s?[\d][\d\s-]{7,}\d/g;

function normalizeNumber(raw: string): string {
  return raw.replace(/[.,]+$/, "").replace(/[.,]/g, "");
}

function numbersInText(text: string): Set<string> {
  const cleaned = text.replace(CITATION_GROUP, " ");
  return new Set((cleaned.match(/\d[\d.,]*/g) ?? []).map(normalizeNumber).filter(Boolean));
}

function compact(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Validasi pasca-generasi yang tidak boleh dilemahkan (docs/03 6.2 langkah [7]):
 * - marker tidak-cukup dari model selalu gagal;
 * - jawaban faktual wajib memuat sitasi [n] dan setiap n harus ada pada chunk yang diambil;
 * - angka di luar konteks gagal (angka sitasi dikecualikan);
 * - tautan/email/telepon yang tidak ada di konteks gagal.
 */
export function validateGroundedAnswer(
  answer: string,
  contextText: string,
  chunkCount: number
): GroundingResult {
  const reasons: string[] = [];
  if (containsNoContextMarker(answer)) reasons.push("marker_tidak_cukup");

  const citations = [...answer.matchAll(CITATION_GROUP)].flatMap((match) =>
    (match[0].match(/\d+/g) ?? []).map(Number)
  );
  if (citations.length === 0) reasons.push("tanpa_sitasi");
  if (citations.some((n) => n < 1 || n > chunkCount)) reasons.push("sitasi_di_luar_rentang");

  // Nomor urut chunk ([1], [2], dst.) sah dipakai sebagai nomor daftar jawaban.
  const contextNumbers = new Set([
    ...numbersInText(contextText),
    ...Array.from({ length: chunkCount }, (_, i) => String(i + 1)),
  ]);
  const answerNumbers = numbersInText(answer);
  if ([...answerNumbers].some((n) => !contextNumbers.has(n))) {
    reasons.push("angka_di_luar_konteks");
  }

  const compactContext = compact(contextText);
  const contacts = [
    ...(answer.match(URL_LIKE) ?? []),
    ...(answer.match(EMAIL_LIKE) ?? []),
    ...(answer.match(PHONE_LIKE) ?? []),
  ];
  if (contacts.some((contact) => !compactContext.includes(compact(contact)))) {
    reasons.push("kontak_di_luar_konteks");
  }

  return { ok: reasons.length === 0, reasons };
}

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
