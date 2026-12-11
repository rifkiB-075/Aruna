import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Cek Hoaks",
  description: "Klarifikasi isu dan hoaks seputar layanan kependudukan berdasarkan rujukan resmi.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
