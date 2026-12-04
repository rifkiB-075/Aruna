import { describe, expect, it } from "vitest";
import {
  detectKtpCondition,
  findConsistencyIssues,
  stripContradictoryLines,
  stripRawSourceLeaks,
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
