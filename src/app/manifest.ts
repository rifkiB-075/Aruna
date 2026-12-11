import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Aruna — Portal Edukasi Disdukcapil Kota Semarang",
    short_name: "Aruna",
    description:
      "Portal edukasi layanan administrasi kependudukan. Pengajuan dokumen dilakukan melalui kanal resmi Disdukcapil.",
    lang: "id",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#004356",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
