'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  MessageSquare, TrendingUp, AlertTriangle, 
  Clock, Search, Eye, 
  CheckCircle, 
  BarChart3, PieChart, Activity, Shield
} from 'lucide-react';
import { ScopeNotice } from '@/components/features/ScopeNotice';
import { PiiWarning } from '@/components/features/PiiWarning';
import { NewChatButton } from '@/components/features/NewChatButton';
import { Button } from '@/components/ui/button';

interface Analytics {
  totalChats: number;
  answeredCount: number;
  unansweredCount: number;
  answeredRate: number;
  topTopics: Array<{ topic: string; count: number }>;
  unansweredQuestions: Array<{ id: string; question: string; count: number; created_at: string; status: string }>;
  reports: Array<{ id: string; reason: string; status: string; created_at: string }>;
}

const emptyAnalytics: Analytics = {
  totalChats: 0,
  answeredCount: 0,
  unansweredCount: 0,
  answeredRate: 0,
  topTopics: [],
  unansweredQuestions: [],
  reports: [],
};

const statusConfig = {
  new: { label: 'Baru', class: 'bg-blue-100 text-blue-700', icon: AlertTriangle },
  'in-progress': { label: 'Diproses', class: 'bg-yellow-100 text-yellow-700', icon: Clock },
  escalated: { label: 'Eskalasi', class: 'bg-red-100 text-red-700', icon: Shield },
  reviewed: { label: 'Ditinjau', class: 'bg-purple-100 text-purple-700', icon: Eye },
  'in-review': { label: 'Sedang Ditinjau', class: 'bg-orange-100 text-orange-700', icon: Clock },
  resolved: { label: 'Selesai', class: 'bg-green-100 text-green-700', icon: CheckCircle },
};

const formatDate = (iso: string) => new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function AdminPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'unanswered' | 'reports' | 'analytics'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'in-progress' | 'escalated' | 'reviewed' | 'in-review' | 'resolved'>('all');
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/role')
      .then(res => res.json())
      .then(data => {
        if (!data.role || !['reviewer', 'super_admin'].includes(data.role)) {
          router.push('/admin/sources');
        }
        setRole(data.role);
        // Fetch analytics data
        return fetch('/api/admin/analytics');
      })
      .then(res => res?.json())
      .then(data => {
        if (data) {
          setAnalytics({
            totalChats: data.totalChats || 0,
            answeredCount: data.answeredCount || 0,
            unansweredCount: data.unansweredCount || 0,
            answeredRate: data.answeredRate || 0,
            topTopics: data.topTopics || [],
            unansweredQuestions: data.unansweredQuestions || [],
            reports: data.reports || [],
          });
        }
      })
      .catch(() => router.push('/login'))
      .finally(() => setLoading(false));
  }, [router]);

  const [analytics, setAnalytics] = useState<Analytics>(emptyAnalytics);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!role) return null;

  const filteredUnanswered = analytics.unansweredQuestions.filter(q => {
    const matchesSearch = (q.question || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || q.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredReports = analytics.reports.filter(r => {
    const matchesSearch = (r.reason || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const tabs = [
    { id: 'overview', label: 'Ringkasan', icon: BarChart3, count: null },
    { id: 'unanswered', label: 'Belum Terjawab', icon: MessageSquare, count: analytics.unansweredQuestions.filter(q => q.status === 'new').length },
    { id: 'reports', label: 'Laporan Keliru', icon: AlertTriangle, count: analytics.reports.filter(r => r.status === 'new').length },
    { id: 'analytics', label: 'Analitik', icon: Activity, count: null },
  ];

  return (
    <div className="min-h-screen bg-page-bg">
      <div className="flex">
        {/* Admin Sidebar (simplified for admin layout) */}
        <aside className="hidden lg:flex lg:w-64 flex-col bg-surface border-r border-neutral-border min-h-screen">
          <div className="p-space-lg border-b border-neutral-border">
            <h1 className="text-label-lg font-bold text-on-surface flex items-center gap-space-sm">
              <Shield className="w-6 h-6 text-primary" aria-hidden />
              Admin Panel
            </h1>
            <p className="text-label-sm text-on-surface-variant mt-space-xs">Disdukcapil Kota Semarang</p>
          </div>
          <nav className="flex-1 p-space-md space-y-space-xs overflow-y-auto" role="navigation" aria-label="Admin navigation">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`w-full flex items-center gap-space-sm px-space-md py-space-sm rounded-xl font-label-md text-label-sm transition-colors ${
                  activeTab === tab.id
                    ? 'bg-primary text-on-primary shadow-card'
                    : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
                aria-current={activeTab === tab.id ? 'page' : undefined}
              >
                <tab.icon className="w-5 h-5 flex-shrink-0" aria-hidden />
                <span className="flex-1 text-left">{tab.label}</span>
                {tab.count !== null && tab.count > 0 && (
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    activeTab === tab.id ? 'bg-on-primary/20 text-on-primary' : 'bg-primary/10 text-primary'
                  }`}>
                    {tab.count > 99 ? '99+' : tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div className="p-space-md border-t border-neutral-border">
            <PiiWarning message="Area admin: akses terbatas untuk petugas berwenang. Aktivitas dicatat untuk audit." className="text-label-sm" />
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 lg:ml-0 overflow-y-auto">
          <div className="mx-auto max-w-7xl px-gutter py-space-xl lg:px-space-xl">
            {/* Mobile Header */}
            <div className="lg:hidden mb-space-lg flex items-center justify-between">
              <h1 className="text-headline-lg font-bold text-on-surface">Admin Panel</h1>
              <select
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value as typeof activeTab)}
                className="px-space-md py-space-sm rounded-xl border border-neutral-border bg-surface text-on-surface text-label-sm"
              >
                {tabs.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </div>

            {/* Desktop Header */}
            <div className="hidden lg:block mb-space-xl">
              <h1 className="text-headline-display font-bold text-on-surface">Panel Admin</h1>
              <p className="text-body-md text-on-surface-variant mt-space-xs">
                Kelola percakapan, laporan, & analitik Asisten Aruna
              </p>
            </div>

            {/* Scope Notice */}
            <ScopeNotice variant="disclaimer" title="Area Terbatas" className="mb-space-lg">
              Panel ini hanya untuk petugas Disdukcapil berwenang. Semua aktivitas tercatat untuk audit. 
              Data percakapan dianonimkan; tidak menampilkan PII warga.
            </ScopeNotice>

            {/* PII Warning */}
            <PiiWarning className="mb-space-lg" message="Data di panel ini sudah dianonimkan. Jangan ekspor atau bagikan data mentah." />

            {/* Tab Content */}
            {activeTab === 'overview' && (
              <div className="space-y-space-xl">
                {/* Key Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
                  <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-label-md text-on-surface-variant">Total Percakapan</p>
                        <p className="text-headline-display font-bold text-on-surface mt-space-xs">{analytics.totalChats.toLocaleString('id-ID')}</p>
                        {analytics.totalChats > 0 && (
                          <p className="text-label-sm text-success mt-space-xs flex items-center gap-1">
                            <TrendingUp className="w-4 h-4" aria-hidden />
                            Data 30 hari terakhir
                          </p>
                        )}
                      </div>
                      <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                        <MessageSquare className="w-7 h-7 text-primary" aria-hidden />
                      </div>
                    </div>
                  </div>
                  <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-label-md text-on-surface-variant">Tingkat Terjawab</p>
                        <p className="text-headline-display font-bold text-on-surface mt-space-xs">{analytics.answeredRate}%</p>
                        {analytics.totalChats > 0 ? (
                          <p className="text-label-sm text-on-surface-variant mt-space-xs flex items-center gap-1">
                            {analytics.answeredCount} dari {analytics.totalChats} pertanyaan
                          </p>
                        ) : (
                          <p className="text-label-sm text-on-surface-variant mt-space-xs">Belum ada data</p>
                        )}
                      </div>
                      <div className="w-14 h-14 rounded-2xl bg-success/10 flex items-center justify-center">
                        <CheckCircle className="w-7 h-7 text-success" aria-hidden />
                      </div>
                    </div>
                  </div>
                  
                  <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-label-md text-on-surface-variant">Butuh Tindakan</p>
                        <p className="text-headline-display font-bold text-on-surface mt-space-xs">
                          {analytics.unansweredQuestions.filter(q => q.status === 'new').length + analytics.reports.filter(r => r.status === 'new').length}
                        </p>
                        <p className="text-label-sm text-warning mt-space-xs">
                          {analytics.unansweredQuestions.filter(q => q.status === 'new').length} soal + {analytics.reports.filter(r => r.status === 'new').length} laporan
                        </p>
                      </div>
                      <div className="w-14 h-14 rounded-2xl bg-warning/10 flex items-center justify-center">
                        <AlertTriangle className="w-7 h-7 text-warning" aria-hidden />
                      </div>
                    </div>
                  </div>
                </div>

                

                {/* Top Topics */}
                <div className="bg-surface rounded-2xl border border-neutral-border shadow-card overflow-hidden">
                  <div className="p-space-lg border-b border-neutral-border bg-surface-container">
                    <h2 className="text-h2 font-semibold text-on-surface flex items-center gap-space-sm">
                      <TrendingUp className="w-5 h-5 text-primary" aria-hidden />
                      Topik Paling Sering Ditanyakan
                    </h2>
                  </div>
                  <div className="divide-y divide-neutral-border">
                    {analytics.topTopics.map((topic, i) => (
                      <div key={topic.topic} className="p-space-lg flex items-center gap-space-md hover:bg-surface-container/50 transition-colors">
                        <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-label-lg">
                          {i + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-body-md font-medium text-on-surface truncate">{topic.topic}</p>
                        </div>
                        <span className="px-space-md py-space-sm rounded-full bg-surface-container text-on-surface-variant text-label-sm font-medium">
                          {topic.count} pertanyaan
                        </span>
                        <Button variant="ghost" className="text-on-surface-variant hover:text-primary p-space-sm">
                          <Eye className="w-4 h-4" aria-hidden />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'unanswered' && (
              <div className="space-y-space-lg">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-space-md mb-space-md">
                  <h2 className="text-h2 font-semibold text-on-surface flex items-center gap-space-sm">
                    <MessageSquare className="w-5 h-5 text-primary" aria-hidden />
                    Pertanyaan Belum Terjawab
                  </h2>
                  <div className="flex flex-col sm:flex-row gap-space-sm w-full sm:w-auto">
                    <div className="relative flex-1">
                      <Search className="absolute left-space-md top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" aria-hidden />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari pertanyaan..."
                        className="w-full pl-10 pr-space-md py-space-sm rounded-xl border border-neutral-border bg-surface text-on-surface placeholder-on-surface-variant text-label-md focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-fixed"
                        aria-label="Cari pertanyaan belum terjawab"
                      />
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                      className="px-space-md py-space-sm rounded-xl border border-neutral-border bg-surface text-on-surface text-label-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-fixed whitespace-nowrap"
                    >
                      <option value="all">Semua Status</option>
                      <option value="new">Baru</option>
                      <option value="in-progress">Diproses</option>
                      <option value="escalated">Eskalasi</option>
                    </select>
                  </div>
                </div>

                <div className="bg-surface rounded-2xl border border-neutral-border shadow-card overflow-hidden">
                  {filteredUnanswered.length === 0 ? (
                    <div className="p-space-3xl text-center">
                      <MessageSquare className="w-16 h-16 mx-auto text-on-surface-variant/50 mb-space-md" aria-hidden />
                      <h3 className="text-h2 font-semibold text-on-surface">Tidak ada pertanyaan</h3>
                      <p className="text-body-md text-on-surface-variant mt-space-sm">
                        {searchQuery || statusFilter !== 'all' ? 'Coba ubah filter atau hapus pencarian' : 'Semua pertanyaan sudah ditangani'}
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-neutral-border">
                      {filteredUnanswered.map((q) => {
                        const cfg = statusConfig[q.status as keyof typeof statusConfig] || statusConfig.new;
                        const Icon = cfg.icon;
                        return (
                          <li key={q.id} className="p-space-lg hover:bg-surface-container/50 transition-colors">
                            <div className="flex gap-space-md">
                              <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center">
                                <Icon className="w-5 h-5" style={{ color: `var(--${cfg.class.split('-')[0]})` }} aria-hidden />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-space-md">
                                  <p className="text-body-md text-on-surface">{q.question}</p>
                                  <span className={`px-space-sm py-space-xs rounded-full text-label-sm font-medium ${cfg.class} whitespace-nowrap flex-shrink-0`}>
                                    {cfg.label}
                                  </span>
                                </div>
                                <div className="mt-space-sm flex flex-wrap items-center gap-space-md text-label-sm text-on-surface-variant">
                                  <span className="flex items-center gap-1">
                                    <MessageSquare className="w-3.5 h-3.5" aria-hidden />
                                    Muncul {q.count}x
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" aria-hidden />
                                    {formatDate(q.created_at)}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-space-sm">
                                <Button variant="ghost" className="text-on-surface-variant hover:text-primary p-space-sm">
                                  <Eye className="w-4 h-4" aria-hidden />
                                  <span className="hidden sm:inline">Detail</span>
                                </Button>
                                <Button variant="ghost" className="text-success hover:text-success p-space-sm">
                                  <CheckCircle className="w-4 h-4" aria-hidden />
                                  <span className="hidden sm:inline">Tandai</span>
                                </Button>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'reports' && (
              <div className="space-y-space-lg">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-space-md mb-space-md">
                  <h2 className="text-h2 font-semibold text-on-surface flex items-center gap-space-sm">
                    <AlertTriangle className="w-5 h-5 text-warning" aria-hidden />
                    Laporan Jawaban Keliru
                  </h2>
                  <div className="flex flex-col sm:flex-row gap-space-sm w-full sm:w-auto">
                    <div className="relative flex-1">
                      <Search className="absolute left-space-md top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant" aria-hidden />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari laporan..."
                        className="w-full pl-10 pr-space-md py-space-sm rounded-xl border border-neutral-border bg-surface text-on-surface placeholder-on-surface-variant text-label-md focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-fixed"
                        aria-label="Cari laporan jawaban keliru"
                      />
                    </div>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                      className="px-space-md py-space-sm rounded-xl border border-neutral-border bg-surface text-on-surface text-label-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-fixed whitespace-nowrap"
                    >
                      <option value="all">Semua Status</option>
                      <option value="new">Baru</option>
                      <option value="in-review">Sedang Ditinjau</option>
                      <option value="reviewed">Ditinjau</option>
                      <option value="resolved">Selesai</option>
                    </select>
                  </div>
                </div>

                <div className="bg-surface rounded-2xl border border-neutral-border shadow-card overflow-hidden">
                  {filteredReports.length === 0 ? (
                    <div className="p-space-3xl text-center">
                      <AlertTriangle className="w-16 h-16 mx-auto text-on-surface-variant/50 mb-space-md" aria-hidden />
                      <h3 className="text-h2 font-semibold text-on-surface">Tidak ada laporan</h3>
                      <p className="text-body-md text-on-surface-variant mt-space-sm">
                        {searchQuery || statusFilter !== 'all' ? 'Coba ubah filter atau hapus pencarian' : 'Belum ada laporan jawaban keliru'}
                      </p>
                    </div>
                  ) : (
                    <ul className="divide-y divide-neutral-border">
                      {filteredReports.map((r) => {
                        const cfg = statusConfig[r.status as keyof typeof statusConfig] || statusConfig.new;
                        const Icon = cfg.icon;
                        return (
                          <li key={r.id} className="p-space-lg hover:bg-surface-container/50 transition-colors">
                            <div className="flex gap-space-md">
                              <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center">
                                <Icon className="w-5 h-5" style={{ color: `var(--${cfg.class.split('-')[0]})` }} aria-hidden />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-start justify-between gap-space-md">
                                  <p className="text-body-md text-on-surface">{r.reason || '(tanpa alasan)'}</p>
                                  <span className={`px-space-sm py-space-xs rounded-full text-label-sm font-medium ${cfg.class} whitespace-nowrap flex-shrink-0`}>
                                    {cfg.label}
                                  </span>
                                </div>
                                <div className="mt-space-sm flex items-center gap-space-md text-label-sm text-on-surface-variant">
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" aria-hidden />
                                    {formatDate(r.created_at)}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-space-sm">
                                <Button variant="ghost" className="text-on-surface-variant hover:text-primary p-space-sm">
                                  <Eye className="w-4 h-4" aria-hidden />
                                  <span className="hidden sm:inline">Tinjau</span>
                                </Button>
                                {r.status === 'new' && (
                                  <Button variant="ghost" className="text-warning hover:text-warning p-space-sm">
                                    <Clock className="w-4 h-4" aria-hidden />
                                    <span className="hidden sm:inline">Proses</span>
                                  </Button>
                                )}
                                {r.status === 'in-review' && (
                                  <Button variant="ghost" className="text-success hover:text-success p-space-sm">
                                    <CheckCircle className="w-4 h-4" aria-hidden />
                                    <span className="hidden sm:inline">Selesai</span>
                                  </Button>
                                )}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="space-y-space-xl">
                <h2 className="text-h2 font-semibold text-on-surface flex items-center gap-space-sm">
                  <Activity className="w-5 h-5 text-primary" aria-hidden />
                  Analitik Mendalam
                </h2>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-space-lg">
                  {/* Retrieval Quality */}
                  <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                    <h3 className="text-h3 font-semibold text-on-surface mb-space-lg">Kualitas Retrieval RAG</h3>
                    {analytics.totalChats > 0 ? (
                      <div className="space-y-space-md">
                        <div className="text-body-md text-on-surface-variant text-center py-space-lg">
                          <p>Data retrieval tersedia di analitik mendalam.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-body-md text-on-surface-variant text-center py-space-lg">
                        <MessageSquare className="w-12 h-12 mx-auto text-on-surface-variant/30 mb-space-md" />
                        <p>Belum ada data percakapan untuk analisis.</p>
                      </div>
                    )}
                  </div>

                  {/* Response Time */}
                  <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                    <h3 className="text-h3 font-semibold text-on-surface mb-space-lg">Waktu Respons Rata-rata</h3>
                    {analytics.totalChats > 0 ? (
                      <div className="text-body-md text-on-surface-variant text-center py-space-lg">
                        <p>Data waktu respons tersedia di analitik.</p>
                      </div>
                    ) : (
                      <div className="text-body-md text-on-surface-variant text-center py-space-lg">
                        <p>Belum ada data waktu respons.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Topics */}
                <div className="bg-surface rounded-2xl border border-neutral-border shadow-card overflow-hidden">
                  <div className="p-space-lg border-b border-neutral-border bg-surface-container">
                    <h2 className="text-h2 font-semibold text-on-surface flex items-center gap-space-sm">
                      <TrendingUp className="w-5 h-5 text-primary" aria-hidden />
                      Topik Paling Sering Ditanyakan
                    </h2>
                  </div>
                  {analytics.topTopics.length === 0 ? (
                    <div className="p-space-xl text-center">
                      <MessageSquare className="w-12 h-12 mx-auto text-on-surface-variant/50 mb-space-md" aria-hidden />
                      <p className="text-body-md text-on-surface-variant">Belum ada data topik.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-border">
                      {analytics.topTopics.map((topic, i) => (
                        <div key={topic.topic} className="p-space-lg flex items-center gap-space-md hover:bg-surface-container/50 transition-colors">
                          <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-label-lg">
                            {i + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-body-md font-medium text-on-surface truncate">{topic.topic}</p>
                          </div>
                          <span className="px-space-md py-space-sm rounded-full bg-surface-container text-on-surface-variant text-label-sm font-medium">
                            {topic.count} pertanyaan
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* CTA */}
            <div className="mt-space-xl bg-primary-fixed/20 border border-primary-fixed-dim rounded-2xl p-space-xl text-center">
              <h3 className="text-h2 font-semibold text-on-primary-fixed">Butuh bantuan mengelola panel admin?</h3>
              <p className="text-body-md text-on-primary-fixed mt-space-sm max-w-2xl mx-auto">
                Tanya Asisten Aruna untuk panduan penggunaan fitur admin & analitik.
              </p>
              <NewChatButton className="mt-space-lg" />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
