import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Kuis Adminduk",
  description: "Uji pemahaman administrasi kependudukan dengan kuis edukasi bersumber resmi.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
