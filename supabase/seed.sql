-- Seed hanya data referensi dan data uji SINTETIS. Jangan masukkan data warga nyata.
-- Sumber: sheet Layanan di data/import/aruna_data_layanan_draf.xlsx. Semua layanan berstatus draft/unavailable.
insert into service_types (code, name, category, channel, portal_status) values
  ('AKL', 'Akta Kelahiran', 'Pencatatan Sipil', 'sidnok', 'draft'),
  ('AKM', 'Akta Kematian', 'Pencatatan Sipil', 'sidnok', 'draft'),
  ('KTPEL', 'KTP-EL', 'Kependudukan', 'kantor', 'draft'),
  ('KIA', 'Kartu Identitas Anak', 'Kependudukan', 'sidnok', 'draft'),
  ('BIODATA', 'Perubahan Biodata Kartu Keluarga', 'Kependudukan', 'sidnok', 'draft'),
  ('PINDAH', 'Perpindahan Keluar', 'Kependudukan', 'sidnok', 'draft'),
  ('DATANG', 'Kedatangan', 'Kependudukan', 'sidnok', 'draft'),
  ('SINKRON', 'Sinkronisasi Data (Online)', 'Kependudukan', 'kantor', 'draft'),
  ('CERAIKAWIN', 'Akta Perceraian & Akta Perkawinan', 'Pencatatan Sipil', 'sidnok', 'draft'),
  ('LEGALISIR', 'Legalisir', 'Pencatatan Sipil', null, 'unavailable'),
  ('EPAKEM', 'e-PAKEM', 'Pencatatan Sipil', null, 'unavailable'),
  ('KUTIPAN2', 'Kutipan Kedua', 'Pencatatan Sipil', null, 'unavailable'),
  ('IKD', 'Identitas Kependudukan Digital (IKD)', 'Kependudukan', 'campuran', 'draft')
on conflict (code) do nothing;

-- Admin user testing lokal (email: admin@aruna.local, password: admin123)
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
