-- 0018_chat_status_clarify.sql
-- Status baru `clarify` pada chat_events untuk jalur klarifikasi tiga zona
-- (docs/03 bagian 6.2, ADR 0017): skor di zona tengah atau pertanyaan ambigu
-- dijawab dengan permintaan klasifikasi, bukan jawaban faktual dan bukan fallback.
-- Enum chat_status saat ini: answered/fallback/out_of_scope (0001_init.sql).
alter type public.chat_status add value if not exists 'clarify';

comment on type public.chat_status is
  'answered=jawaban bersitasi; fallback=informasi belum tersedia; clarify=meminta klasifikasi warga; out_of_scope=di luar cakupan/PII.';
