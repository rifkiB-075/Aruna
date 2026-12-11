import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { LayoutSwitcher } from "@/components/features/LayoutSwitcher";
import { getSessionInfo } from "@/modules/auth";
import { getSiteUrl } from "@/lib/config/channel";

const font = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Aruna: Portal Edukasi Disdukcapil",
    template: "%s | Aruna",
  },
  description:
    "Portal untuk sosialisasi dan edukasi layanan administrasi kependudukan. Pengajuan dokumen dilakukan melalui kanal resmi Disdukcapil.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#004356",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionInfo();

  return (
    <html lang="id" className={font.className}>
      <body>
        <LayoutSwitcher
          adminRole={session?.role ?? undefined}
          userEmail={session?.email ?? null}
          isLoggedIn={session !== null}
        >
          {children}
        </LayoutSwitcher>
        <Toaster
          position="top-center"
          richColors
          closeButton
          toastOptions={{ className: "max-w-[calc(100vw-2rem)] text-body-md" }}
        />
      </body>
    </html>
  );
}
