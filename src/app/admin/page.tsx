'use client';

import { useState } from 'react';
import { 
  MessageSquare, TrendingUp, AlertTriangle, 
  Clock, Search, Eye, 
  CheckCircle, 
  BarChart3, PieChart, Activity, Shield,
  Download
} from 'lucide-react';
import { ScopeNotice } from '@/components/features/ScopeNotice';
import { PiiWarning } from '@/components/features/PiiWarning';
import { NewChatButton } from '@/components/features/NewChatButton';
import { Button } from '@/components/ui/button';

const mockAnalytics = {
  totalChats: 1247,
  answeredRate: 87,
  avgRetrievalScore: 0.82,
  topTopics: [
    { topic: 'Persyaratan KTP-el Baru', count: 234 },
    { topic: 'Prosedur Pindah Domisili', count: 189 },
    { topic: 'Aktivasi IKD', count: 156 },
    { topic: 'Biaya Perpanjangan KTP', count: 134 },
    { topic: 'Pembuatan KK Baru', count: 112 },
    { topic: 'Akta Kelahiran Bayi', count: 98 },
    { topic: 'Pelaporan Kematian', count: 76 },
    { topic: 'Perbaikan Data NIK', count: 67 },
  ],
  unansweredQuestions: [
    { id: '1', question: 'Bagaimana cara mengurus KTP-el untuk WNI yang tinggal di luar negeri?', count: 12, created_at: '2024-12-15T08:30:00Z', status: 'new' },
    { id: '2', question: 'Apakah bisa mengganti foto KTP-el tanpa ganti kartu?', count: 8, created_at: '2024-12-14T14:22:00Z', status: 'new' },
    { id: '3', question: 'Prosedur pencatatan anak yatim piatu tanpa akta kelahiran?', count: 5, created_at: '2024-12-13T10:15:00Z', status: 'in-progress' },
    { id: '4', question: 'Kewajiban melapor pindah untuk mahasiswa kost?', count: 7, created_at: '2024-12-12T16:45:00Z', status: 'new' },
    { id: '5', question: 'Mekanisme pengaduan petugas Disdukcapil yang melanggar SOP?', count: 3, created_at: '2024-12-11T09:00:00Z', status: 'escalated' },
  ],
  reports: [
    { id: '1', reason: 'Jawaban soal biaya KTP tidak sesuai Perda terbaru', status: 'new', created_at: '2024-12-15T11:20:00Z' },
    { id: '2', reason: 'Asisten menyarankan dokumen yang tidak diperlukan', status: 'reviewed', created_at: '2024-12-14T18:30:00Z' },
    { id: '3', reason: 'Informasi prosedur pindah sudah usang (rujuk ke UU baru)', status: 'new', created_at: '2024-12-13T13:10:00Z' },
    { id: '4', reason: 'Tidak menyebutkan syarat KK untuk keluarga campuran WNI-WNA', status: 'resolved', created_at: '2024-12-12T07:45:00Z' },
    { id: '5', reason: 'Jawaban tentang IKD tidak menyebutkan batas usia minimal', status: 'in-review', created_at: '2024-12-11T15:00:00Z' },
  ],
  monthlyTrend: [
    { month: 'Jul', chats: 890, answered: 756 },
    { month: 'Agu', chats: 945, answered: 823 },
    { month: 'Sep', chats: 1020, answered: 898 },
    { month: 'Okt', chats: 1150, answered: 1012 },
    { month: 'Nov', chats: 1198, answered: 1054 },
    { month: 'Des', chats: 1247, answered: 1085 },
  ],
  topicDistribution: [
    { topic: 'KTP-el', value: 35 },
    { topic: 'Pindah/Datang', value: 22 },
    { topic: 'KK', value: 18 },
    { topic: 'Akta', value: 15 },
    { topic: 'IKD', value: 10 },
  ],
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
  const [activeTab, setActiveTab] = useState<'overview' | 'unanswered' | 'reports' | 'analytics'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'in-progress' | 'escalated' | 'reviewed' | 'in-review' | 'resolved'>('all');

  const filteredUnanswered = mockAnalytics.unansweredQuestions.filter(q => {
    const matchesSearch = q.question.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || q.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const filteredReports = mockAnalytics.reports.filter(r => {
    const matchesSearch = (r.reason || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const tabs = [
    { id: 'overview', label: 'Ringkasan', icon: BarChart3, count: null },
    { id: 'unanswered', label: 'Belum Terjawab', icon: MessageSquare, count: mockAnalytics.unansweredQuestions.filter(q => q.status === 'new').length },
    { id: 'reports', label: 'Laporan Keliru', icon: AlertTriangle, count: mockAnalytics.reports.filter(r => r.status === 'new').length },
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
                        <p className="text-headline-display font-bold text-on-surface mt-space-xs">{mockAnalytics.totalChats.toLocaleString('id-ID')}</p>
                        <p className="text-label-sm text-success mt-space-xs flex items-center gap-1">
                          <TrendingUp className="w-4 h-4" aria-hidden />
                          +12% dari bulan lalu
                        </p>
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
                        <p className="text-headline-display font-bold text-on-surface mt-space-xs">{mockAnalytics.answeredRate}%</p>
                        <p className="text-label-sm text-success mt-space-xs flex items-center gap-1">
                          <TrendingUp className="w-4 h-4" aria-hidden />
                          +3% dari bulan lalu
                        </p>
                      </div>
                      <div className="w-14 h-14 rounded-2xl bg-success/10 flex items-center justify-center">
                        <CheckCircle className="w-7 h-7 text-success" aria-hidden />
                      </div>
                    </div>
                  </div>
                  <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-label-md text-on-surface-variant">Rata-rata Retrieval</p>
                        <p className="text-headline-display font-bold text-on-surface mt-space-xs">{mockAnalytics.avgRetrievalScore}</p>
                        <p className="text-label-sm text-on-surface-variant mt-space-xs">Skor kemiripan semantic</p>
                      </div>
                      <div className="w-14 h-14 rounded-2xl bg-secondary/10 flex items-center justify-center">
                        <Activity className="w-7 h-7 text-secondary" aria-hidden />
                      </div>
                    </div>
                  </div>
                  <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-label-md text-on-surface-variant">Butuh Tindakan</p>
                        <p className="text-headline-display font-bold text-on-surface mt-space-xs">
                          {mockAnalytics.unansweredQuestions.filter(q => q.status === 'new').length + mockAnalytics.reports.filter(r => r.status === 'new').length}
                        </p>
                        <p className="text-label-sm text-warning mt-space-xs">
                          {mockAnalytics.unansweredQuestions.filter(q => q.status === 'new').length} soal + {mockAnalytics.reports.filter(r => r.status === 'new').length} laporan
                        </p>
                      </div>
                      <div className="w-14 h-14 rounded-2xl bg-warning/10 flex items-center justify-center">
                        <AlertTriangle className="w-7 h-7 text-warning" aria-hidden />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Charts Row */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-space-lg">
                  {/* Monthly Trend */}
                  <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                    <h2 className="text-h2 font-semibold text-on-surface mb-space-lg flex items-center gap-space-sm">
                      <BarChart3 className="w-5 h-5 text-primary" aria-hidden />
                      Tren Percakapan Bulanan (6 Bulan)
                    </h2>
                    <div className="h-64 flex items-end justify-around gap-2">
                      {mockAnalytics.monthlyTrend.map((m) => (
                        <div key={m.month} className="flex flex-col items-center flex-1 h-full">
                          <div className="w-full flex items-end justify-center h-full gap-1">
                            <div
                              className="w-full max-w-[40px] rounded-t transition-all duration-normal bg-primary"
                              style={{ height: `${(m.chats / 1300) * 100}%` }}
                              title={`${m.month}: ${m.chats} percakapan`}
                            />
                            <div
                              className="w-full max-w-[40px] rounded-t transition-all duration-normal bg-success/50"
                              style={{ height: `${(m.answered / 1300) * 100}%` }}
                              title={`${m.month}: ${m.answered} terjawab`}
                            />
                          </div>
                          <span className="text-label-sm text-on-surface-variant mt-space-sm">{m.month}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-center gap-space-lg mt-space-lg text-label-sm">
                      <span className="flex items-center gap-1 text-primary"><span className="w-3 h-3 rounded bg-primary" aria-hidden /> Total</span>
                      <span className="flex items-center gap-1 text-success"><span className="w-3 h-3 rounded bg-success/50" aria-hidden /> Terjawab</span>
                    </div>
                  </div>

                  {/* Topic Distribution */}
                  <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                    <h2 className="text-h2 font-semibold text-on-surface mb-space-lg flex items-center gap-space-sm">
                      <PieChart className="w-5 h-5 text-primary" aria-hidden />
                      Distribusi Topik (30 Hari)
                    </h2>
                    <div className="h-64 flex items-center justify-center relative">
                      <svg viewBox="0 0 200 200" className="w-full h-full max-w-[200px] -rotate-90">
                        <circle cx="100" cy="100" r="80" fill="none" stroke="currentColor" strokeWidth="32" className="text-surface-container" />
                        {mockAnalytics.topicDistribution.map((item, i) => {
                          const circumference = 2 * Math.PI * 80;
                          const startOffset = mockAnalytics.topicDistribution.slice(0, i).reduce((acc, prev) => acc + circumference * (prev.value / 100), 0);
                          const colors = ['var(--primary)', 'var(--secondary)', 'var(--tertiary)', 'var(--warning)', 'var(--success)'];
                          return (
                            <circle
                              key={item.topic}
                              cx="100" cy="100" r="80"
                              fill="none"
                              stroke={colors[i]}
                              strokeWidth="32"
                              strokeDasharray={`${circumference * (item.value / 100)} ${circumference}`}
                              strokeDashoffset={startOffset}
                              strokeLinecap="round"
                            />
                          );
                        })}
                      </svg>
                    </div>
                    <div className="mt-space-lg grid grid-cols-2 gap-space-sm">
                      {mockAnalytics.topicDistribution.map((item, i) => (
                        <div key={item.topic} className="flex items-center gap-space-sm">
                          <span className="w-3 h-3 rounded" style={{ backgroundColor: `var(--${['primary', 'secondary', 'tertiary', 'warning', 'success'][i]})` }} aria-hidden />
                          <span className="text-label-md text-on-surface">{item.topic}</span>
                          <span className="ml-auto font-semibold text-on-surface">{item.value}%</span>
                        </div>
                      ))}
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
                    {mockAnalytics.topTopics.map((topic, i) => (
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
                    <div className="space-y-space-md">
                      {[
                        { label: 'Skor ≥ 0.9 (Sangat Relevan)', value: 34, color: 'success' },
                        { label: 'Skor 0.7-0.89 (Relevan)', value: 48, color: 'primary' },
                        { label: 'Skor 0.5-0.69 (Kurang Relevan)', value: 12, color: 'warning' },
                        { label: 'Skor < 0.5 (Tidak Relevan)', value: 6, color: 'error' },
                      ].map((item) => (
                        <div key={item.label}>
                          <div className="flex items-center justify-between mb-space-xs">
                            <span className="text-label-md text-on-surface">{item.label}</span>
                            <span className="text-label-md font-semibold text-on-surface">{item.value}%</span>
                          </div>
                          <div className="h-2 bg-surface-container rounded-full overflow-hidden">
                            <div 
                              className="h-full rounded-full transition-all duration-normal" 
                              style={{ 
                                width: `${item.value}%`,
                                backgroundColor: `var(--${item.color})`
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Response Time */}
                  <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                    <h3 className="text-h3 font-semibold text-on-surface mb-space-lg">Waktu Respons Rata-rata</h3>
                    <div className="grid grid-cols-3 gap-space-md text-center">
                      <div className="p-space-md bg-surface-container rounded-xl">
                        <p className="text-headline-lg font-bold text-primary">1.2s</p>
                        <p className="text-label-sm text-on-surface-variant mt-1">P50 (Median)</p>
                      </div>
                      <div className="p-space-md bg-surface-container rounded-xl">
                        <p className="text-headline-lg font-bold text-secondary">2.8s</p>
                        <p className="text-label-sm text-on-surface-variant mt-1">P95</p>
                      </div>
                      <div className="p-space-md bg-surface-container rounded-xl">
                        <p className="text-headline-lg font-bold text-warning">4.5s</p>
                        <p className="text-label-sm text-on-surface-variant mt-1">P99</p>
                      </div>
                    </div>
                    <div className="mt-space-lg h-32 flex items-end justify-around gap-2">
                      {[
                        { label: 'Sen', val: 1.1 }, { label: 'Sel', val: 1.3 }, { label: 'Rab', val: 1.0 },
                        { label: 'Kam', val: 1.4 }, { label: 'Jum', val: 1.2 }, { label: 'Sab', val: 1.5 }, { label: 'Min', val: 1.6 }
                      ].map((d) => (
                        <div key={d.label} className="flex flex-col items-center flex-1 h-full">
                          <div 
                            className="w-full max-w-[40px] rounded-t bg-primary transition-all duration-normal" 
                            style={{ height: `${(d.val / 1.6) * 100}%` }}
                          />
                          <span className="text-label-sm text-on-surface-variant mt-space-sm">{d.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* User Satisfaction */}
                <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                  <h3 className="text-h3 font-semibold text-on-surface mb-space-lg">Kepuasan Pengguna (Survei Opsional)</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-space-md">
                    {[
                      { label: 'Sangat Puas', value: 42, icon: '😊', color: 'success' },
                      { label: 'Puas', value: 38, icon: '🙂', color: 'primary' },
                      { label: 'Netral', value: 12, icon: '😐', color: 'warning' },
                      { label: 'Tidak Puas', value: 6, icon: '🙁', color: 'error' },
                      { label: 'Sangat Tidak Puas', value: 2, icon: '😞', color: 'error' },
                    ].map((item) => (
                      <div key={item.label} className="text-center p-space-md bg-surface-container rounded-xl">
                        <span className="text-3xl" role="img" aria-label={item.label}>{item.icon}</span>
                        <p className="text-headline-md font-bold text-on-surface mt-space-sm">{item.value}%</p>
                        <p className="text-label-sm text-on-surface-variant">{item.label}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Export Actions */}
                <div className="bg-surface rounded-2xl border border-neutral-border p-space-lg shadow-card">
                  <h3 className="text-h3 font-semibold text-on-surface mb-space-md">Ekspor Data</h3>
                  <div className="flex flex-wrap gap-space-sm">
                    <Button variant="secondary" className="gap-space-sm">
                      <Download className="w-4 h-4" /> Ekspor Analytics (CSV)
                    </Button>
                    <Button variant="secondary" className="gap-space-sm">
                      <Download className="w-4 h-4" /> Ekspor Pertanyaan Belum Terjawab (CSV)
                    </Button>
                    <Button variant="secondary" className="gap-space-sm">
                      <Download className="w-4 h-4" /> Ekspor Laporan Keliru (CSV)
                    </Button>
                    <Button variant="secondary" className="gap-space-sm">
                      <Download className="w-4 h-4" /> Ekspor Log Percakapan Anonim (JSON)
                    </Button>
                  </div>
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
