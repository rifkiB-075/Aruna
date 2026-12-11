/**
 * Ekstraksi teks dari berkas upload dokumen sumber.
 *
 * PDF: parser minimal untuk content stream text-based (operator Tj/TJ/'/",
 * literal & hex string, stream FlateDecode via zlib Node). PDF hasil pindai
 * (image-only) atau subset-font/CID tanpa ToUnicode dapat menghasilkan teks
 * kosong — pipeline ingestion wajib menolaknya sebagai extraction_failed,
 * bukan menyimpan placeholder.
 *
 * DOCX: unzip minimal (stored/deflate) lalu baca word/document.xml.
 */
import { inflateSync, inflateRawSync } from "node:zlib";

export interface ExtractedText {
  text: string;
  metadata: {
    pageCount?: number;
    wordCount: number;
  };
}

export const PLACEHOLDER_MARKER = "[PDF extraction placeholder";

export function isPlaceholderText(text: string): boolean {
  return text.includes(PLACEHOLDER_MARKER);
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function decodePdfString(raw: string): string {
  // raw adalah isi literal string PDF (tanpa kurung luar), latin1.
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i]!;
    if (ch === "\\" && i + 1 < raw.length) {
      const next = raw[++i]!;
      switch (next) {
        case "n": out += "\n"; break;
        case "r": out += "\r"; break;
        case "t": out += "\t"; break;
        case "b": out += "\b"; break;
        case "f": out += "\f"; break;
        case "(":
        case ")":
        case "\\": out += next; break;
        default: {
          if (/[0-7]/.test(next)) {
            let octal = next;
            while (octal.length < 3 && i + 1 < raw.length && /[0-7]/.test(raw[i + 1]!)) {
              octal += raw[++i];
            }
            out += String.fromCharCode(parseInt(octal, 8));
          } else {
            out += next;
          }
        }
      }
    } else {
      out += ch;
    }
  }
  return out;
}

function decodePdfHexString(hex: string): string {
  const clean = hex.replace(/[^0-9a-fA-F]/g, "");
  let out = "";
  for (let i = 0; i + 1 < clean.length; i += 2) {
    out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16));
  }
  return out;
}

/** Ambil teks dari satu content stream PDF. */
function extractTextFromContentStream(stream: string): string {
  const parts: string[] = [];
  // Tokenisasi sederhana: string literal, hex string, array, operator.
  const tokenRe = /\((?:\\.|[^\\()])*\)|<([0-9a-fA-F\s]+)>|\[([^\]]*)\]|(Tj|TJ|'|"|Td|TD|T\*|ET)/g;
  let match: RegExpExecArray | null;
  let pendingArray = "";
  while ((match = tokenRe.exec(stream)) !== null) {
    const [full, hex, arr] = match as unknown as [string, string | undefined, string | undefined, string | undefined];
    const op = (match as unknown as [string, string | undefined, string | undefined, string | undefined])[3];
    if (full.startsWith("(")) {
      parts.push(decodePdfString(full.slice(1, -1)));
    } else if (hex !== undefined) {
      parts.push(decodePdfHexString(hex));
    } else if (arr !== undefined) {
      pendingArray = arr;
    } else if (op === "TJ") {
      // Di dalam array: gabungkan semua string literal/hex.
      const inner: string[] = [];
      const strRe = /\((?:\\.|[^\\()])*\)|<([0-9a-fA-F\s]+)>/g;
      let m: RegExpExecArray | null;
      while ((m = strRe.exec(pendingArray)) !== null) {
        inner.push(m[0].startsWith("(") ? decodePdfString(m[0].slice(1, -1)) : decodePdfHexString(m[1]!));
      }
      parts.push(inner.join(""));
      pendingArray = "";
    } else if (op === "Tj" || op === "'" || op === '"') {
      // Teks sudah ditambahkan saat token string muncul; operator ' dan "
      // juga pindah baris.
      if (op === "'" || op === '"') parts.push("\n");
    } else if (op === "Td" || op === "TD" || op === "T*") {
      parts.push("\n");
    } else if (op === "ET") {
      parts.push("\n");
    }
  }
  return parts.join("");
}

/**
 * Ekstraksi teks dari PDF text-based. Melempar error bila tidak ada teks
 * yang dapat dibaca (mis. PDF pindai) agar ingestion gagal secara jujur.
 */
export async function extractFromPDF(buffer: ArrayBuffer): Promise<ExtractedText> {
  const bytes = Buffer.from(buffer);
  const latin = bytes.toString("latin1");
  const pageCount = (latin.match(/\/Type\s*\/Page[^s]/g) ?? []).length;

  const texts: string[] = [];
  const streamRe = /stream\r?\n/g;
  let m: RegExpExecArray | null;
  while ((m = streamRe.exec(latin)) !== null) {
    const start = m.index + m[0].length;
    const end = latin.indexOf("endstream", start);
    if (end === -1) break;
    const rawSlice = bytes.subarray(start, end);
    let content: string | null = null;
    try {
      content = inflateSync(rawSlice).toString("latin1");
    } catch {
      // Bukan FlateDecode (atau terpotong): coba sebagai teks mentah.
      const asText = rawSlice.toString("latin1");
      if (asText.includes("BT") && /(Tj|TJ)/.test(asText)) content = asText;
    }
    if (content) {
      const extracted = extractTextFromContentStream(content);
      if (extracted.trim()) texts.push(extracted);
    }
    streamRe.lastIndex = end + "endstream".length;
  }

  const text = texts.join("\n").replace(/\n{3,}/g, "\n\n").trim();
  if (countWords(text) < 5) {
    throw new Error(
      "Teks tidak dapat diekstrak dari PDF ini (mungkin hasil pindai/gambar atau font subset tanpa pemetaan teks). Unggah ulang sebagai PDF text-based atau TXT/MD/DOCX."
    );
  }
  return {
    text,
    metadata: {
      ...(pageCount > 0 ? { pageCount } : {}),
      wordCount: countWords(text),
    },
  };
}

/**
 * Ekstraksi dari plain text atau markdown.
 */
export async function extractFromText(buffer: ArrayBuffer): Promise<ExtractedText> {
  const decoder = new TextDecoder("utf-8");
  const text = decoder.decode(buffer);

  return {
    text,
    metadata: {
      wordCount: countWords(text),
    },
  };
}

function unzipEntry(bytes: Buffer, entry: { method: number; compressedSize: number; localOffset: number }): Buffer {
  const nameLen = bytes.readUInt16LE(entry.localOffset + 26);
  const extraLen = bytes.readUInt16LE(entry.localOffset + 28);
  const dataStart = entry.localOffset + 30 + nameLen + extraLen;
  const data = bytes.subarray(dataStart, dataStart + entry.compressedSize);
  if (entry.method === 0) return Buffer.from(data);
  if (entry.method === 8) return inflateRawSync(data);
  throw new Error(`Metode kompresi ZIP tidak didukung: ${entry.method}`);
}

/** Ekstraksi teks DOCX dari word/document.xml. */
export async function extractFromDOCX(buffer: ArrayBuffer): Promise<ExtractedText> {
  const bytes = Buffer.from(buffer);
  // Cari End of Central Directory.
  let eocd = -1;
  for (let i = bytes.length - 22; i >= 0; i--) {
    if (bytes.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd === -1) throw new Error("Berkas DOCX tidak valid (arsip ZIP tidak ditemukan).");

  const cdOffset = bytes.readUInt32LE(eocd + 16);
  const entryCount = bytes.readUInt16LE(eocd + 10);
  let xml: string | null = null;
  let offset = cdOffset;
  for (let n = 0; n < entryCount; n++) {
    if (bytes.readUInt32LE(offset) !== 0x02014b50) break;
    const method = bytes.readUInt16LE(offset + 10);
    const compressedSize = bytes.readUInt32LE(offset + 20);
    const nameLen = bytes.readUInt16LE(offset + 28);
    const extraLen = bytes.readUInt16LE(offset + 30);
    const commentLen = bytes.readUInt16LE(offset + 32);
    const localOffset = bytes.readUInt32LE(offset + 42);
    const name = bytes.subarray(offset + 46, offset + 46 + nameLen).toString("utf-8");
    if (name === "word/document.xml") {
      xml = unzipEntry(bytes, { method, compressedSize, localOffset }).toString("utf-8");
      break;
    }
    offset += 46 + nameLen + extraLen + commentLen;
  }
  if (!xml) throw new Error("Bagian word/document.xml tidak ditemukan dalam DOCX.");

  const text = xml
    .replace(/<w:tab[^>]*\/>/g, "\t")
    .replace(/<\/w:p>/g, "\n")
    .replace(/<\/w:tr>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (countWords(text) < 5) {
    throw new Error("Teks tidak dapat diekstrak dari DOCX ini (dokumen mungkin kosong).");
  }
  return { text, metadata: { wordCount: countWords(text) } };
}

/**
 * Router ekstraksi berdasarkan MIME type, dengan fallback ekstensi nama
 * berkas (beberapa browser mengirim type kosong untuk .md/.txt).
 */
export async function extractText(file: File): Promise<ExtractedText> {
  const buffer = await file.arrayBuffer();
  const ext = file.name.split(".").pop()?.toLowerCase();

  switch (file.type) {
    case "application/pdf":
      return extractFromPDF(buffer);
    case "text/plain":
    case "text/markdown":
      return extractFromText(buffer);
    case "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
      return extractFromDOCX(buffer);
    default:
      if (ext === "pdf") return extractFromPDF(buffer);
      if (ext === "docx") return extractFromDOCX(buffer);
      if (ext === "txt" || ext === "md") return extractFromText(buffer);
      throw new Error(`Tipe file tidak didukung: ${file.type || ext || "tidak diketahui"}`);
  }
}
