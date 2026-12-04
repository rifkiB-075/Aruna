import { Megaphone, ExternalLink } from 'lucide-react';
import { getOfficialChannel } from '@/lib/config/channel';

/**
 * TopScopeNotice: banner batas cakupan di atas halaman chat-first.
 * Sesuai Stitch beranda_aruna_chat_first_empty_state.
 */
export function TopScopeNotice() {
  const channel = getOfficialChannel();

  return (
    <div role="note" className="w-full bg-primary-fixed px-gutter-mobile py-space-sm shadow-sm sm:px-gutter">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-space-sm md:flex-row md:items-center">
        <div className="flex items-center gap-space-sm text-on-primary-fixed-variant">
          <Megaphone className="h-6 w-6 shrink-0" aria-hidden="true" />
          <p className="text-body-md text-on-surface">
            <strong className="font-semibold text-primary">Portal Edukasi Mandiri:</strong> Pengajuan resmi dokumen
            kependudukan tetap dilakukan via kanal resmi Disdukcapil (Sidnok / Loket TPDK Kecamatan).
          </p>
        </div>
        {channel.url ? (
          <a
            href={channel.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-space-xs rounded-lg px-space-xs py-1 text-label-md font-semibold text-primary underline underline-offset-4 hover:text-primary-hover focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
          >
            <span>Buka {channel.text}</span>
            <ExternalLink className="h-[18px] w-[18px]" aria-hidden="true" />
          </a>
        ) : (
          <span className="inline-flex min-h-[44px] items-center text-label-md font-semibold text-primary">
            Kanal resmi: {channel.text}
          </span>
        )}
      </div>
    </div>
  );
}
