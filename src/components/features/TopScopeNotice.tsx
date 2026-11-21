import { Megaphone, ExternalLink } from 'lucide-react';

/**
 * TopScopeNotice: banner batas cakupan di atas halaman chat-first.
 * Sesuai Stitch beranda_aruna_chat_first_empty_state.
 */
export function TopScopeNotice() {
  return (
    <div role="note" className="w-full bg-primary-fixed px-space-md py-space-sm shadow-sm flex items-center justify-between">
      <div className="max-w-6xl mx-auto w-full flex flex-col md:flex-row items-start md:items-center justify-between gap-space-sm">
        <div className="flex items-center gap-space-sm text-on-primary-fixed-variant">
          <Megaphone className="w-6 h-6 shrink-0" aria-hidden="true" />
          <p className="text-body-md text-on-surface">
            <strong className="font-semibold text-primary">Portal Edukasi Mandiri:</strong> Pengajuan resmi dokumen kependudukan tetap dilakukan via kanal resmi Disdukcapil (Sidnok / Loket TPDK Kecamatan).
          </p>
        </div>
        <a
          href="https://sidnok.semarangkota.go.id"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-space-xs text-label-md font-semibold text-primary hover:text-primary-hover underline underline-offset-4 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-lg py-1 px-space-xs min-h-[44px]"
        >
          <span>Buka Sidnok (Kanal Resmi)</span>
          <ExternalLink className="w-[18px] h-[18px]" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
