import { notFound } from "next/navigation";
import Link from "next/link";
import { getOfficialChannel } from "@/lib/config/channel";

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
  const channel = getOfficialChannel();
  // TODO: ambil dari modules/services-guide (hanya panduan terbit + bersumber).
  return (
    <div className="mx-auto max-w-4xl space-y-space-lg px-gutter-mobile py-space-xl sm:px-gutter">
      <h1 className="text-h1-mobile font-bold text-on-surface md:text-h1">{nama}</h1>
      <p className="text-body-lg text-on-surface-variant">
        Panduan tertulis untuk layanan ini belum tersedia di Aruna. Untuk syarat dan alur resmi,
        tanyakan lewat Asisten Aruna atau hubungi kanal resmi Disdukcapil Kota Semarang: {channel.text}.
        {channel.url && (
          <>
            {" "}
            <a href={channel.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">
              Buka kanal resmi
            </a>
          </>
        )}
      </p>
      <div className="flex flex-wrap gap-space-md">
        <Link
          href={`/chat?q=Apa syarat dan alur layanan ${nama}?`}
          className="inline-flex min-h-touch items-center rounded-xl bg-primary px-space-md py-space-sm font-semibold text-on-primary no-underline hover:bg-primary-hover focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
        >
          Tanya Asisten Aruna
        </Link>
        <Link
          href="/konten"
          className="inline-flex min-h-touch items-center rounded-xl border border-neutral-border bg-surface-container px-space-md py-space-sm font-semibold text-on-surface no-underline hover:bg-surface-container-high focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
        >
          Baca Panduan Layanan
        </Link>
      </div>
    </div>
  );
}
