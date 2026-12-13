'use client';
/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- wilayah scroll tabel harus dapat difokus pengguna keyboard agar konten yang digeser dapat dijangkau tanpa mouse */

import { useState, useEffect, useCallback } from 'react';
import { Sparkles, Upload, CheckCircle, XCircle, Eye, Loader2, ListChecks } from 'lucide-react';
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

interface SourceJoin {
  title?: string;
  effective_date?: string | null;
}

interface QuizQuestionAdmin {
  id: string;
  question: string;
  options: string[];
  answer_key: string;
  explanation: string;
  source_id: string;
  sources?: SourceJoin | SourceJoin[] | null;
}

interface QuizAdmin {
  id: string;
  title: string;
  status: Status;
  created_by: string | null;
  review_note: string | null;
  generated_by_ai: boolean;
  created_at: string | null;
  quiz_questions?: QuizQuestionAdmin[];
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

const selectClass =
  'h-11 w-full rounded-lg border border-neutral-border bg-surface px-3 text-body-md text-on-surface';

const MAX_UPLOAD_BYTES = 256 * 1024;

function sourceTitleOf(q: QuizQuestionAdmin): string {
  const src = Array.isArray(q.sources) ? q.sources[0] : q.sources;
  return src?.title ?? 'Sumber tidak terbaca';
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function normalizeSourceId(value: unknown): string {
  return typeof value === 'string'
    ? value.trim().replace(/^\{|\}$/g, '').trim().toLowerCase()
    : '';
}

/**
 * Siapkan JSON unggahan: terima alias snake_case dan normalkan UUID.
 * Bila editor memilih sumber pada form, pilihan itu dipakai untuk semua soal
 * (menang atas isi berkas) agar berkas lama berisi UUID contoh tidak gagal.
 * Tanpa pilihan, UUID valid dari berkas dipertahankan apa adanya.
 */
function prepareUploadPayload(
  parsed: unknown,
  selectedSourceId: string
): { payload: unknown } | { error: string } {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { error: 'Berkas harus berisi objek JSON dengan "title" dan "questions".' };
  }
  const top = { ...(parsed as Record<string, unknown>) };
  const selected = normalizeSourceId(selectedSourceId);
  const usableSelected = UUID_RE.test(selected) ? selected : '';

  if (usableSelected) {
    top.sourceId = usableSelected;
  } else if (top.sourceId === undefined && top.source_id !== undefined) {
    top.sourceId = top.source_id;
  }
  if (top.sourceId !== undefined) {
    top.sourceId = normalizeSourceId(top.sourceId);
  }

  if (!Array.isArray(top.questions)) return { payload: top };

  const questions: unknown[] = [];
  for (let i = 0; i < top.questions.length; i++) {
    const raw = top.questions[i];
    if (!raw || typeof raw !== 'object') {
      questions.push(raw);
      continue;
    }
    const q = { ...(raw as Record<string, unknown>) };
    if (q.answerKey === undefined && q.answer_key !== undefined) q.answerKey = q.answer_key;
    if (q.sourceId === undefined && q.source_id !== undefined) q.sourceId = q.source_id;
    const normalized = normalizeSourceId(q.sourceId);
    if (usableSelected) {
      q.sourceId = usableSelected;
    } else if (UUID_RE.test(normalized)) {
      q.sourceId = normalized;
    } else if (typeof top.sourceId === 'string' && UUID_RE.test(top.sourceId)) {
      q.sourceId = top.sourceId;
    } else {
      return {
        error: `Soal ke-${i + 1}: sourceId belum berupa UUID sumber aktif. Pilih sumber resmi pada form unggah ini, atau isi UUID sumber pada soal atau di tingkat kuis berkas.`,
      };
    }
    questions.push(q);
  }
  top.questions = questions;
  return { payload: top };
}

export default function KuisClient({ role, userId }: { role: string; userId: string }) {
  const [items, setItems] = useState<QuizAdmin[]>([]);
  const [sources, setSources] = useState<SourceOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');

  const [genSourceId, setGenSourceId] = useState('');
  const [genTitle, setGenTitle] = useState('');
  const [genTopic, setGenTopic] = useState('');
  const [genCount, setGenCount] = useState('5');
  const [generating, setGenerating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadSourceId, setUploadSourceId] = useState('');

  const [reviewing, setReviewing] = useState<QuizAdmin | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const isEditor = role === 'editor';
  const canReviewRole = role === 'reviewer' || role === 'super_admin';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const res = await fetch(`/api/admin/quiz${qs}`);
      if (!res.ok) {
        toast.error('Gagal memuat daftar kuis');
        setItems([]);
        return;
      }
      const data = await res.json();
      setItems(data.quizzes ?? []);
    } catch {
      toast.error('Gagal memuat daftar kuis');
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

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await fetch('/api/admin/quiz/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId: genSourceId,
          count: Number(genCount),
          title: genTitle.trim() || undefined,
          topic: genTopic.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Draf kuis dibuat. Menunggu tinjauan reviewer.');
        setGenTitle('');
        setGenTopic('');
        if (statusFilter !== 'in_review') setStatusFilter('in_review');
        else load();
      } else {
        toast.error(data.error || 'Gagal membuat soal');
      }
    } catch {
      toast.error('Gagal membuat soal');
    } finally {
      setGenerating(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error('Berkas JSON maksimal 256 KB');
      return;
    }
    setUploading(true);
    try {
      const text = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        toast.error('Berkas bukan JSON yang valid');
        return;
      }
      const prepared = prepareUploadPayload(parsed, uploadSourceId);
      if ('error' in prepared) {
        toast.error(prepared.error);
        return;
      }
      const res = await fetch('/api/admin/quiz/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(prepared.payload),
      });
      const data = await res.json();
      if (data.success) {
        toast.success('Kuis diunggah. Menunggu tinjauan reviewer.');
        if (statusFilter !== 'in_review') setStatusFilter('in_review');
        else load();
      } else {
        toast.error(data.error || 'Berkas soal tidak valid');
      }
    } catch {
      toast.error('Gagal mengunggah soal');
    } finally {
      setUploading(false);
    }
  };

  const decide = async (action: 'approve' | 'reject') => {
    if (!reviewing) return;
    setBusyId(reviewing.id);
    try {
      const res = await fetch(`/api/admin/quiz/${reviewing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(action === 'approve' ? { action } : { action, note: rejectNote }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(action === 'approve' ? 'Kuis diterbitkan' : 'Kuis ditolak');
        setReviewing(null);
        setRejectNote('');
        load();
      } else {
        toast.error(data.error || 'Gagal memproses kuis');
      }
    } catch {
      toast.error('Gagal memproses kuis');
    } finally {
      setBusyId(null);
    }
  };

  const canReviewQuiz = (q: QuizAdmin) =>
    canReviewRole && q.status === 'in_review' && q.created_by !== userId;

  return (
    <div className="mx-auto w-full max-w-7xl px-gutter-mobile py-space-lg sm:px-gutter">
      <div className="mb-space-xl">
        <h1 className="text-headline-display font-bold text-on-surface">Kuis Edukasi</h1>
        <p className="text-body-md text-on-surface-variant mt-space-xs">
          Soal dibuat dari sumber resmi aktif (dengan bantuan AI atau diunggah editor) dan hanya
          tayang setelah disetujui reviewer. Pembuat tidak boleh menyetujui kuisnya sendiri.
        </p>
      </div>

      {isEditor && (
        <div className="grid gap-space-lg lg:grid-cols-2 mb-space-lg">
          <Card>
            <CardContent className="p-space-md">
              <h2 className="text-h3 font-semibold text-on-surface flex items-center gap-space-sm">
                <Sparkles className="w-5 h-5 text-primary" aria-hidden /> Buat soal dari sumber
              </h2>
              <form onSubmit={handleGenerate} className="space-y-space-md mt-space-md">
                <div>
                  <Label htmlFor="genSource">Sumber resmi aktif</Label>
                  <select
                    id="genSource"
                    value={genSourceId}
                    onChange={(e) => setGenSourceId(e.target.value)}
                    className={`${selectClass} mt-space-sm`}
                    required
                  >
                    <option value="">Pilih sumber aktif</option>
                    {sources.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                  {sources.length === 0 && (
                    <p className="text-body-md text-on-surface-variant mt-space-xs">
                      Belum ada sumber aktif. Aktifkan dokumen resmi dulu di halaman Sumber.
                    </p>
                  )}
                </div>
                <div className="grid gap-space-md sm:grid-cols-2">
                  <div>
                    <Label htmlFor="genCount">Jumlah soal</Label>
                    <select
                      id="genCount"
                      value={genCount}
                      onChange={(e) => setGenCount(e.target.value)}
                      className={`${selectClass} mt-space-sm`}
                    >
                      <option value="3">3 soal</option>
                      <option value="5">5 soal</option>
                      <option value="10">10 soal</option>
                    </select>
                  </div>
                  <div>
                    <Label htmlFor="genTitle">Judul kuis (opsional)</Label>
                    <Input
                      id="genTitle"
                      value={genTitle}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setGenTitle(e.target.value)}
                      placeholder="Otomatis dari judul sumber"
                      className="mt-space-sm"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="genTopic">Topik khusus (opsional)</Label>
                  <Input
                    id="genTopic"
                    value={genTopic}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setGenTopic(e.target.value)}
                    placeholder="Mis. syarat dokumen, alur pengurusan"
                    className="mt-space-sm"
                  />
                </div>
                <Button type="submit" disabled={generating || !genSourceId} className="w-full min-h-[48px]">
                  {generating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden /> Membuat soal...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" aria-hidden /> Buat soal dari sumber
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-space-md">
              <h2 className="text-h3 font-semibold text-on-surface flex items-center gap-space-sm">
                <Upload className="w-5 h-5 text-primary" aria-hidden /> Unggah berkas soal (JSON)
              </h2>
              <p className="text-body-md text-on-surface-variant mt-space-sm">
                Berkas JSON berisi judul dan daftar soal. Setiap soal wajib bersumber dari sumber
                resmi aktif — cukup pilih sumber di bawah ini, atau isi `sourceId` (UUID sumber)
                pada tiap soal / sekali di tingkat kuis. Kunci jawaban harus sama persis dengan
                salah satu pilihan. Jangan menulis NIK atau data pribadi warga.
              </p>
              <div className="mt-space-md">
                <Label htmlFor="uploadSource">Sumber resmi untuk berkas ini</Label>
                <select
                  id="uploadSource"
                  value={uploadSourceId}
                  onChange={(e) => setUploadSourceId(e.target.value)}
                  className={`${selectClass} mt-space-sm`}
                >
                  <option value="">Tidak dipilih — pakai sourceId dari berkas</option>
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
                </select>
                <p className="text-body-md text-on-surface-variant mt-space-xs">
                  Dipakai untuk semua soal pada berkas ini. Kosongkan bila tiap soal sudah berisi
                  sourceId sendiri.
                </p>
              </div>
              <div className="mt-space-md">
                <Label htmlFor="quizFile">Berkas JSON soal</Label>
                <Input
                  id="quizFile"
                  type="file"
                  accept="application/json,.json"
                  onChange={handleUpload}
                  disabled={uploading}
                  className="mt-space-sm"
                />
                {uploading && (
                  <p className="text-body-md text-on-surface-variant mt-space-xs flex items-center gap-space-xs">
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> Mengunggah...
                  </p>
                )}
              </div>
              <details className="mt-space-md">
                <summary className="text-body-md font-medium text-primary cursor-pointer">
                  Lihat contoh format berkas
                </summary>
                <pre className="mt-space-sm overflow-x-auto whitespace-pre-wrap rounded-xl border border-neutral-border bg-surface-container-low p-space-md text-body-md">
{`{
  "title": "Kuis Layanan",
  "questions": [
    {
      "question": "Isi pertanyaan?",
      "options": ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
      "answerKey": "Pilihan A",
      "explanation": "Penjelasan sesuai sumber resmi."
    }
  ]
}`}
                </pre>
                <p className="text-body-md text-on-surface-variant mt-space-xs">
                  Tanpa pilihan sumber di form ini, tambahkan isian sourceId berisi UUID sumber
                  pada tiap soal, atau sekali di tingkat atas di samping title.
                </p>
              </details>
            </CardContent>
          </Card>
        </div>
      )}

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
              <p className="mt-space-md text-on-surface-variant">Memuat kuis...</p>
            </div>
          ) : items.length === 0 ? (
            <div className="p-space-3xl text-center">
              <ListChecks className="w-16 h-16 mx-auto text-on-surface-variant/50 mb-space-md" aria-hidden />
              <h2 className="text-h2 font-semibold text-on-surface">Belum ada kuis</h2>
              <p className="text-body-md text-on-surface-variant mt-space-sm">
                {isEditor
                  ? 'Buat soal dari sumber aktif atau unggah berkas JSON untuk memulai.'
                  : 'Belum ada kuis pada status ini.'}
              </p>
            </div>
          ) : (
            <div
              className="overflow-x-auto"
              tabIndex={0}
              role="region"
              aria-label="Tabel kuis. Geser horizontal untuk melihat kolom aksi."
            >
              <p className="px-space-md pt-space-sm text-label-md text-on-surface-variant sm:hidden">
                Geser tabel ke samping untuk melihat tombol aksi.
              </p>
              <table className="w-full min-w-[40rem]">
                <thead>
                  <tr className="bg-surface-container border-b border-neutral-border">
                    <th className="p-space-md text-left text-body-md font-semibold text-on-surface-variant">Judul</th>
                    <th className="p-space-md text-left text-body-md font-semibold text-on-surface-variant">Soal</th>
                    <th className="p-space-md text-left text-body-md font-semibold text-on-surface-variant">Status</th>
                    <th className="p-space-md text-right text-body-md font-semibold text-on-surface-variant">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-border">
                  {items.map((q) => (
                    <tr key={q.id}>
                      <td className="p-space-md">
                        <p className="text-body-md font-medium text-on-surface">{q.title}</p>
                        <p className="text-body-md text-on-surface-variant mt-space-xs">
                          {q.generated_by_ai ? 'Dibuat dengan bantuan AI • ' : 'Diunggah editor • '}
                          {q.quiz_questions?.[0] ? sourceTitleOf(q.quiz_questions[0]) : '-'}
                        </p>
                        {q.status === 'rejected' && q.review_note && (
                          <p className="text-body-md text-error mt-space-xs">Catatan: {q.review_note}</p>
                        )}
                      </td>
                      <td className="p-space-md text-label-md text-on-surface">{q.quiz_questions?.length ?? 0}</td>
                      <td className="p-space-md">
                        <Badge className={statusConfig[q.status].class} variant="secondary">
                          {statusConfig[q.status].label}
                        </Badge>
                      </td>
                      <td className="p-space-md text-right">
                        <Button variant="ghost" className="p-2" onClick={() => setReviewing(q)} aria-label="Tinjau kuis">
                          <Eye className="w-4 h-4 text-primary" aria-hidden />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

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
            <DialogTitle>Tinjau kuis</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {reviewing && (
              <div className="space-y-space-md">
                <div>
                  <h2 className="text-h3 font-semibold text-on-surface">{reviewing.title}</h2>
                  <p className="text-body-md text-on-surface-variant mt-space-xs">
                    {statusConfig[reviewing.status].label}
                    {reviewing.generated_by_ai ? ' • Dibuat dengan bantuan AI' : ' • Diunggah editor'}
                    {reviewing.created_by === userId ? ' • Buatan Anda' : ''}
                  </p>
                  {reviewing.status === 'rejected' && reviewing.review_note && (
                    <p className="text-body-md text-error mt-space-xs">Catatan penolakan: {reviewing.review_note}</p>
                  )}
                </div>
                <ol className="space-y-space-md">
                  {(reviewing.quiz_questions ?? []).map((item, idx) => (
                    <li
                      key={item.id}
                      className="rounded-xl border border-neutral-border p-space-md space-y-space-xs"
                    >
                      <p className="text-body-md font-medium text-on-surface">
                        {idx + 1}. {item.question}
                      </p>
                      <ul className="space-y-space-xs">
                        {item.options.map((opt) => (
                          <li
                            key={opt}
                            className={
                              opt === item.answer_key
                                ? 'text-body-md font-semibold text-success'
                                : 'text-body-md text-on-surface-variant'
                            }
                          >
                            {opt === item.answer_key ? '✓ ' : '• '}
                            {opt}
                          </li>
                        ))}
                      </ul>
                      <p className="text-body-md text-on-surface-variant">{item.explanation}</p>
                      <p className="text-body-md text-on-surface-variant">Sumber: {sourceTitleOf(item)}</p>
                    </li>
                  ))}
                </ol>
                {canReviewQuiz(reviewing) && (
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
                )}
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            {reviewing && canReviewQuiz(reviewing) ? (
              <>
                <Button
                  variant="destructive"
                  disabled={busyId === reviewing.id || rejectNote.trim().length < 5}
                  onClick={() => decide('reject')}
                >
                  <XCircle className="w-4 h-4 mr-2" aria-hidden /> Tolak
                </Button>
                <Button disabled={busyId === reviewing.id} onClick={() => decide('approve')}>
                  <CheckCircle className="w-4 h-4 mr-2" aria-hidden /> Setujui &amp; terbitkan
                </Button>
              </>
            ) : (
              <Button variant="secondary" onClick={() => setReviewing(null)}>
                Tutup
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
