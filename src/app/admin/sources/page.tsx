'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Upload,
  FileText,
  CheckCircle,
  XCircle,
  AlertCircle,
  Clock,
  Loader2,
  Search,
  ChevronLeft,
  ChevronRight,
  Send,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface Source {
  id: string;
  title: string;
  service_type_id: string;
  effective_date: string;
  status: 'draft' | 'ready_for_review' | 'active' | 'inactive' | 'rejected';
  processing: 'pending' | 'processing' | 'ready' | 'failed';
  version: number;
  uploaded_at: string;
  uploaded_by: string;
  approved_by: string | null;
  review_note: string | null;
}

interface ServiceType {
  id: string;
  code: string;
  name: string;
}

const statusConfig = {
  draft: { label: 'Draf', class: 'bg-neutral-100 text-neutral-700', icon: FileText },
  ready_for_review: { label: 'Siap Ditinjau', class: 'bg-blue-100 text-blue-700', icon: Clock },
  active: { label: 'Aktif', class: 'bg-green-100 text-green-700', icon: CheckCircle },
  inactive: { label: 'Nonaktif', class: 'bg-orange-100 text-orange-700', icon: XCircle },
  rejected: { label: 'Ditolak', class: 'bg-red-100 text-red-700', icon: AlertCircle },
};

const processingConfig = {
  pending: { label: 'Menunggu', class: 'bg-neutral-100 text-neutral-700' },
  processing: { label: 'Diproses', class: 'bg-blue-100 text-blue-700' },
  ready: { label: 'Siap', class: 'bg-green-100 text-green-700' },
  failed: { label: 'Gagal', class: 'bg-red-100 text-red-700' },
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function SourcesPage() {
  const [sources, setSources] = useState<Source[]>([]);
  const [serviceTypes, setServiceTypes] = useState<ServiceType[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | string>('all');
  const [serviceTypeFilter, setServiceTypeFilter] = useState<'all' | string>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [selectedSource, setSelectedSource] = useState<Source | null>(null);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'deactivate' | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [submittingReview, setSubmittingReview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    serviceTypeId: "",
  });

  const fetchSources = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: '20',
        offset: String((page - 1) * 20),
      });
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (serviceTypeFilter !== 'all') params.set('serviceTypeId', serviceTypeFilter);

      const res = await fetch(`/api/sources?${params}`);
      const data = await res.json();
      if (data.sources) {
        setSources(data.sources);
        // Estimate total pages (simplified)
        setTotalPages(Math.ceil(data.sources.length / 20) || 1);
      }
    } catch (error) {
      console.error('Fetch sources error:', error);
      toast.error('Gagal memuat daftar dokumen');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, serviceTypeFilter]);

  const fetchServiceTypes = useCallback(async () => {
    try {
      const res = await fetch('/api/service-types');
      const data = await res.json();
      if (data.serviceTypes) setServiceTypes(data.serviceTypes);
    } catch (error) {
      console.error('Fetch service types error:', error);
    }
  }, []);

  useEffect(() => {
    fetchSources();
    fetchServiceTypes();
  }, [fetchSources, fetchServiceTypes]);

  const handleUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setUploading(true);

    const formFormData = new FormData(event.currentTarget);
    // Add serviceTypeId from controlled select
    formFormData.set("serviceTypeId", formData.serviceTypeId);
    try {
      const res = await fetch('/api/ingest', {
        method: 'POST',
        body: formFormData,
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Dokumen diunggah (${data.chunkCount} chunk)`);
        (event.target as HTMLFormElement).reset();
        setFormData({ serviceTypeId: "" });
        fetchSources();
      } else {
        toast.error(data.error || 'Gagal mengunggah dokumen');
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Gagal mengunggah dokumen');
    } finally {
      setUploading(false);
    }
  };

  const handleAction = async () => {
    if (!selectedSource || !actionType) return;

    try {
      const res = await fetch(`/api/sources/${selectedSource.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: actionType, reviewNote: reviewNote || undefined }),
      });
      const data = await res.json();
      if (data.success) {
        toast.success(`Dokumen ${actionType === 'approve' ? 'disetujui' : actionType === 'reject' ? 'ditolak' : 'dinonaktifkan'}`);
        setActionDialogOpen(false);
        setSelectedSource(null);
        setActionType(null);
        setReviewNote('');
        fetchSources();
      } else {
        toast.error(data.error || 'Gagal memperbarui dokumen');
      }
    } catch (error) {
      console.error('Action error:', error);
      toast.error('Gagal memperbarui dokumen');
    }
  };

  const openActionDialog = (source: Source, action: 'approve' | 'reject' | 'deactivate') => {
    setSelectedSource(source);
    setActionType(action);
    setActionDialogOpen(true);
  };

  const handleSubmitToReview = async (sourceId: string) => {
    setSubmittingReview(sourceId);
    try {
      const res = await fetch(`/api/sources/${sourceId}`, { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        toast.success('Dokumen diajukan untuk ditinjau');
        fetchSources();
      } else {
        toast.error(data.error || 'Gagal mengajukan dokumen');
      }
    } catch (error) {
      console.error('Submit error:', error);
      toast.error('Gagal mengajukan dokumen');
    } finally {
      setSubmittingReview(null);
    }
  };

  const filteredSources = sources.filter((s) => {
    const matchesSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-page-bg">
      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden lg:flex lg:w-64 flex-col bg-surface border-r border-neutral-border min-h-screen">
          <div className="p-space-lg border-b border-neutral-border">
            <h1 className="text-label-lg font-bold text-on-surface flex items-center gap-space-sm">
              <Shield className="w-6 h-6 text-primary" aria-hidden />
              Admin Panel
            </h1>
            <p className="text-label-sm text-on-surface-variant mt-space-xs">Disdukcapil Kota Semarang</p>
          </div>
          <nav className="flex-1 p-space-md space-y-space-xs overflow-y-auto">
            <a href="/admin" className="flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-md text-label-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors">
              <BarChart3 className="w-5 h-5" aria-hidden />
              Dashboard
            </a>
            <a href="/admin/sources" className="flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-md text-label-sm bg-primary text-on-primary shadow-card">
              <FileText className="w-5 h-5" aria-hidden />
              Kelola Sumber
            </a>
            <Link href="/admin/tinjau" className="flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-md text-label-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors">
              <Clock className="w-5 h-5" aria-hidden />
              Tinjau Dokumen
            </Link>
            <a href="/admin/review" className="flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-md text-label-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface transition-colors">
              <CheckCircle className="w-5 h-5" aria-hidden />
              Tinjau Konten AI
            </a>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 lg:ml-0 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-gutter py-space-xl lg:px-space-xl">
            {/* Header */}
            <div className="mb-space-xl">
              <h1 className="text-headline-display font-bold text-on-surface">Kelola Dokumen Sumber</h1>
              <p className="text-body-md text-on-surface-variant mt-space-xs">
                Unggah, tinjau, dan kelola dokumen sumber resmi untuk basis pengetahuan Aruna
              </p>
            </div>

            {/* Scope Notice */}
            <div className="mb-space-lg p-space-md bg-primary-fixed/10 border border-primary-fixed-dim rounded-xl">
              <p className="text-label-md text-on-primary-fixed">
                <strong>Catatan:</strong> &quot;Dokumen sumber&quot; = peraturan/SOP resmi untuk basis pengetahuan chatbot.
                Bukan dokumen kependudukan warga. Hanya <strong>Penyetuju (reviewer)</strong> yang dapat mengaktifkan dokumen.
              </p>
            </div>

            {/* Upload Form */}
            <Card className="mb-space-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-space-sm">
                  <Upload className="w-5 h-5" aria-hidden />
                  Unggah Dokumen Baru
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpload} className="space-y-space-md max-w-2xl">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
                    <div>
                      <Label htmlFor="file">File (PDF, DOCX, TXT, MD - max 10MB)</Label>
                      <Input id="file" type="file" name="file" accept=".pdf,.docx,.txt,.md" required className="mt-space-sm" />
                    </div>
                    <div>
                      <Label htmlFor="title">Judul Dokumen</Label>
                      <Input id="title" name="title" placeholder="Contoh: Peraturan Walikota No. 12 Tahun 2024" required className="mt-space-sm" />
                    </div>
                    <div>
                      <Label htmlFor="serviceTypeId">Jenis Layanan</Label>
                      <Select value={formData.serviceTypeId} onValueChange={(v) => setFormData({ ...formData, serviceTypeId: v })}>
                        <SelectTrigger className="mt-space-sm">
                          <SelectValue placeholder="Pilih layanan" />
                        </SelectTrigger>
                        <SelectContent>
                          {serviceTypes.map((st) => (
                            <SelectItem key={st.id} value={st.id}>
                              {st.code} - {st.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="effectiveDate">Tanggal Berlaku</Label>
                      <Input id="effectiveDate" name="effectiveDate" type="date" required className="mt-space-sm" />
                    </div>
                    <div>
                      <Label htmlFor="documentNumber">Nomor Dokumen (opsional)</Label>
                      <Input id="documentNumber" name="documentNumber" placeholder="Contoh: 12/2024" className="mt-space-sm" />
                    </div>
                    <div>
                      <Label htmlFor="documentDate">Tanggal Dokumen (opsional)</Label>
                      <Input id="documentDate" name="documentDate" type="date" className="mt-space-sm" />
                    </div>
                  </div>
                  <Button type="submit" className="w-full sm:w-auto" disabled={uploading}>
                    {uploading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Upload className="w-4 h-4 mr-2" />}
                    {uploading ? 'Mengunggah...' : 'Unggah & Proses'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Filters */}
            <Card className="mb-space-lg">
              <CardContent className="p-space-md">
                <div className="flex flex-col sm:flex-row gap-space-md">
                  <div className="relative flex-1">
                    <Search className="absolute left-space-md top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" aria-hidden />
                    <Input
                      type="search"
                      placeholder="Cari judul dokumen..."
                      value={searchQuery}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue placeholder="Semua Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Status</SelectItem>
                      <SelectItem value="draft">Draf</SelectItem>
                      <SelectItem value="ready_for_review">Siap Ditinjau</SelectItem>
                      <SelectItem value="active">Aktif</SelectItem>
                      <SelectItem value="inactive">Nonaktif</SelectItem>
                      <SelectItem value="rejected">Ditolak</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={serviceTypeFilter} onValueChange={setServiceTypeFilter}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue placeholder="Semua Layanan" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Semua Layanan</SelectItem>
                      {serviceTypes.map((st) => (
                        <SelectItem key={st.id} value={st.id}>
                          {st.code} - {st.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Sources Table */}
            <Card>
              <CardContent className="p-0">
                {loading ? (
                  <div className="p-space-xl text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" aria-hidden />
                    <p className="mt-space-md text-on-surface-variant">Memuat dokumen...</p>
                  </div>
                ) : filteredSources.length === 0 ? (
                  <div className="p-space-3xl text-center">
                    <FileText className="w-16 h-16 mx-auto text-on-surface-variant/50 mb-space-md" aria-hidden />
                    <h3 className="text-h2 font-semibold text-on-surface">Tidak ada dokumen</h3>
                    <p className="text-body-md text-on-surface-variant mt-space-sm">
                      {searchQuery || statusFilter !== 'all' || serviceTypeFilter !== 'all'
                        ? 'Coba ubah filter atau hapus pencarian'
                        : 'Belum ada dokumen sumber diunggah'}
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full" role="table">
                      <thead>
                        <tr className="bg-surface-container border-b border-neutral-border">
                          <th className="p-space-md text-left text-label-sm font-semibold text-on-surface-variant">Judul</th>
                          <th className="p-space-md text-left text-label-sm font-semibold text-on-surface-variant">Layanan</th>
                          <th className="p-space-md text-left text-label-sm font-semibold text-on-surface-variant">Tgl Berlaku</th>
                          <th className="p-space-md text-left text-label-sm font-semibold text-on-surface-variant">Status</th>
                          <th className="p-space-md text-left text-label-sm font-semibold text-on-surface-variant">Pemrosesan</th>
                          <th className="p-space-md text-left text-label-sm font-semibold text-on-surface-variant">Diunggah</th>
                          <th className="p-space-md text-right text-label-sm font-semibold text-on-surface-variant">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-border">
                        {filteredSources.map((source) => {
                          const statusCfg = statusConfig[source.status];
                          const StatusIcon = statusCfg.icon;
                          const procCfg = processingConfig[source.processing];
                          const serviceType = serviceTypes.find((st) => st.id === source.service_type_id);
                          return (
                            <tr key={source.id} className="hover:bg-surface-container/50 transition-colors">
                              <td className="p-space-md">
                                <p className="text-body-md font-medium text-on-surface truncate max-w-xs">{source.title}</p>
                                <p className="text-label-sm text-on-surface-variant">v{source.version}</p>
                              </td>
                              <td className="p-space-md">
                                <span className="px-space-sm py-space-xs rounded-full bg-surface-container text-label-sm text-on-surface">
                                  {serviceType ? `${serviceType.code}` : source.service_type_id.slice(0, 8)}
                                </span>
                              </td>
                              <td className="p-space-md text-label-md text-on-surface">
                                {formatDate(source.effective_date)}
                              </td>
                              <td className="p-space-md">
                                <Badge className={statusCfg.class} variant="secondary">
                                  <StatusIcon className="w-3 h-3 mr-1" aria-hidden />
                                  {statusCfg.label}
                                </Badge>
                              </td>
                              <td className="p-space-md">
                                <Badge className={procCfg.class} variant="secondary">
                                  {procCfg.label}
                                </Badge>
                              </td>
                              <td className="p-space-md text-label-sm text-on-surface-variant">
                                {formatDate(source.uploaded_at)}
                              </td>
                              <td className="p-space-md text-right">
                                <div className="flex items-center justify-end gap-space-sm">
                                  {/* Submit to Review - hanya untuk draft atau failed */}
                                  {(source.status === 'draft' || source.processing === 'failed') && (
                                    <Button
                                      variant="ghost"
                                      className="p-2"
                                      onClick={() => handleSubmitToReview(source.id)}
                                      disabled={submittingReview === source.id}
                                      aria-label="Ajukan untuk ditinjau"
                                    >
                                      {submittingReview === source.id ? (
                                        <Loader2 className="w-4 h-4 animate-spin text-primary" />
                                      ) : (
                                        <Send className="w-4 h-4 text-primary" aria-hidden />
                                      )}
                                    </Button>
                                  )}
                                  <Button
                                    variant="ghost"
                                    className={`p-2 ${source.status !== 'ready_for_review' ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    onClick={() => openActionDialog(source, 'approve')}
                                    disabled={source.status !== 'ready_for_review'}
                                    aria-label="Setujui dokumen"
                                  >
                                    <CheckCircle className="w-4 h-4 text-success" aria-hidden />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    className={`p-2 ${source.status !== 'ready_for_review' ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    onClick={() => openActionDialog(source, 'reject')}
                                    disabled={source.status !== 'ready_for_review'}
                                    aria-label="Tolak dokumen"
                                  >
                                    <XCircle className="w-4 h-4 text-error" aria-hidden />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    className={`p-2 ${source.status !== 'active' ? 'opacity-50 cursor-not-allowed' : ''}`}
                                    onClick={() => openActionDialog(source, 'deactivate')}
                                    disabled={source.status !== 'active'}
                                    aria-label="Nonaktifkan dokumen"
                                  >
                                    <Clock className="w-4 h-4 text-warning" aria-hidden />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="p-space-md border-t border-neutral-border flex items-center justify-between">
                    <p className="text-label-sm text-on-surface-variant">
                      Halaman {page} dari {totalPages}
                    </p>
                    <div className="flex gap-space-sm">
                      <Button
                        variant="ghost"
                        className="text-sm"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                      >
                        <ChevronLeft className="w-4 h-4" aria-hidden />
                        Sebelumnya
                      </Button>
                      <Button
                        variant="ghost"
                        className="text-sm"
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        disabled={page === totalPages}
                      >
                        Selanjutnya
                        <ChevronRight className="w-4 h-4" aria-hidden />
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>

      {/* Action Dialog */}
      <Dialog open={actionDialogOpen} onOpenChange={setActionDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' && 'Setujui Dokumen'}
              {actionType === 'reject' && 'Tolak Dokumen'}
              {actionType === 'deactivate' && 'Nonaktifkan Dokumen'}
            </DialogTitle>
          </DialogHeader>
          {selectedSource && (
            <div className="space-y-space-md py-space-md">
              <p className="text-body-md text-on-surface">
                {actionType === 'approve' && 'Mengaktifkan dokumen ini akan membuatnya tersedia untuk chatbot. Versi lama (jika ada) akan otomatis dinonaktifkan.'}
                {actionType === 'reject' && 'Dokumen akan dikembalikan ke editor dengan catatan penolakan. Editor dapat memperbaiki dan mengajukan ulang.'}
                {actionType === 'deactivate' && 'Dokumen akan dinonaktifkan dan tidak lagi dipakai chatbot. Arsip tetap disimpan untuk audit.'}
              </p>
              <div>
                <Label htmlFor="reviewNote">Catatan Tinjauan {actionType === 'reject' ? '(Wajib)' : '(Opsional)'}</Label>
                <Textarea
                  id="reviewNote"
                  value={reviewNote}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setReviewNote(e.target.value)}
                  placeholder={actionType === 'reject' ? 'Alasan penolakan (wajib diisi)' : 'Catatan untuk editor/admin lain'}
                  className="mt-space-sm"
                  rows={3}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="secondary" onClick={() => setActionDialogOpen(false)}>
              Batal
            </Button>
            <Button
              variant={actionType === 'reject' ? 'destructive' : actionType === 'deactivate' ? 'secondary' : 'primary'}
              onClick={handleAction}
              disabled={actionType === 'reject' && !reviewNote.trim()}
            >
              {actionType === 'approve' && 'Setujui & Aktifkan'}
              {actionType === 'reject' && 'Tolak'}
              {actionType === 'deactivate' && 'Nonaktifkan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Import missing icons
import { Shield, BarChart3 } from 'lucide-react';