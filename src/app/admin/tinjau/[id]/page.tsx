'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { 
  FileText, CheckCircle, XCircle, ChevronLeft, Loader2, 
  AlertTriangle, ExternalLink, Clock 
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

interface Chunk {
  id: string;
  content: string;
  section_ref: string | null;
}

interface SourceDetail {
  id: string;
  title: string;
  service_type_code: string;
  service_type_name: string;
  effective_date: string;
  document_number: string | null;
  document_date: string | null;
  responsible_person: string | null;
  topic_key: string | null;
  replaces_source_id: string | null;
  uploaded_by: string;
  uploaded_at: string;
  review_status: string;
  status: string;
  version: number;
  version_number: number;
  review_note: string | null;
  file_path: string;
}

export default function SourceReviewDetailPage() {
  const router = useRouter();
  const params = useParams();
  const sourceId = params.id as string;

  const [source, setSource] = useState<SourceDetail | null>(null);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [replacedSource, setReplacedSource] = useState<SourceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reviewNote, setReviewNote] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    checkRoleAndLoad();
  }, [sourceId]);

  async function checkRoleAndLoad() {
    try {
      const [roleRes, userRes] = await Promise.all([
        fetch('/api/auth/role'),
        fetch('/api/auth/me')
      ]);
      const roleData = await roleRes.json();
      const userData = await userRes.json();
      
      if (!roleData.role || !['reviewer', 'super_admin'].includes(roleData.role)) {
        router.push('/admin/sources');
        return;
      }
      
      setCurrentUserId(userData.user?.id || null);
      loadSource();
    } catch (err) {
      setError('Gagal memuat data');
      setLoading(false);
    }
  }

  async function loadSource() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/review-sources/${sourceId}`);
      if (!res.ok) {
        if (res.status === 404) {
          setError('Dokumen tidak ditemukan');
        } else {
          throw new Error('Failed to load');
        }
        return;
      }
      const data = await res.json();
      setSource(data.source);
      setChunks(data.chunks || []);
      setReplacedSource(data.replacedSource);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove() {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/review-sources/${sourceId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        toast.error(data.error || 'Gagal menyetujui');
        return;
      }
      
      toast.success('Dokumen berhasil disetujui');
      router.push('/admin/tinjau');
    } catch (err) {
      toast.error('Terjadi kesalahan');
    } finally {
      setSubmitting(false);
      setShowConfirm(false);
    }
  }

  async function handleReject() {
    if (!reviewNote.trim()) {
      toast.error('Catatan penolakan wajib diisi');
      return;
    }
    
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/review-sources/${sourceId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', note: reviewNote }),
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        toast.error(data.error || 'Gagal menolak');
        return;
      }
      
      toast.success('Dokumen ditolak');
      router.push('/admin/tinjau');
    } catch (err) {
      toast.error('Terjadi kesalahan');
    } finally {
      setSubmitting(false);
    }
  }

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

  if (loading) {
    return (
      <div className="min-h-screen bg-page-bg flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !source) {
    return (
      <div className="min-h-screen bg-page-bg flex flex-col items-center justify-center">
        <AlertTriangle className="w-12 h-12 text-warning mb-space-md" />
        <p className="text-body-lg text-on-surface mb-space-lg">{error || 'Dokumen tidak ditemukan'}</p>
        <Button onClick={() => router.push('/admin/tinjau')}>
          <ChevronLeft className="w-4 h-4 mr-1" />
          Kembali ke Antrean
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-page-bg">
      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden lg:flex lg:w-64 flex-col bg-surface border-r border-neutral-border min-h-screen">
          <div className="p-space-lg border-b border-neutral-border">
            <h1 className="text-label-lg font-bold text-on-surface flex items-center gap-space-sm">
              <FileText className="w-6 h-6 text-primary" />
              Admin Panel
            </h1>
          </div>
          <nav className="flex-1 p-space-md space-y-space-xs">
            <Link href="/admin/tinjau" className="flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-md text-label-sm text-on-surface-variant hover:bg-surface-container">
              <ChevronLeft className="w-4 h-4" />
              Kembali ke Antrean
            </Link>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 lg:ml-0 overflow-y-auto">
          <div className="mx-auto max-w-4xl px-gutter py-space-xl lg:px-space-xl">
            {/* Back Button Mobile */}
            <Button 
              variant="ghost" 
              onClick={() => router.push('/admin/tinjau')}
              className="lg:hidden mb-space-md"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Kembali
            </Button>

            {/* Header */}
            <div className="mb-space-xl">
              <div className="flex items-center gap-space-sm mb-space-xs">
                <span className="px-space-sm py-space-xs rounded-full bg-primary/10 text-primary text-label-sm font-medium">
                  {source.service_type_code}
                </span>
                <span className="text-label-sm text-on-surface-variant">
                  v{source.version_number}
                </span>
              </div>
              <h1 className="text-headline-lg font-bold text-on-surface">
                {source.title}
              </h1>
            </div>

            {/* Metadata */}
            <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg mb-space-lg">
              <h2 className="text-h3 font-semibold text-on-surface mb-space-md">Metadata Dokumen</h2>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-space-md text-body-md">
                <div>
                  <dt className="text-on-surface-variant">Nomor Dokumen</dt>
                  <dd className="font-medium text-on-surface">{source.document_number || '-'}</dd>
                </div>
                <div>
                  <dt className="text-on-surface-variant">Tanggal Dokumen</dt>
                  <dd className="font-medium text-on-surface">{source.document_date ? formatDate(source.document_date) : '-'}</dd>
                </div>
                <div>
                  <dt className="text-on-surface-variant">Penanggung Jawab</dt>
                  <dd className="font-medium text-on-surface">{source.responsible_person || '-'}</dd>
                </div>
                <div>
                  <dt className="text-on-surface-variant">Tanggal Berlaku</dt>
                  <dd className="font-medium text-on-surface">{formatDate(source.effective_date)}</dd>
                </div>
                <div>
                  <dt className="text-on-surface-variant">Topik</dt>
                  <dd className="font-medium text-on-surface">{source.topic_key || '-'}</dd>
                </div>
                <div>
                  <dt className="text-on-surface-variant">Diunggah</dt>
                  <dd className="font-medium text-on-surface">{formatDate(source.uploaded_at)}</dd>
                </div>
              </dl>

              {/* Replacement Info */}
              {source.replaces_source_id && replacedSource && (
                <div className="mt-space-md pt-space-md border-t border-neutral-border">
                  <p className="text-label-md text-on-surface-variant">
                    <strong>Mengganti versi:</strong> {replacedSource.title} (v{replacedSource.version_number})
                  </p>
                </div>
              )}

              {/* File Link */}
              <div className="mt-space-md pt-space-md border-t border-neutral-border">
                <a
                  href={source.file_path}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-space-sm text-primary hover:text-primary-hover"
                >
                  <ExternalLink className="w-4 h-4" />
                  Buka Berkas Asli
                </a>
              </div>
            </div>

            {/* Preview Chunks */}
            <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg mb-space-lg">
              <h2 className="text-h3 font-semibold text-on-surface mb-space-md">Pratinjau Konten</h2>
              {chunks.length === 0 ? (
                <p className="text-on-surface-variant">Belum ada konten terekstraksi</p>
              ) : (
                <div className="space-y-space-md max-h-[400px] overflow-y-auto">
                  {chunks.map((chunk, idx) => (
                    <div key={chunk.id} className="p-space-md bg-surface-container rounded-xl">
                      <p className="text-label-sm text-primary mb-space-xs">
                        Bagian {idx + 1}: {chunk.section_ref || '-'}
                      </p>
                      <p className="text-body-md text-on-surface whitespace-pre-line">
                        {chunk.content.slice(0, 500)}{chunk.content.length > 500 ? '...' : ''}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Rejection Note */}
            <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg mb-space-lg">
              <h2 className="text-h3 font-semibold text-on-surface mb-space-md">Tolak Dokumen</h2>
              <p className="text-body-md text-on-surface-variant mb-space-sm">
                Berikan catatan untuk editor agar bisa memperbaiki dokumen.
              </p>
              <Textarea
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Contoh: Dokumen terlalu panjang, perlu ringkasan. Sertakan nomor dokumen resmi."
                rows={4}
                className="mb-space-sm"
              />
            </div>

            {/* Actions */}
            {/* empat-eyes: dokumen milik reviewer tidak bisa disetujui */}
            {(() => {
              const isOwnDocument = source.uploaded_by === currentUserId;
              return (
                <div className="flex flex-col sm:flex-row gap-space-md">
                  <Button
                    onClick={handleReject}
                    disabled={submitting || !reviewNote.trim() || isOwnDocument}
                    variant="destructive"
                    className="min-h-[44px]"
                  >
                    <XCircle className="w-4 h-4 mr-2" />
                    Tolak
                  </Button>
                  <Button
                    onClick={() => setShowConfirm(true)}
                    disabled={submitting || isOwnDocument}
                    className="min-h-[44px]"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    {isOwnDocument ? 'Tidak Bisa Menyetujui Dokumen Sendiri' : 'Setuju & Aktifkan'}
                  </Button>
                </div>
              );
            })()}

            {/* Confirm Dialog */}
            {showConfirm && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="bg-surface rounded-2xl p-space-xl max-w-md w-full shadow-lg">
                  <h3 className="text-h3 font-semibold text-on-surface mb-space-md">
                    Konfirmasi Persetujuan
                  </h3>
                  <p className="text-body-md text-on-surface-variant mb-space-md">
                    Dokumen ini akan diaktifkan dan dipakai oleh chatbot. 
                    {source.replaces_source_id && ' Versi lama akan dinonaktifkan.'}
                  </p>
                  {source.replaces_source_id && (
                    <div className="bg-warning/10 border border-warning/30 rounded-xl p-space-md mb-space-md">
                      <p className="text-label-md text-on-surface">
                        <AlertTriangle className="w-4 h-4 inline mr-1" />
                        Versi lama akan dinonaktifkan!
                      </p>
                    </div>
                  )}
                  <div className="flex gap-space-md">
                    <Button
                      variant="secondary"
                      onClick={() => setShowConfirm(false)}
                      className="flex-1"
                    >
                      Batal
                    </Button>
                    <Button
                      onClick={handleApprove}
                      disabled={submitting}
                      className="flex-1"
                    >
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle className="w-4 h-4 mr-2" />}
                      Ya, Setuju
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}