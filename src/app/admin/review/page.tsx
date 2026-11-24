'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog';

interface ContentDraft {
  id: string;
  content_type: string;
  title: string;
  content: unknown;
  source_reference: string | null;
  status: string;
  created_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
}

export default function ContentReview() {
  const [drafts, setDrafts] = useState<ContentDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDraft, setSelectedDraft] = useState<ContentDraft | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadDrafts();
  }, []);

  async function loadDrafts() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/content-review');
      if (!res.ok) throw new Error('Failed to load drafts');
      const data = (await res.json()) as { drafts: ContentDraft[] };
      setDrafts(data.drafts);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleReview(action: 'approve' | 'reject') {
    if (!selectedDraft) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/content-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content_id: selectedDraft.id,
          action,
          note: reviewNote.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error('Failed to review content');
      setSelectedDraft(null);
      setReviewNote('');
      await loadDrafts();
    } catch (err) {
      alert((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="px-gutter-mobile py-space-lg text-body-md sm:px-gutter">Memuat...</p>;
  if (error) {
    return <p className="px-gutter-mobile py-space-lg text-body-md text-error sm:px-gutter">{error}</p>;
  }

  const draftOnly = drafts.filter((d) => d.status === 'draft');
  const reviewed = drafts.filter((d) => d.status !== 'draft');

  return (
    <div className="mx-auto w-full max-w-5xl px-gutter-mobile py-space-lg sm:px-gutter">
      <div className="mb-space-xl">
        <h1 className="text-h1-mobile font-bold text-on-surface sm:text-h1">Review Konten AI</h1>
        <p className="mt-space-xs text-body-md text-on-surface-variant">
          Konten buatan AI (FAQ, kuis, ringkasan) berstatus draf sampai disetujui.
        </p>
      </div>

      <section className="mb-space-xl space-y-space-md">
        <h2 className="text-h2 font-semibold text-on-surface">
          Menunggu Review ({draftOnly.length})
        </h2>
        {draftOnly.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">Tidak ada draf baru</p>
        ) : (
          <ul className="space-y-space-sm">
            {draftOnly.map((draft) => (
              <li key={draft.id}>
                <button
                  type="button"
                  onClick={() => setSelectedDraft(draft)}
                  className="min-h-touch w-full rounded-lg border border-neutral-border bg-surface p-space-md text-left transition-colors hover:border-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
                >
                  <span className="flex flex-col gap-space-sm sm:flex-row sm:items-start sm:justify-between">
                    <span className="min-w-0">
                      <span className="block break-words text-body-md font-semibold text-primary">
                        {draft.title}
                      </span>
                      <span className="block text-body-md text-on-surface-variant">
                        Tipe: {draft.content_type} • {new Date(draft.created_at).toLocaleDateString('id-ID')}
                      </span>
                      {draft.source_reference && (
                        <span className="block break-words text-body-md text-on-surface-variant">
                          Sumber: {draft.source_reference}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 rounded-md bg-primary px-space-md py-space-xs text-body-md text-on-primary">
                      Tinjau
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-space-md">
        <h2 className="text-h2 font-semibold text-on-surface">
          Riwayat Review ({reviewed.length})
        </h2>
        {reviewed.length === 0 ? (
          <p className="text-body-md text-on-surface-variant">Belum ada yang direview</p>
        ) : (
          <ul className="space-y-space-sm">
            {reviewed.slice(0, 10).map((draft) => (
              <li key={draft.id} className="rounded-lg border border-neutral-border bg-surface p-space-md">
                <p className="break-words text-body-md font-semibold text-on-surface">{draft.title}</p>
                <p className="text-body-md text-on-surface-variant">
                  Status:{' '}
                  <span
                    className={
                      draft.status === 'approved'
                        ? 'font-semibold text-success'
                        : 'font-semibold text-error'
                    }
                  >
                    {draft.status === 'approved' ? 'Disetujui' : 'Ditolak'}
                  </span>
                  {draft.reviewed_at && ` • ${new Date(draft.reviewed_at).toLocaleDateString('id-ID')}`}
                </p>
                {draft.review_note && (
                  <p className="mt-space-xs break-words text-body-md text-on-surface-variant">
                    Catatan: {draft.review_note}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Dialog
        open={!!selectedDraft}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDraft(null);
            setReviewNote('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selectedDraft?.title ?? 'Tinjau konten'}</DialogTitle>
          </DialogHeader>
          <DialogBody className="space-y-space-md">
            <p className="text-body-md text-on-surface-variant">
              Tipe: {selectedDraft?.content_type} •{' '}
              {selectedDraft && new Date(selectedDraft.created_at).toLocaleString('id-ID')}
            </p>

            <div className="rounded-lg border border-neutral-border bg-surface-container-low p-space-md">
              <h3 className="mb-space-xs text-label-md font-semibold text-on-surface">Konten:</h3>
              <pre className="max-w-full overflow-x-auto whitespace-pre-wrap break-words text-body-md text-on-surface">
                {JSON.stringify(selectedDraft?.content, null, 2)}
              </pre>
            </div>

            {selectedDraft?.source_reference && (
              <p className="break-words text-body-md text-on-surface-variant">
                <strong className="font-semibold text-on-surface">Referensi sumber:</strong>{' '}
                {selectedDraft.source_reference}
              </p>
            )}

            <div>
              <label htmlFor="review-note" className="mb-space-xs block text-label-md font-semibold text-on-surface">
                Catatan Review (opsional)
              </label>
              <textarea
                id="review-note"
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                className="min-h-touch w-full resize-y rounded-md border border-neutral-border bg-surface p-space-md text-body-md text-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-primary"
                rows={3}
                placeholder="Alasan setuju/tolak, saran perbaikan..."
              />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" onClick={() => handleReview('approve')} disabled={submitting}>
              {submitting ? 'Memproses...' : '✓ Setujui'}
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => handleReview('reject')}
              disabled={submitting}
            >
              {submitting ? 'Memproses...' : '✗ Tolak'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setSelectedDraft(null)}
              disabled={submitting}
            >
              Batal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
