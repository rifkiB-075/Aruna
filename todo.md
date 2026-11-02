# Aruna Project TODO

## Phase 1: Foundation ✅
- [x] Next.js 15 + TypeScript strict setup
- [x] Supabase local development
- [x] Authentication (Supabase Auth + Google OAuth)
- [x] Chat interface with AI assistant
- [x] Homepage with chat-first layout
- [x] Collapsible AppSidebar (280px/72px)
- [x] Design system tokens (civic_bento_clarity)

## Phase 2: Five New Screens ✅ (branch: feat/phase2-five-screens)
- [x] Design tokens from civic_bento_clarity/DESIGN.md
- [x] Layout components:
  - [x] AppSidebar (collapsible, controlled)
  - [x] NavDrawer (mobile, expandable services)
  - [x] NewChatButton
  - [x] ScopeNotice (info/warning/disclaimer variants)
  - [x] PiiWarning (customizable message)
- [x] Chat-first layout for `/` and `/chat` with sidebar toggle
- [x] **Cek Kebutuhanku** — 6-step form wizard (jenis layanan → dokumen → kecamatan → kelurahan → alamat → detail)
- [x] **Cek Hoaks** — search, filter by kategori, 6 hoax items with detail modal
- [x] **Pusat Konten** — search, filter (kategori/tipe), 10 content cards (Panduan/Video/Infografis)
- [x] **Kuis Adminduk** — 10 questions, scoring, results with certificate, retry
- [x] **Admin Panel** — analytics dashboard (KPIs, top topics, unanswered, incorrect reports, monthly trend bar chart, topic distribution pie chart, export)
- [x] Middleware: CSP + signup rate limit (root level)
- [x] `pnpm lint` — pass (0 errors)
- [x] `pnpm typecheck` — pass (exit 0)

## Phase 3: Backend & Data (Next)
- [ ] Supabase migrations for new screens (citizen_accounts, chat_history, kuis_results, admin_logs)
- [ ] RLS policies for four-eyes principle
- [ ] Seed data for hoax database, content library, quiz questions
- [ ] API routes for form submissions, quiz scoring, admin analytics

## Phase 4: Polish & Deploy
- [ ] E2E tests (Playwright) for all 5 screens
- [ ] Accessibility audit (WCAG 2.1 AA)
- [ ] Performance optimization (bundle size, images)
- [ ] Production Supabase setup
- [ ] CI/CD pipeline (GitHub Actions + pnpm)
- [ ] Documentation sync (AGENTS.md, DESIGN-SYSTEM.md)

## Known Issues / Debt
- Missing Stitch refs for: cek_hoaks, kuis_adminduk, admin_panel (implemented without)
- Admin panel requires auth — redirect to /login expected
- Some unused variable warnings in lint (non-blocking)
- Dev server on Windows needs manual chromium install for Playwright