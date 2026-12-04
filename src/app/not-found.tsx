import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-surface px-gutter-mobile py-space-xl text-center sm:px-gutter">
      <p className="text-label-md font-semibold uppercase tracking-wide text-primary">
        Kesalahan 404
      </p>
      <h1 className="mt-space-sm text-h1 font-bold text-on-surface">
        Halaman tidak ditemukan
      </h1>
      <p className="mt-space-sm max-w-prose text-body-lg text-on-surface-variant">
        Alamat yang Anda buka tidak tersedia atau sudah dipindahkan. Anda dapat
        kembali ke beranda atau langsung bertanya ke asisten AI.
      </p>
      <div className="mt-space-lg flex w-full max-w-md flex-col gap-space-sm sm:flex-row">
        <Link
          href="/"
          className="inline-flex min-h-touch flex-1 items-center justify-center rounded-md bg-primary px-space-md py-space-sm text-body-md font-semibold text-on-primary no-underline hover:bg-primary-hover focus:outline-none focus:ring-2 focus:ring-primary"
        >
          Kembali ke beranda
        </Link>
        <Link
          href="/chat"
          className="inline-flex min-h-touch flex-1 items-center justify-center rounded-md border border-primary px-space-md py-space-sm text-body-md font-semibold text-primary no-underline hover:bg-surface-container focus:outline-none focus:ring-2 focus:ring-primary"
        >
          Buka asisten AI
        </Link>
      </div>
    </main>
  );
}
