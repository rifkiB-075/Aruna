-- Test accounts untuk development lokal
-- JALANKAN MANUAL di Supabase SQL Editor (lokal atau cloud) SETELAH semua migrasi selesai
-- JANGAN dijalankan otomatis di production

-- Pastikan extension pgcrypto sudah ada (dari 0001_init.sql)
-- Jika error "gen_salt does not exist", jalankan dulu:
-- create extension if not exists pgcrypto;

-- 1. Editor (bisa upload dokumen, tidak bisa approve)
insert into auth.users (
  id, instance_id, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  is_super_admin, role, aud
) values (
  '00000000-0000-0000-0000-000000000002'::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  'editor@aruna.local',
  crypt('editor123', gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  false, 'authenticated', 'authenticated'
) on conflict (id) do update set email = excluded.email;

insert into public.profiles (id, role, created_at)
values ('00000000-0000-0000-0000-000000000002'::uuid, 'editor', now())
on conflict (id) do update set role = excluded.role;

-- 2. Reviewer (bisa approve/reject dokumen)
insert into auth.users (
  id, instance_id, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  is_super_admin, role, aud
) values (
  '00000000-0000-0000-0000-000000000003'::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  'reviewer@aruna.local',
  crypt('reviewer123', gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  false, 'authenticated', 'authenticated'
) on conflict (id) do update set email = excluded.email;

insert into public.profiles (id, role, created_at)
values ('00000000-0000-0000-0000-000000000003'::uuid, 'reviewer', now())
on conflict (id) do update set role = excluded.role;

-- 3. Super Admin (akses penuh)
insert into auth.users (
  id, instance_id, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  is_super_admin, role, aud
) values (
  '00000000-0000-0000-0000-000000000001'::uuid,
  '00000000-0000-0000-0000-000000000000'::uuid,
  'admin@aruna.local',
  crypt('admin123', gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{}'::jsonb,
  false, 'authenticated', 'authenticated'
) on conflict (id) do update set email = excluded.email;

insert into public.profiles (id, role, created_at)
values ('00000000-0000-0000-0000-000000000001'::uuid, 'super_admin', now())
on conflict (id) do update set role = excluded.role;

-- Verifikasi
select p.id, u.email, p.role
from profiles p
join auth.users u on u.id = p.id
order by p.role;
