-- 0011_create_sources_bucket.sql
-- Buat bucket storage untuk dokumen sumber (private, hanya akses server)
-- AGENTS A6: bucket privat, tidak akses publik, tidak mengekspos data warga

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'sources',
  'sources',
  false,
  10485760, -- 10MB
  array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'text/markdown']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- RLS policies untuk bucket sources
-- Hanya service_role (server) yang bisa upload/download/delete
create policy "sources_service_role_all" on storage.objects
for all using (bucket_id = 'sources' and auth.role() = 'service_role')
with check (bucket_id = 'sources' and auth.role() = 'service_role');

-- Admin bisa baca file (untuk preview/verifikasi)
create policy "sources_admin_read" on storage.objects
for select using (
  bucket_id = 'sources'
  and public.current_role_name() is not null
);