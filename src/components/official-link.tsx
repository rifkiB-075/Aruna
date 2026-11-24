import { ExternalLink } from "lucide-react";

interface OfficialLinkProps {
  href: string;
  label?: string;
}

/**
 * Link ke kanal resmi Disdukcapil dengan verifikasi domain whitelist.
 * ponytail: domain whitelist dari env, visual design final.
 */
export function OfficialLink({ href, label = "Kunjungi Kanal Resmi" }: OfficialLinkProps) {
  // Whitelist domain (ponytail: pindah ke env/config)
  const allowedDomains = ["semarangkota.go.id", "play.google.com"];
  
  try {
    const url = new URL(href);
    const isAllowed = allowedDomains.some((domain) => 
      url.hostname === domain || url.hostname.endsWith(`.${domain}`)
    );

    if (!isAllowed) {
      console.warn(`Domain tidak diizinkan: ${url.hostname}`);
      return null;
    }
  } catch {
    console.warn(`URL tidak valid: ${href}`);
    return null;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-touch items-center gap-space-xs rounded-md text-body-md text-primary hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
    >
      {label}
      <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
    </a>
  );
}
