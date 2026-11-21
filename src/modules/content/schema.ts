import { z } from 'zod';

export const contentKindSchema = z.enum(['artikel', 'infografik', 'video']);

const VIDEO_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'vimeo.com',
  'www.vimeo.com',
  'player.vimeo.com',
];

function isAllowedVideoUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && VIDEO_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}

export const contentInputSchema = z
  .object({
    kind: contentKindSchema,
    title: z.string().trim().min(5, 'Judul minimal 5 karakter').max(150),
    body: z.string().trim().min(20, 'Isi minimal 20 karakter').max(20000),
    sourceId: z.string().uuid('Pilih sumber resmi').nullable(),
    videoUrl: z.string().trim().max(500).nullable().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.kind !== 'video') return;
    if (!val.videoUrl) {
      ctx.addIssue({ code: 'custom', path: ['videoUrl'], message: 'Tautan video wajib diisi' });
      return;
    }
    if (!isAllowedVideoUrl(val.videoUrl)) {
      ctx.addIssue({
        code: 'custom',
        path: ['videoUrl'],
        message: 'Tautan harus https dari YouTube atau Vimeo',
      });
    }
  })
  .transform((val) => ({
    ...val,
    videoUrl: val.kind === 'video' && val.videoUrl ? val.videoUrl : null,
  }));

export const rejectInputSchema = z.object({
  id: z.string().uuid(),
  note: z.string().trim().min(5, 'Catatan penolakan wajib diisi').max(1000),
});

export const idSchema = z.object({ id: z.string().uuid() });

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Data tidak valid';
}

export type ContentInput = z.infer<typeof contentInputSchema>;