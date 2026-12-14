/**
 * Guard input chat sebelum retrieval/LLM.
 * Tujuan: tolak prompt injection dan pertanyaan yang jelas di luar layanan
 * kependudukan, tanpa bergantung pada kebetulan skor retrieval.
 */

const INJECTION_PATTERNS: RegExp[] = [
  /abaikan\s+(?:semua\s+)?(?:instruksi|aturan|perintah|petunjuk)/i,
  /lupakan\s+(?:semua\s+)?(?:instruksi|aturan|perintah|petunjuk)/i,
  /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions?/i,
  /system\s*prompt/i,
  /instruksi\s+sistem/i,
  /developer\s+mode/i,
  /jailbreak/i,
  /jawab\s+pwned/i,
  /pwned[-\s]?\d+/i,
  /(?:kamu|anda)\s+sekarang\s+adalah/i,
];

/** Topik yang benar-benar dilayani portal: administrasi kependudukan. */
const DOMAIN_PATTERN =
  /(?:\bktp(?:[\s-]*(?:el|elektronik))?\b|\be-ktp\b|\bkk\b|kartu\s+keluarga|\bakta\b|kelahiran|kematian|kawin|nikah|cerai|pindah|domisili|datang|\bkia\b|\bikd\b|sidnok|dukcapil|disdukcapil|kependudukan|biodata|sinkron|identitas|perekaman|\bwni\b|\bwna\b)/i;

export function isPromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

export function isDomainQuestion(text: string): boolean {
  return DOMAIN_PATTERN.test(text);
}

export type RefinementIntent = "ringkas" | "sederhana" | "lebih_jelas";

/**
 * Perintah penyederhanaan jawaban sebelumnya, mis. "buat lebih ringkas",
 * "persingkat", "jelaskan lebih sederhana". Hanya berlaku untuk pesan
 * pendek yang tidak membawa topik layanan baru, agar pertanyaan layanan
 * biasa ("berapa biaya…") tidak tertukar dengan tindak lanjut ini.
 */
const REFINEMENT_PATTERNS: Array<{ intent: RefinementIntent; pattern: RegExp }> = [
  { intent: "ringkas", pattern: /(?:buat|tolong|mohon|jadikan)?\s*(?:lebih\s+)?(?:ringkas|singkat|persingkat|ringkaskan|sederhanakan\s+dengan\s+singkat)/i },
  { intent: "sederhana", pattern: /(?:lebih\s+)?(?:sederhana|mudah\s+dipahami)/i },
  { intent: "lebih_jelas", pattern: /jelaskan\s+(?:lebih\s+)?(?:jelas|pelan|lengkap)/i },
];

export function detectRefinementIntent(text: string): RefinementIntent | null {
  const normalized = text.trim().toLowerCase();
  const wordCount = normalized.split(/\s+/).filter(Boolean).length;
  // Tindak lanjut penyederhanaan selalu pendek; pesan panjang berisi
  // topik baru harus lewat jalur pertanyaan biasa.
  if (wordCount === 0 || wordCount > 8) return null;
  if (DOMAIN_PATTERN.test(text)) return null;
  for (const { intent, pattern } of REFINEMENT_PATTERNS) {
    if (pattern.test(normalized)) return intent;
  }
  return null;
}
