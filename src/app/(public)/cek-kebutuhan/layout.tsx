import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Cek Kebutuhanku",
  description: "Bantu menemukan berkas yang perlu disiapkan untuk layanan kependudukan.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
