import { describe, expect, it } from "vitest";
import { deflateSync, deflateRawSync } from "node:zlib";
import { extractFromPDF, extractFromDOCX, isPlaceholderText } from "@/modules/ingestion/extraction";

function makePdfWithFlateStream(content: string): ArrayBuffer {
  const stream = deflateSync(Buffer.from(content, "latin1"));
  const header = Buffer.from(
    "%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n2 0 obj<</Type/Pages/Count 1/Kids[3 0 R]>>endobj\n" +
      "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n" +
      `4 0 obj<</Length ${stream.length}/Filter/FlateDecode>>stream\n`,
    "latin1",
  );
  const footer = Buffer.from(
    "\nendstream endobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF",
    "latin1",
  );
  const buf = Buffer.concat([header, stream, footer]);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (const byte of buf) {
    crc ^= byte;
    for (let k = 0; k < 8; k++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeDocx(documentXml: string): ArrayBuffer {
  const name = Buffer.from("word/document.xml", "utf-8");
  const xmlBuf = Buffer.from(documentXml, "utf-8");
  const compressed = deflateRawSync(xmlBuf);
  const crc = crc32(xmlBuf);

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0, 6);
  local.writeUInt16LE(8, 8);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(xmlBuf.length, 22);
  local.writeUInt16LE(name.length, 26);
  local.writeUInt16LE(0, 28);

  const cdOffset = 30 + name.length + compressed.length;
  const cd = Buffer.alloc(46);
  cd.writeUInt32LE(0x02014b50, 0);
  cd.writeUInt16LE(20, 4);
  cd.writeUInt16LE(20, 6);
  cd.writeUInt16LE(0, 8);
  cd.writeUInt16LE(8, 10);
  cd.writeUInt32LE(crc, 16);
  cd.writeUInt32LE(compressed.length, 20);
  cd.writeUInt32LE(xmlBuf.length, 24);
  cd.writeUInt16LE(name.length, 28);
  cd.writeUInt32LE(0, 42);

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt16LE(cd.length + name.length, 12);
  eocd.writeUInt32LE(cdOffset, 16);

  const buf = Buffer.concat([local, name, compressed, cd, name, eocd]);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

describe("extractFromPDF", () => {
  it("mengekstrak teks dari content stream FlateDecode (operator Tj/TJ)", async () => {
    const content =
      "BT /F1 12 Tf 72 720 Td (Syarat pembuatan KTP-el di Kota Semarang meliputi Kartu Keluarga) Tj " +
      "[( dan dokumen pendukung ) 120 (lainnya sesuai ketentuan resmi.)] TJ ET";
    const result = await extractFromPDF(makePdfWithFlateStream(content));
    expect(result.text).toContain("Syarat pembuatan KTP-el");
    expect(result.text).toContain("dokumen pendukung");
    expect(result.metadata.wordCount).toBeGreaterThan(5);
    expect(isPlaceholderText(result.text)).toBe(false);
  });

  it("menolak PDF tanpa teks yang dapat dibaca", async () => {
    const buf = makePdfWithFlateStream("BT ET");
    await expect(extractFromPDF(buf)).rejects.toThrow(/tidak dapat diekstrak/i);
  });
});

describe("extractFromDOCX", () => {
  it("mengekstrak teks dari word/document.xml", async () => {
    const xml =
      '<?xml version="1.0"?><w:document xmlns:w="x"><w:body>' +
      "<w:p><w:r><w:t>Persyaratan Kartu Keluarga baru meliputi KTP kepala keluarga dan dokumen pendukung lainnya</w:t></w:r></w:p>" +
      "</w:body></w:document>";
    const result = await extractFromDOCX(makeDocx(xml));
    expect(result.text).toContain("Persyaratan Kartu Keluarga baru");
    expect(result.metadata.wordCount).toBeGreaterThan(5);
  });

  it("menolak DOCX tanpa document.xml", async () => {
    await expect(extractFromDOCX(makeDocx("<w:document/>").slice(0, 10))).rejects.toThrow();
  });
});
