import { describe, expect, it } from "vitest";
import { scanAndRedact } from "./scan";

// Semua data di bawah ini SINTETIS dan jelas fiktif.
describe("scanAndRedact", () => {
  it("menyamarkan 16 digit polos", () => {
    const r = scanAndRedact("NIK saya 0000000000000000 tolong cek");
    expect(r.hasPii).toBe(true);
    expect(r.redacted).not.toContain("0000000000000000");
    expect(r.safeToStore).toBe(false);
  });

  it("menyamarkan 16 digit meski struktur tidak valid (recall-first)", () => {
    const r = scanAndRedact("9999999999999999");
    expect(r.hasPii).toBe(true);
    expect(r.findings[0]?.confidence).toBe("medium");
  });

  it("menangkap variasi pemisah", () => {
    for (const s of ["0000 0000 0000 0000", "0000-0000-0000-0000", "0000.0000.0000.0000"]) {
      expect(scanAndRedact(s).hasPii).toBe(true);
    }
  });

  it("menangkap digit lebar-penuh (Unicode)", () => {
    expect(scanAndRedact("０００００００００００００００").hasPii).toBe(true);
  });

  it("menyamarkan telepon dan email", () => {
    const r = scanAndRedact("hubungi 08000000000 atau contoh@example.test");
    expect(r.redacted).toContain("[TELEPON]");
    expect(r.redacted).toContain("[EMAIL]");
  });

  it("menyamarkan nama dan alamat", () => {
    const r = scanAndRedact("Nama saya Fulanah Contoh, alamat Jl. Melati No. 123, urus KTP gimana?");
    expect(r.hasPii).toBe(true);
    expect(r.safeToStore).toBe(false);
    expect(r.redacted).toContain("[NAMA]");
    expect(r.redacted).toContain("[ALAMAT]");
    expect(r.redacted).not.toContain("Fulanah");
    expect(r.redacted).not.toContain("Melati");
  });

  it("menyamarkan nama lengkap dengan gelar keluarga", () => {
    const r = scanAndRedact("Nama lengkap Fulan bin Fulan, mau tanya syarat KK");
    expect(r.findings.some((f) => f.kind === "NAMA")).toBe(true);
    expect(r.redacted).not.toContain("Fulan bin Fulan");
  });

  it("menyamarkan tempat dan tanggal lahir", () => {
    const r = scanAndRedact("Data diri: Nama Budi, TTL Semarang 01-01-1990, alamat Ngaliyan");
    expect(r.hasPii).toBe(true);
    expect(r.redacted).toContain("[NAMA]");
    expect(r.redacted).toContain("[TANGGAL_LAHIR]");
    expect(r.redacted).not.toContain("Budi");
    expect(r.redacted).not.toContain("01-01-1990");
  });

  it("menyamarkan RT/RW dan kode pos", () => {
    expect(scanAndRedact("Alamat Jl. Kenanga RT 04/RW 07").hasPii).toBe(true);
    expect(scanAndRedact("Kode pos 50123").hasPii).toBe(true);
  });

  it("tidak memblokir pertanyaan tentang alamat kantor", () => {
    for (const s of [
      "Di mana alamat kantor Disdukcapil Kota Semarang?",
      "Apa nama layanan untuk akta kelahiran?",
      "Bagaimana cara mengurus akta kelahiran?",
    ]) {
      expect(scanAndRedact(s).hasPii).toBe(false);
    }
  });
});
