import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_ID = /^[A-Za-z0-9_-]{6,20}$/;

function toEmbedUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.replace(/^www\./, '').replace(/^m\./, '');

    if (host === 'youtu.be') {
      const id = url.pathname.slice(1);
      return SAFE_ID.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const id =
        url.searchParams.get('v') ??
        url.pathname.match(/^\/(?:embed|shorts)\/([^/?]+)/)?.[1] ??
        null;
      return id && SAFE_ID.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const id = url.pathname.match(/(\d{5,})/)?.[1];
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

const kindLabel = { artikel: 'Artikel', infografik: 'Infografik', video: 'Video' } as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  if (!UUID.test(id)) return { title: 'Konten tidak ditemukan' };
  const supabase = await createClient();
  const { data } = await supabase
    .from('contents')
    .select('title, body')
    .eq('id', id)
    .eq('status', 'published')
    .maybeSingle();
  if (!data) return { title: 'Konten tidak ditemukan' };
  const bodyText = (data.body ?? '').replace(/\s+/g, ' ').trim();
  const description =
    bodyText && bodyText !== data.title ? bodyText.slice(0, 160) : `Konten edukasi layanan kependudukan: ${data.title}`;
  return { title: data.title, description };
}

export default async function KontenDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data } = await supabase
    .from('contents')
    .select('id, kind, title, body, video_url, updated_at')
    .eq('id', id)
    .eq('status', 'published')
    .maybeSingle();

  if (!data) notFound();

  const embed = data.kind === 'video' ? toEmbedUrl(data.video_url) : null;
  const date = new Date(data.updated_at).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="min-h-screen bg-page-bg">
      <div className="mx-auto max-w-3xl px-gutter py-space-xl lg:px-space-xl">
        <Link
          href="/konten"
          className="inline-flex min-h-[44px] items-center gap-space-sm text-primary underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Kembali ke Pusat Konten
        </Link>

        <article className="mt-space-md">
          <p className="text-label-md text-on-surface-variant">
            {kindLabel[data.kind as keyof typeof kindLabel]} • Diperbarui {date}
          </p>
          <h1 className="mt-space-xs text-h1 font-bold text-on-surface">{data.title}</h1>

          {data.kind === 'video' && (
            <div className="mt-space-lg">
              {embed && (
                <div className="aspect-video overflow-hidden rounded-2xl border border-neutral-border bg-black">
                  <iframe
                    src={embed}
                    title={data.title}
                    className="h-full w-full"
                    allow="accelerometer; encrypted-media; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              )}
              {data.video_url?.startsWith('https://') && (
                <a
                  href={data.video_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-space-sm inline-flex min-h-[44px] items-center gap-space-sm text-primary underline"
                >
                  <ExternalLink className="h-4 w-4" aria-hidden />
                  Buka video di tab baru
                </a>
              )}
            </div>
          )}

          {data.body.trim() !== data.title.trim() && (
            <div className="mt-space-lg whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-body-lg text-on-surface">
              {data.body}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}