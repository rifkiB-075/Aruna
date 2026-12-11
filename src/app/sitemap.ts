import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/config/channel";

const PUBLIC_PATHS = [
  "/",
  "/chat",
  "/cek-kebutuhan",
  "/cek-hoaks",
  "/hoaks",
  "/kuis",
  "/konten",
  "/layanan/ktp-el",
  "/layanan/kk",
  "/layanan/akta",
  "/layanan/pindah-datang",
  "/layanan/ikd",
  "/login",
  "/privasi",
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  return PUBLIC_PATHS.map((path) => ({
    url: `${base}${path}`,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
