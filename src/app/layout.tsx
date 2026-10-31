import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ConsentBanner } from "@/components/features/ConsentBanner";
import { LayoutSwitcher } from "@/components/features/LayoutSwitcher";

const font = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "Aruna | Portal Edukasi Layanan Disdukcapil Kota Semarang",
  description: "Informasi syarat, alur, biaya, dan waktu layanan administrasi kependudukan. Portal edukasi, bukan kanal pengajuan resmi.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={font.variable}>
      <body className="font-sans">
        <LayoutSwitcher>{children}</LayoutSwitcher>
        <ConsentBanner />
      </body>
    </html>
  );
}
