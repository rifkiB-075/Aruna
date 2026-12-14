import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Tanya Asisten",
  description: "Tanya syarat dan alur layanan kependudukan dari sumber resmi Disdukcapil Kota Semarang.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
