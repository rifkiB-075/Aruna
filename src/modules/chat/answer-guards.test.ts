import { describe, expect, it } from "vitest";
import {
  NoContextMarkerDetector,
  containsNoContextMarker,
  detectKtpCondition,
  findConsistencyIssues,
  stripContradictoryLines,
  stripRawSourceLeaks,
  validateGroundedAnswer,
} from "./answer-guards";

describe("detectKtpCondition", () => {
  it("membedakan hilang, rusak, dan keduanya", () => {
    expect(detectKtpCondition("Apa syarat KTP hilang?")).toBe("hilang");
    expect(detectKtpCondition("Apa syarat KTP rusak?")).toBe("rusak");
    expect(detectKtpCondition("KTP saya hilang dan rusak")).toBe("keduanya");
    expect(detectKtpCondition("Apa syarat akta kelahiran?")).toBeNull();
  });
});

describe("findConsistencyIssues", () => {
  it("menandai KTP lama pada pertanyaan KTP hilang", () => {
    const issues = findConsistencyIssues(
      "Apa syarat KTP hilang?",
      "Siapkan KTP-EL lama (jika masih ada) dan surat kehilangan [1]."
    );
    expect(issues.map((issue) => issue.code)).toContain("ktp_lama_untuk_hilang");
  });

  it("tidak menandai kalimat yang justru menegaskan tidak perlu", () => {
    const issues = findConsistencyIssues(
      "Apa syarat KTP hilang?",
      "Tidak perlu membawa KTP lama; cukup surat kehilangan dari kepolisian [1]."
    );
    expect(issues).toHaveLength(0);
  });

  it("menandai surat kehilangan pada pertanyaan KTP rusak", () => {
    const issues = findConsistencyIssues(
      "Apa syarat KTP rusak?",
      "Bawa surat kehilangan dari kepolisian dan KTP lama rusak [1]."
    );
    expect(issues.map((issue) => issue.code)).toContain("surat_hilang_untuk_rusak");
  });
});

describe("stripContradictoryLines", () => {
  it("membuang baris yang kontradiktif", () => {
    const answer = [
      "Datang ke kantor Dukcapil [1].",
      "Siapkan KTP-EL lama (jika masih ada).",
      "Bawa surat kehilangan dari kepolisian [1].",
    ].join("\n");
    const issues = findConsistencyIssues("Apa syarat KTP hilang?", answer);
    const cleaned = stripContradictoryLines(answer, issues);

    expect(cleaned).not.toContain("KTP-EL lama");
    expect(cleaned).toContain("surat kehilangan");
  });
});

describe("stripRawSourceLeaks", () => {
  it("membuang potongan dokumen mentah di ekor jawaban", () => {
    const answer = [
      "Datang ke kantor Dukcapil dengan membawa Kartu Keluarga [1].",
      "[1] ma (jika KTP-el rusak)",
      "- d. Surat kehilangan dari kepolisian. Jika KTP-el hilang",
    ].join("\n");

    const cleaned = stripRawSourceLeaks(answer);

    expect(cleaned).toBe("Datang ke kantor Dukcapil dengan membawa Kartu Keluarga [1].");
  });

  it("membuang baris Sumber: dan baris sitasi saja", () => {
    const answer = [
      "Siapkan Kartu Keluarga [1].",
      "[2] Sumber: Dataset data dukung resmi Sidnok",
      "[1], [2]",
    ].join("\n");

    const cleaned = stripRawSourceLeaks(answer);

    expect(cleaned).toBe("Siapkan Kartu Keluarga [1].");
  });

  it("membuang baris ekor yang identik dengan chunk", () => {
    const chunk = {
      content: "Surat kehilangan dari kepolisian. Jika KTP-el hilang, bawa Kartu Keluarga.",
    };
    const answer = [
      "Siapkan berkas berikut [1].",
      "Surat kehilangan dari kepolisian. Jika KTP-el hilang, bawa Kartu Keluarga.",
    ].join("\n");

    const cleaned = stripRawSourceLeaks(answer, [chunk]);

    expect(cleaned).toBe("Siapkan berkas berikut [1].");
  });

  it("membuang baris duplikat dan instruksi meta", () => {
    const answer = [
      "Jawaban ringkas: bawa KTP lama yang rusak [1].",
      "[1] Jawaban ringkas: bawa KTP lama yang rusak [1].",
      "Catatan: jelaskan dua kemungkinan secara terpisah sesuai kondisi masing-masing.",
    ].join("\n");

    const cleaned = stripRawSourceLeaks(answer);

    expect(cleaned).toBe("Jawaban ringkas: bawa KTP lama yang rusak [1].");
  });
});

describe("deteksi NO_CONTEXT_MARKER", () => {
  it("menemukan marker utuh dalam teks", () => {
    expect(containsNoContextMarker("[[TIDAK_CUKUP]]")).toBe(true);
    expect(containsNoContextMarker("Jawaban biasa [1].")).toBe(false);
  });

  it("menemukan marker yang terpotong antar-chunk stream", () => {
    const detector = new NoContextMarkerDetector();
    expect(detector.push("Baik, [[TIDAK_")).toBe(false);
    expect(detector.push("CUKUP]]")).toBe(true);
  });

  it("tidak false-positive pada kemiripan parsial yang tidak pernah lengkap", () => {
    const detector = new NoContextMarkerDetector();
    expect(detector.push("[[TIDAK_")).toBe(false);
    expect(detector.push("pernah cukup")).toBe(false);
    expect(detector.detected).toBe(false);
  });
});

describe("validateGroundedAnswer", () => {
  const context = "[1] Biaya akta gratis. [2] Selesai dalam 3 hari kerja. Kontak resmi https://sidnok.example.resmi/";

  it("lolos bila sitasi dan angka berasal dari konteks", () => {
    expect(validateGroundedAnswer("Biaya akta gratis [1], selesai 3 hari [2].", context, 2).ok).toBe(true);
  });

  it("gagal bila tanpa sitasi", () => {
    const result = validateGroundedAnswer("Biaya akta gratis.", context, 2);
    expect(result.ok).toBe(false);
    expect(result.reasons).toContain("tanpa_sitasi");
  });

  it("gagal bila sitasi di luar rentang chunk", () => {
    expect(validateGroundedAnswer("Biaya akta gratis [3].", context, 2).reasons).toContain(
      "sitasi_di_luar_rentang"
    );
    expect(validateGroundedAnswer("Biaya akta gratis [1, 9].", context, 2).ok).toBe(false);
  });

  it("gagal bila angka tidak ada di konteks", () => {
    expect(validateGroundedAnswer("Biayanya Rp75000 [1].", context, 2).reasons).toContain(
      "angka_di_luar_konteks"
    );
  });

  it("gagal bila tautan tidak ada di konteks, lolos bila tautan berasal dari konteks", () => {
    expect(
      validateGroundedAnswer("Buka https://sidnok.example.resmi/ [1].", context, 2).ok
    ).toBe(true);
    expect(
      validateGroundedAnswer("Buka https://palsu.example/urus [1].", context, 2).reasons
    ).toContain("kontak_di_luar_konteks");
  });

  it("gagal bila marker tidak cukup muncul", () => {
    expect(validateGroundedAnswer("[[TIDAK_CUKUP]]", context, 2).reasons).toContain("marker_tidak_cukup");
  });
});

describe("renumberAfterStripping", () => {
  it("merapikan nomor daftar setelah butir kontradiktif dibuang", () => {
    const answer = [
      "Langkah dan syarat:",
      "1. Datang ke kantor Dukcapil [1].",
      "2. Siapkan KTP-EL lama (jika masih ada).",
      "3. Siapkan surat kehilangan dari kepolisian [1].",
      "4. Bawa Kartu Keluarga [1].",
    ].join("\n");

    const issues = findConsistencyIssues("Apa syarat KTP hilang?", answer);
    const cleaned = stripContradictoryLines(answer, issues);

    expect(cleaned).toContain("1. Datang ke kantor Dukcapil [1].");
    expect(cleaned).toContain("2. Siapkan surat kehilangan dari kepolisian [1].");
    expect(cleaned).toContain("3. Bawa Kartu Keluarga [1].");
    expect(cleaned).not.toContain("4.");
  });
});
