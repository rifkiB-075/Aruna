import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import { LayoutSwitcher } from "@/components/features/LayoutSwitcher";
import { themeInitScript } from "@/components/features/theme";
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#004356" },
    { media: "(prefers-color-scheme: dark)", color: "#101a1f" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getSessionInfo();
  // Nonce CSP dari middleware; script init tema hanya boleh jalan dengan nonce ini.
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="id" className={font.className} suppressHydrationWarning>
      <head>
        {/* Pasang class tema sebelum paint pertama agar tidak ada kedipan terang.
            Nonce CSP dari middleware (script inline tanpa nonce diblokir CSP).
            suppressHydrationWarning pada elemen ini sendiri: React mengosongkan
            atribut nonce di HTML server sehingga selalu terdeteksi mismatch. */}
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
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
