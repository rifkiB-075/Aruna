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
