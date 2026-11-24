import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="site-footer mt-auto border-t border-outline-variant bg-surface-container-low">
      <div className="mx-auto flex max-w-7xl flex-col gap-space-sm px-gutter-mobile py-space-md sm:flex-row sm:items-center sm:justify-between sm:px-gutter">
        <p className="text-body-md text-on-surface-variant">
          Portal Edukasi Mandiri Disdukcapil Kota Semarang
        </p>
        <nav aria-label="Tautan kaki halaman" className="flex flex-wrap items-center gap-space-md">
          <Link href="/privasi" className="inline-flex min-h-touch items-center text-body-md no-underline">
            Privasi
          </Link>
          <Link href="/konten" className="inline-flex min-h-touch items-center text-body-md no-underline">
            Panduan Layanan
          </Link>
        </nav>
      </div>
    </footer>
  );
}
