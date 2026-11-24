-- 0016_match_chunks_security_definer.sql
-- T-065: retrieval untuk warga tanpa sesi admin mengembalikan 0 chunk karena
-- match_chunks berjalan dengan hak pemanggil dan RLS hanya mengizinkan admin.
--
-- Keputusan: ubah fungsi menjadi security definer dengan search_path terkunci.
-- Fungsi tetap hanya mengembalikan chunk dari sumber aktif, sudah berlaku, dan
-- belum melewati masa tinjau. RLS pada tabel sources/source_chunks tidak diubah.

-- Overload 1536 sudah usang sejak 0012 (kolom embedding kini vector(768)).
drop function if exists public.match_chunks(vector(1536), integer, double precision);

create or replace function public.match_chunks(
  query_embedding vector(768),
  match_count integer,
  min_score double precision
)
returns table (id uuid, source_id uuid, content text, section_ref text, score double precision)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select
    c.id,
    c.source_id,
    c.content,
    c.section_ref,
    1 - (c.embedding <=> query_embedding) as score
  from public.source_chunks c
  join public.sources s on s.id = c.source_id
  where c.embedding is not null
    and s.status = 'active'
    and s.effective_date <= current_date
    and (s.review_due_date is null or s.review_due_date >= current_date)
    and 1 - (c.embedding <=> query_embedding) >= min_score
  order by c.embedding <=> query_embedding
  limit match_count
$$;

-- Pemilik fungsi harus peran yang memang berhak membaca tabel sumber.
alter function public.match_chunks(vector(768), integer, double precision) owner to postgres;

-- Akses hanya lewat RPC; tabel tetap dilindungi RLS.
revoke all on function public.match_chunks(vector(768), integer, double precision) from public;
grant execute on function public.match_chunks(vector(768), integer, double precision) to anon, authenticated, service_role;

comment on function public.match_chunks(vector(768), integer, double precision) is
  'Retrieval publik: hanya chunk sumber aktif dan berlaku. Security definer dengan search_path terkunci.';

-- Verifikasi setelah migrasi (jalankan sebagai anon, bukan service_role):
--   select count(*) from public.match_chunks('<embedding 768 dim>'::vector, 5, 0.3);
-- Harus > 0 bila ada sumber aktif. Sumber inactive/kedaluwarsa harus tetap 0.
