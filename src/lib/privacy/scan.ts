/**
 * Deteksi dan penyamaran PII. Fungsi murni, tanpa efek samping, tanpa logging isi input.
 * Prinsip: fail-closed dan recall-first (lebih baik terlalu banyak menyamarkan).
 * Lihat docs/05-SECURITY.md bagian 5.
 *
 * Catatan: posisi pada PiiFinding dan teks redacted mengacu pada teks yang
 * sudah dinormalisasi (NFKC), bukan teks asli.
 */
export type PiiKind =
  | "NIK"
  | "KK"
  | "TELEPON"
  | "EMAIL"
  | "REKENING"
  | "NAMA"
  | "ALAMAT"
  | "TANGGAL_LAHIR"
  | "LAINNYA";

export interface PiiFinding {
  kind: PiiKind;
  start: number;
  end: number;
  confidence: "high" | "medium";
}

export interface ScanResult {
  findings: PiiFinding[];
  redacted: string;
  hasPii: boolean;
  /** false bila PII terdeteksi atau ragu. */
  safeToStore: boolean;
}

const TOKEN: Record<PiiKind, string> = {
  NIK: "[NIK_ATAU_KK]",
  KK: "[NIK_ATAU_KK]",
  TELEPON: "[TELEPON]",
  EMAIL: "[EMAIL]",
  REKENING: "[REKENING]",
  NAMA: "[NAMA]",
  ALAMAT: "[ALAMAT]",
  TANGGAL_LAHIR: "[TANGGAL_LAHIR]",
  LAINNYA: "[DATA_PRIBADI]",
};

// Deret digit dengan pemisah opsional (spasi, titik, tanda hubung).
const DIGIT_RUN = /\d(?:[\s.\-]?\d){9,}/g;
const PHONE = /(?:\+62|62|0)[\s.\-]?8\d(?:[\s.\-]?\d){7,11}/g;
const EMAIL = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/g;
const ACCOUNT_KEYWORD = /(rekening|no\.?\s*rek|norek)/i;
const CONTEXT_KEYWORD = /\b(nik|kk|nomor|no\.?|hp|telp|telepon|wa)\b/i;

// Nama: label eksplisit ("nama saya", "nama lengkap", "namaku", "nama:").
const NAME =
  /\b(?:(?:nama\s+(?:lengkap\s+)?saya|nama\s+lengkap|namaku)\s*[:=]?\s*|nama\s*[:=]\s*)((?:[A-Z][\p{L}'.-]+)(?:\s+(?:(?:bin|binti|van|de|der|da|al|el)\s+[A-Z][\p{L}'.-]+|[A-Z][\p{L}'.-]+)){0,5})/giu;
// "Nama Budi," tanpa kata "saya" atau titik dua.
const NAME_BARE = /\b[Nn]ama\s+([A-Z][\p{L}'.-]+(?:\s+[A-Z][\p{L}'.-]+){0,3})\s*(?=,|;|$)/gu;

// Alamat: label "alamat" yang diikuti penanda alamat, bukan "alamat kantor".
const ADDRESS =
  /\balamat\s*(?:saya|rumah|tinggal|domisili)?\s*[:=]?\s*(?:di\s+)?((?:jl\.?|jalan|gg\.?|gang|perum(?:ahan)?|komplek|kompleks|kel\.?|kelurahan|kec\.?|kecamatan|desa|ds\.?|rt|rw)\b[^\n,;]{0,80})/giu;
const STREET =
  /\b(?:[Jj]l\.?|[Jj]alan)\s+[A-Z][\p{L}'.-]+(?:\s+(?:[A-Z0-9][\p{L}0-9.'-]*|No\.?|Nomor|RT|RW|Gang|GG)){0,8}/gu;
const RT_RW = /\b(?:rt|rw)\s*\.?\s*\d{1,3}\s*[/\-]\s*\d{1,3}\b/giu;
const POSTAL = /\b(?:kode\s+pos|kodepos)\s*[:=]?\s*\d{5}\b/giu;

// TTL: label ("TTL", "tanggal lahir", "lahir") diikuti tempat dan/atau tanggal.
const BIRTH =
  /\b(?:ttl|tempat\s*(?:dan|&)?\s*tanggal\s+lahir|tanggal\s+lahir|tgl\.?\s+lahir|lahir)\s*[:=]?\s*(?:[A-Z][\p{L}'.-]+(?:\s+[A-Z][\p{L}'.-]+){0,3}\s*,?\s*)?\d{1,2}[-/.\s]\d{1,2}[-/.\s]\d{2,4}\b/giu;

function digitsOf(s: string): string {
  return s.replace(/\D/g, "");
}

/** Tandai bagian capture group (bukan labelnya) sebagai PII. */
function pushCapture(
  found: PiiFinding[],
  match: RegExpMatchArray,
  group: number,
  kind: PiiKind,
  confidence: PiiFinding["confidence"]
): void {
  const value = match[group];
  if (!value) return;
  const offset = match[0].lastIndexOf(value);
  if (offset < 0) return;
  const start = (match.index ?? 0) + offset;
  found.push({ kind, start, end: start + value.length, confidence });
}

function hasNikStructure(d: string): boolean {
  if (d.length !== 16) return false;
  const day = Number(d.slice(6, 8));
  const month = Number(d.slice(8, 10));
  const realDay = day > 40 ? day - 40 : day;
  return realDay >= 1 && realDay <= 31 && month >= 1 && month <= 12;
}

export function scanAndRedact(input: string): ScanResult {
  const text = input.normalize("NFKC");
  const found: PiiFinding[] = [];

  for (const m of text.matchAll(EMAIL)) {
    found.push({ kind: "EMAIL", start: m.index, end: m.index + m[0].length, confidence: "high" });
  }
  for (const m of text.matchAll(PHONE)) {
    found.push({ kind: "TELEPON", start: m.index, end: m.index + m[0].length, confidence: "high" });
  }
  for (const m of text.matchAll(NAME)) {
    pushCapture(found, m, 1, "NAMA", "high");
  }
  for (const m of text.matchAll(NAME_BARE)) {
    pushCapture(found, m, 1, "NAMA", "high");
  }
  for (const m of text.matchAll(ADDRESS)) {
    pushCapture(found, m, 1, "ALAMAT", "high");
  }
  for (const m of text.matchAll(STREET)) {
    found.push({ kind: "ALAMAT", start: m.index, end: m.index + m[0].length, confidence: "high" });
  }
  for (const m of text.matchAll(BIRTH)) {
    found.push({
      kind: "TANGGAL_LAHIR",
      start: m.index,
      end: m.index + m[0].length,
      confidence: "high",
    });
  }
  for (const m of text.matchAll(RT_RW)) {
    found.push({ kind: "ALAMAT", start: m.index, end: m.index + m[0].length, confidence: "high" });
  }
  for (const m of text.matchAll(POSTAL)) {
    found.push({ kind: "ALAMAT", start: m.index, end: m.index + m[0].length, confidence: "high" });
  }
  for (const m of text.matchAll(DIGIT_RUN)) {
    const d = digitsOf(m[0]);
    const start = m.index;
    const end = start + m[0].length;
    const nearby = text.slice(Math.max(0, start - 20), start);
    const hasContext = CONTEXT_KEYWORD.test(nearby);
    if (d.length === 16) {
      // 16 digit tetap disamarkan walau struktur tidak valid (recall-first).
      found.push({
        kind: "NIK",
        start,
        end,
        confidence: hasNikStructure(d) || hasContext ? "high" : "medium",
      });
    } else if (ACCOUNT_KEYWORD.test(nearby)) {
      found.push({ kind: "REKENING", start, end, confidence: "high" });
    } else {
      found.push({ kind: "LAINNYA", start, end, confidence: "medium" });
    }
  }

  // Buang tumpang tindih: pertahankan temuan yang mulai lebih awal, lalu yang lebih panjang.
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const findings: PiiFinding[] = [];
  for (const f of found) {
    const last = findings[findings.length - 1];
    if (!last || f.start >= last.end) findings.push(f);
  }

  let redacted = "";
  let cursor = 0;
  for (const f of findings) {
    redacted += text.slice(cursor, f.start) + TOKEN[f.kind];
    cursor = f.end;
  }
  redacted += text.slice(cursor);

  const hasPii = findings.length > 0;
  return { findings, redacted, hasPii, safeToStore: !hasPii };
}
