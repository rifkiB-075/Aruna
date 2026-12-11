import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Verifikasi Klaim",
  description: "Periksa klaim tentang layanan kependudukan terhadap sumber resmi.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
