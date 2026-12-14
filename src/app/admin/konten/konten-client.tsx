'use client';
/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- wilayah scroll tabel harus dapat difokus pengguna keyboard agar konten yang digeser dapat dijangkau tanpa mouse */

import { useState, useEffect, useCallback } from 'react';
import { Plus, Send, CheckCircle, XCircle, Pencil, Eye, Loader2, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogBody,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

type Status = 'draft' | 'in_review' | 'published' | 'rejected';
type Kind = 'artikel' | 'infografik' | 'video';

interface Content {
  id: string;
  kind: Kind;
  title: string;
  body: string;
  video_url: string | null;
  source_id: string | null;
  status: Status;
  generated_by_ai: boolean;
  created_by: string | null;
  review_note: string | null;
  updated_at: string;
}

interface SourceOption {
  id: string;
  title: string;
}

const statusConfig: Record<Status, { label: string; class: string }> = {
  draft: { label: 'Draf', class: 'bg-surface-container text-on-surface-variant' },
  in_review: { label: 'Menunggu Tinjauan', class: 'bg-secondary-fixed text-on-secondary-fixed-variant' },
  published: { label: 'Terbit', class: 'bg-success/10 text-success' },
  rejected: { label: 'Ditolak', class: 'bg-error-container text-on-error-container' },
};

const kindLabel: Record<Kind, string> = {
  artikel: 'Artikel',
  infografik: 'Infografik',
  video: 'Video',
};

const selectClass =
  'h-11 w-full rounded-lg border border-neutral-border bg-surface px-3 text-body-md text-on-surface';

const emptyForm = {
  kind: 'artikel' as Kind,
  title: '',
  body: '',
  sourceId: '',
  videoUrl: '',
};

export default function KontenClient({ role, userId }: { role: string; userId: string }) {
  const [items, setItems] = useState<Content[]>([]);
  const [sources, setSources] = useState<SourceOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [reviewing, setReviewing] = useState<Content | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const isEditor = role === 'editor';
  const isReviewer = role === 'reviewer';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const res = await fetch(`/api/content${qs}`);
      if (!res.ok) {
        toast.error('Gagal memuat daftar konten');
        setItems([]);
        return;
      }
      const data = await res.json();
      setItems(data.contents ?? []);
    } catch {
      toast.error('Gagal memuat daftar konten');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    fetch('/api/sources?status=active&limit=100')
      .then((r) => r.json())
      .then((d) => setSources(d.sources ?? []))
      .catch(() => {});
  }, []);

  const sourceTitle = (id: string | null) =>
    id ? (sources.find((s) => s.id === id)?.title ?? 'Sumber tidak aktif') : '-';

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (c: Content) => {
    setEditingId(c.id);
    setForm({
      kind: c.kind,
      title: c.title,
      body: c.body,
      sourceId: c.source_id ?? '',
      videoUrl: c.video_url ?? '',
    });
    setFormOpen(true);
  };

  const patch = async (id: string, payload: object, okMessage: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/content/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(okMessage);
        await load();
        return true;
      }
      toast.error(data.error || 'Gagal memproses konten');
      return false;
    } catch {
      toast.error('Gagal memproses konten');
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const input = {
      ...form,
      sourceId: form.sourceId || null,
      videoUrl: form.kind === 'video' ? form.videoUrl.trim() || null : null,
    };
    try {
      if (editingId) {
        const ok = await patch(editingId, { action: 'update', input }, 'Draf disimpan');
        if (ok) setFormOpen(false);
      } else {
        const res = await fetch('/api/content', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (data.success) {
          toast.success('Draf dibuat');
          setFormOpen(false);
          load();
        } else {
          toast.error(data.error || 'Gagal membuat draf');
        }
      }
    } catch {
      toast.error('Gagal menyimpan');
    } finally {
      setSaving(false);
    }
  };

  const decide = async (action: 'approve' | 'reject') => {
    if (!reviewing) return;
    const payload = action === 'approve' ? { action } : { action, note: rejectNote };
    const ok = await patch(
      reviewing.id,
      payload,
      action === 'approve' ? 'Konten diterbitkan' : 'Konten ditolak'
    );
    if (ok) {
      setReviewing(null);
      setRejectNote('');
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-gutter-mobile py-space-lg sm:px-gutter">
      <div className="mb-space-xl flex flex-col gap-space-md sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-headline-display font-bold text-on-surface">Konten Edukasi</h1>
          <p className="text-body-md text-on-surface-variant mt-space-xs">
            Artikel, infografik, dan video untuk Pusat Konten. Tidak ada konten yang terbit tanpa tinjauan reviewer.
          </p>
        </div>
        {isEditor && (
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4 mr-2" aria-hidden />
            Buat draf
          </Button>
        )}
      </div>

      <Card className="mb-space-lg">
        <CardContent className="p-space-md">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter status"
            className={`${selectClass} sm:w-56`}
          >
            <option value="all">Semua status</option>
            {Object.entries(statusConfig).map(([value, cfg]) => (
              <option key={value} value={value}>
                {cfg.label}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-space-xl text-center">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" aria-hidden />
              <p className="mt-space-md text-on-surface-variant">Memuat konten...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="p-space-3xl text-center">
              <FileText className="w-16 h-16 mx-auto text-on-surface-variant/50 mb-space-md" aria-hidden />
              <h2 className="text-h2 font-semibold text-on-surface">Belum ada konten</h2>
              <p className="text-body-md text-on-surface-variant mt-space-sm">
                {isEditor ? 'Mulai dengan membuat draf pertama.' : 'Belum ada konten pada status ini.'}
              </p>
            </div>
          ) : (
            <div
              className="overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Tabel konten. Geser horizontal untuk melihat kolom aksi."
            >
              <p className="px-space-md pt-space-sm text-label-md text-on-surface-variant sm:hidden">
                Geser tabel ke samping untuk melihat tombol aksi.
              </p>
              <table className="w-full min-w-[40rem]">
                <thead>
                  <tr className="bg-surface-container border-b border-neutral-border">
                    <th className="p-space-md text-left text-body-md font-semibold text-on-surface-variant">Judul</th>
                    <th className="p-space-md text-left text-body-md font-semibold text-on-surface-variant">Jenis</th>
                    <th className="p-space-md text-left text-body-md font-semibold text-on-surface-variant">Status</th>
                    <th className="p-space-md text-right text-body-md font-semibold text-on-surface-variant">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-border">
                  {items.map((c) => {
                    const own = c.created_by === userId;
                    const canEdit = isEditor && own && (c.status === 'draft' || c.status === 'rejected');
                    const canReview = isReviewer && c.status === 'in_review' && !own;
                    return (
                      <tr key={c.id}>
                        <td className="p-space-md">
                          <p className="text-body-md font-medium text-on-surface">{c.title}</p>
                          {c.generated_by_ai && (
                            <span className="text-body-md text-on-surface-variant">Dibuat dengan bantuan AI</span>
                          )}
                          {c.status === 'rejected' && c.review_note && (
                            <p className="text-body-md text-error mt-space-xs">Catatan: {c.review_note}</p>
                          )}
                        </td>
                        <td className="p-space-md text-label-md text-on-surface">{kindLabel[c.kind]}</td>
                        <td className="p-space-md">
                          <Badge className={statusConfig[c.status].class} variant="secondary">
                            {statusConfig[c.status].label}
                          </Badge>
                        </td>
                        <td className="p-space-md text-right">
                          <div className="flex items-center justify-end gap-space-sm">
                            {canEdit && (
                              <>
                                <Button variant="ghost" className="p-2" onClick={() => openEdit(c)} aria-label="Ubah draf">
                                  <Pencil className="w-4 h-4" aria-hidden />
                                </Button>
                                <Button
                                  variant="ghost"
                                  className="p-2"
                                  disabled={busyId === c.id || !c.source_id}
                                  title={!c.source_id ? 'Pilih sumber resmi dulu' : undefined}
                                  onClick={() => patch(c.id, { action: 'submit' }, 'Dikirim untuk ditinjau')}
                                  aria-label="Kirim untuk ditinjau"
                                >
                                  {busyId === c.id ? (
                                    <Loader2 className="w-4 h-4 animate-spin" />
                                  ) : (
                                    <Send className="w-4 h-4 text-primary" aria-hidden />
                                  )}
                                </Button>
                              </>
                            )}
                            {canReview && (
                              <Button variant="ghost" className="p-2" onClick={() => setReviewing(c)} aria-label="Tinjau konten">
                                <Eye className="w-4 h-4 text-primary" aria-hidden />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Form draf */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Ubah draf' : 'Buat draf'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="space-y-space-md">
              <div>
                <Label htmlFor="kind">Jenis</Label>
                <select
                  id="kind"
                  value={form.kind}
                  onChange={(e) => setForm({ ...form, kind: e.target.value as Kind })}
                  className={`${selectClass} mt-space-sm`}
                >
                  <option value="artikel">Artikel</option>
                  <option value="infografik">Infografik</option>
                  <option value="video">Video</option>
                </select>
              </div>
              <div>
                <Label htmlFor="title">Judul</Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, title: e.target.value })}
                  required
                  className="mt-space-sm"
                />
              </div>
              {form.kind === 'video' && (
                <div>
                  <Label htmlFor="videoUrl">Tautan video (YouTube atau Vimeo)</Label>
                  <Input
                    id="videoUrl"
                    type="url"
                    inputMode="url"
                    placeholder="https://www.youtube.com/watch?v=..."
                    value={form.videoUrl}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                      setForm({ ...form, videoUrl: e.target.value })
                    }
                    required
                    className="mt-space-sm"
                  />
                </div>
              )}
              <div>
                <Label htmlFor="body">
                  {form.kind === 'video' ? 'Ringkasan dan transkrip video' : 'Isi'}
                </Label>
                <Textarea
                  id="body"
                  rows={8}
                  value={form.body}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm({ ...form, body: e.target.value })}
                  required
                  className="mt-space-sm"
                />
                <p className="text-body-md text-on-surface-variant mt-space-xs">
                  {form.kind === 'video'
                    ? 'Tulis ringkasan dan transkrip agar video bisa diakses semua warga. '
                    : ''}
                  Jangan menulis NIK atau data pribadi warga.
                </p>
              </div>
              <div>
                <Label htmlFor="source">Sumber resmi (wajib sebelum dikirim untuk ditinjau)</Label>
                <select
                  id="source"
                  value={form.sourceId}
                  onChange={(e) => setForm({ ...form, sourceId: e.target.value })}
                  className={`${selectClass} mt-space-sm`}
                >
                  <option value="">Pilih sumber aktif</option>
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
              </div>
            </DialogBody>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Menyimpan...' : 'Simpan draf'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Tinjau (reviewer) */}
      <Dialog
        open={!!reviewing}
        onOpenChange={(open) => {
          if (!open) {
            setReviewing(null);
            setRejectNote('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tinjau konten</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {reviewing && (
              <div className="space-y-space-md">
                <div>
                  <p className="text-body-md text-on-surface-variant">{kindLabel[reviewing.kind]}</p>
                  <h2 className="text-h3 font-semibold text-on-surface">{reviewing.title}</h2>
                  <p className="text-body-md text-on-surface-variant mt-space-xs">
                    Sumber: {sourceTitle(reviewing.source_id)}
                  </p>
                  {reviewing.kind === 'video' &&
                    reviewing.video_url?.startsWith('https://') && (
                      <p className="text-body-md mt-space-sm">
                        Tautan video:{' '}
                        <a
                          href={reviewing.video_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="break-all text-primary underline"
                        >
                          {reviewing.video_url}
                        </a>
                      </p>
                    )}
                </div>
                {/* Teks biasa, bukan HTML, supaya aman dari XSS */}
                <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-xl border border-neutral-border p-space-md text-body-md">
                  {reviewing.body}
                </div>
                <div>
                  <Label htmlFor="rejectNote">Catatan (wajib bila menolak)</Label>
                  <Textarea
                    id="rejectNote"
                    rows={3}
                    value={rejectNote}
                    onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setRejectNote(e.target.value)}
                    className="mt-space-sm"
                  />
                </div>
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="destructive"
              disabled={busyId === reviewing?.id || rejectNote.trim().length < 5}
              onClick={() => decide('reject')}
            >
              <XCircle className="w-4 h-4 mr-2" aria-hidden />
              Tolak
            </Button>
            <Button disabled={busyId === reviewing?.id} onClick={() => decide('approve')}>
              <CheckCircle className="w-4 h-4 mr-2" aria-hidden />
              Setujui & terbitkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}