import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Pusat Konten",
  description: "Panduan, artikel, dan video edukasi layanan kependudukan Disdukcapil Kota Semarang.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
