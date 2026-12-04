import { notFound } from "next/navigation";
import { ScopeNotice } from "@/components/features/ScopeNotice";

const NAMA: Record<string, string> = {
  "ktp-el": "KTP-el",
  kk: "Kartu Keluarga (KK)",
  akta: "Akta",
  "pindah-datang": "Pindah / Datang",
  ikd: "Identitas Kependudukan Digital (IKD)",
};

export default async function LayananPage({ params }: { params: Promise<{ kode: string }> }) {
  const { kode } = await params;
  const nama = NAMA[kode];
  if (!nama) notFound();
  // TODO: ambil dari modules/services-guide (hanya panduan terbit + bersumber).
  return (
    <div className="mx-auto max-w-4xl space-y-space-lg px-gutter-mobile py-space-xl sm:px-gutter">
      <h1 className="text-h1-mobile font-bold text-on-surface md:text-h1">{nama}</h1>
      <ScopeNotice variant="info" title="Catatan">
        Halaman ini hanya ringkasan. Detail prosedur, syarat, dan biaya mengacu pada peraturan berlaku.
      </ScopeNotice>
      <p className="text-body-lg">Panduan untuk layanan ini belum tersedia. Silakan hubungi kanal resmi Disdukcapil Kota Semarang.</p>
    </div>
  );
}
