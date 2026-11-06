'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileText, Clock, ChevronRight, Loader2, Search, Filter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface SourceReview {
  id: string;
  title: string;
  service_type_code: string;
  service_type_name: string;
  effective_date: string;
  uploaded_by_email: string;
  uploaded_at: string;
  version_number: number;
}

export default function SourceReviewPage() {
  const router = useRouter();
  const [sources, setSources] = useState<SourceReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [serviceFilter, setServiceFilter] = useState('all');

  useEffect(() => {
    checkRoleAndLoad();
  }, []);

  async function checkRoleAndLoad() {
    try {
      const roleRes = await fetch('/api/auth/role');
      const roleData = await roleRes.json();
      
      if (!roleData.role || !['reviewer', 'super_admin'].includes(roleData.role)) {
        router.push('/admin/sources');
        return;
      }
      
      loadSources();
    } catch (err) {
      setError('Gagal memuat data');
      setLoading(false);
    }
  }

  async function loadSources() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/review-sources');
      if (!res.ok) throw new Error('Failed to load');
      const data = await res.json();
      setSources(data.sources || []);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const filteredSources = sources.filter((s) => {
    const matchesSearch =
      !searchQuery ||
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.service_type_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesService =
      serviceFilter === 'all' || s.service_type_code === serviceFilter;
    return matchesSearch && matchesService;
  });

  const serviceTypes = [...new Set(sources.map((s) => s.service_type_code))];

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
            <p className="text-label-sm text-on-surface-variant mt-space-xs">
              Disdukcapil Kota Semarang
            </p>
          </div>
          <nav className="flex-1 p-space-md space-y-space-xs">
            <a
              href="/admin"
              className="flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-md text-label-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
            >
              Dashboard
            </a>
            <Link
              href="/admin/sources"
              className="flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-md text-label-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
            >
              Kelola Sumber
            </Link>
            <Link
              href="/admin/tinjau"
              className="flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-md text-label-sm bg-primary text-on-primary"
            >
              <Clock className="w-5 h-5" />
              Tinjau Dokumen
            </Link>
            <Link
              href="/admin/review"
              className="flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-md text-label-sm text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
            >
              Tinjau Konten AI
            </Link>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 lg:ml-0 overflow-y-auto">
          <div className="mx-auto max-w-5xl px-gutter py-space-xl lg:px-space-xl">
            {/* Header */}
            <div className="mb-space-xl">
              <h1 className="text-headline-display font-bold text-on-surface">
                Tinjau Dokumen Sumber
              </h1>
              <p className="text-body-md text-on-surface-variant mt-space-xs">
                Periksa dan setuji dokumen sumber sebelum aktif di chatbot
              </p>
            </div>

            {/* Scope Notice */}
            <div className="mb-space-lg p-space-md bg-primary-fixed/10 border border-primary-fixed-dim rounded-xl">
              <p className="text-label-md text-on-primary-fixed">
                <strong>Catatan:</strong> Dokumen sumber adalah peraturan/SOP resmi.
                Anda sebagai reviewer bertanggung jawab atas kebenaran informasi yang akan dipakai chatbot.
              </p>
            </div>

            {/* Filters */}
            <div className="bg-surface rounded-2xl border border-neutral-border p-space-md mb-space-lg">
              <div className="flex flex-col sm:flex-row gap-space-md">
                <div className="relative flex-1">
                  <Search className="absolute left-space-md top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" />
                  <Input
                    type="search"
                    placeholder="Cari dokumen..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={serviceFilter} onValueChange={setServiceFilter}>
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Semua Layanan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Semua Layanan</SelectItem>
                    {serviceTypes.map((code) => (
                      <SelectItem key={code} value={code}>
                        {code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* List */}
            {error ? (
              <div className="text-center py-space-xl">
                <p className="text-danger-700">{error}</p>
              </div>
            ) : filteredSources.length === 0 ? (
              <div className="text-center py-space-3xl bg-surface rounded-2xl border border-neutral-border">
                <FileText className="w-16 h-16 mx-auto text-on-surface-variant/50 mb-space-md" />
                <h2 className="text-h2 font-semibold text-on-surface">
                  Tidak ada dokumen yang menunggu tinjauan
                </h2>
                <p className="text-body-md text-on-surface-variant mt-space-sm">
                  Semua dokumen sudah diproses atau belum ada yang diajukan untuk tinjauan.
                </p>
              </div>
            ) : (
              <div className="space-y-space-md" role="list">
                {filteredSources.map((source) => (
                  <article
                    key={source.id}
                    className="bg-surface rounded-2xl border border-neutral-border p-space-lg hover:shadow-card transition-shadow"
                    role="listitem"
                  >
                    <div className="flex items-start justify-between gap-space-md">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-space-sm mb-space-xs">
                          <span className="px-space-sm py-space-xs rounded-full bg-primary/10 text-primary text-label-sm font-medium">
                            {source.service_type_code}
                          </span>
                          <span className="text-label-sm text-on-surface-variant">
                            v{source.version_number}
                          </span>
                        </div>
                        <h3 className="text-h3 font-semibold text-on-surface mb-space-xs">
                          {source.title}
                        </h3>
                        <div className="flex flex-wrap gap-space-md text-label-sm text-on-surface-variant">
                          <span>Tgl Berlaku: {formatDate(source.effective_date)}</span>
                          <span>Diunggah: {formatDate(source.uploaded_at)}</span>
                        </div>
                      </div>
                      <Button
                        onClick={() => router.push(`/admin/tinjau/${source.id}`)}
                        className="shrink-0 min-h-[44px]"
                      >
                        Tinjau
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}