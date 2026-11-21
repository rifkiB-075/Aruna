-- 0013_review_workflow.sql
-- Alur tinjauan dokumen sumber untuk peran reviewer.
-- Cek: docs/01-PRD.md bagian 7.5, docs/05-SECURITY.md

begin;

-- ---------- 1. Enum Baru ----------
create type review_status as enum ('draft', 'processing', 'failed', 'ready_for_review', 'rejected', 'approved');

-- ---------- 2. Kolom Baru di sources ----------
-- Topic_key: grouping untuk satu sumber aktif per topik
alter table sources add column if not exists topic_key text;

-- Version_number: nomor versi dalam rantai replacement
alter table sources add column if not exists version_number integer not null default 1;

-- Review status: melacak lifecycle review (terpisah dari status visibility)
alter table sources add column if not exists review_status review_status not null default 'draft';

-- Reviewed tracking
alter table sources add column if not exists reviewed_by uuid references profiles(id);
alter table sources add column if not exists reviewed_at timestamptz;

-- Responsible person: penanggung jawab dokumen
alter table sources add column if not exists responsible_person text;

-- Replace chain
alter table sources add column if not exists replaces_source_id uuid references sources(id);

-- Partial unique index: satu topic_key aktif per service_type
create unique index if not exists sources_topic_key_active_idx 
  on sources (service_type_id, topic_key) 
  where status = 'active' and topic_key is not null;

-- ---------- 3. Fungsi Approval dengan Enforced Rules ----------
create or replace function public.approve_source(p_source_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source record;
  v_uploader record;
  v_reviewer record;
  v_old_source record;
begin
  -- Get source
  select * into v_source from sources where id = p_source_id;
  if v_source is null then
    raise exception 'Dokumen tidak ditemukan';
  end if;

  -- Get uploader
  select id, role into v_uploader from profiles where id = v_source.uploaded_by;
  if v_uploader is null then
    raise exception 'Pengunggah tidak ditemukan';
  end if;

  -- Get reviewer (current user)
  perform auth.uid();
  select id, role into v_reviewer from profiles where id = auth.uid();
  if v_reviewer is null then
    raise exception 'Profil reviewer tidak ditemukan';
  end if;

  -- Rule: only reviewer can approve
  if v_reviewer.role != 'reviewer' then
    raise exception 'Hanya reviewer yang boleh menyetujui dokumen';
  end if;

  -- Rule: four-eyes - uploader cannot approve own document
  if v_source.uploaded_by = v_reviewer.id then
    raise exception 'Tidak boleh menyetujui dokumen sendiri (four-eyes)';
  end if;

  -- Rule: only ready_for_review can be approved
  if v_source.review_status != 'ready_for_review' then
    raise exception 'Dokumen harus berstatus siap ditinjau';
  end if;

  -- Rule: mandatory metadata
  if v_source.document_number is null or v_source.document_number = '' then
    raise exception 'Nomor dokumen wajib diisi';
  end if;
  if v_source.document_date is null then
    raise exception 'Tanggal dokumen wajib diisi';
  end if;
  if v_source.responsible_person is null or v_source.responsible_person = '' then
    raise exception 'Penanggung jawab wajib diisi';
  end if;
  if v_source.effective_date is null then
    raise exception 'Tanggal berlaku wajib diisi';
  end if;

  -- Check for existing active source with same topic_key (conflict)
  if v_source.topic_key is not null then
    select * into v_old_source from sources
    where service_type_id = v_source.service_type_id
      and topic_key = v_source.topic_key
      and status = 'active'
      and id != p_source_id;
    
    if v_old_source is not null then
      raise exception 'Konflik: sudah ada sumber aktif untuk topic_key yang sama. Gunakan fitur replace.';
    end if;
  end if;

  -- Approve: update review_status to approved, status to active
  update sources set
    review_status = 'approved',
    status = 'active',
    reviewed_by = v_reviewer.id,
    reviewed_at = now()
  where id = p_source_id;

  -- If replaces_source_id, deactivate old version
  if v_source.replaces_source_id is not null then
    update sources set
      status = 'inactive',
      review_status = 'superseded'
    where id = v_source.replaces_source_id;
  end if;

  -- Audit log
  insert into audit_logs (actor_id, action, object_type, object_id, summary)
  values (
    v_reviewer.id,
    'approve_source',
    'sources',
    p_source_id,
    jsonb_build_object('status', 'active', 'reviewer', v_reviewer.id)
  );
end;
$$;

-- ---------- 4. Fungsi Rejection ----------
create or replace function public.reject_source(p_source_id uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source record;
  v_reviewer record;
begin
  -- Validate note
  if p_note is null or trim(p_note) = '' then
    raise exception 'Catatan penolakan wajib diisi';
  end if;

  -- Get source
  select * into v_source from sources where id = p_source_id;
  if v_source is null then
    raise exception 'Dokumen tidak ditemukan';
  end if;

  -- Get reviewer
  select id, role into v_reviewer from profiles where id = auth.uid();
  if v_reviewer is null then
    raise exception 'Profil tidak ditemukan';
  end if;

  -- Rule: only reviewer can reject
  if v_reviewer.role != 'reviewer' then
    raise exception 'Hanya reviewer yang boleh menolak dokumen';
  end if;

  -- Reject: update review_status, keep status as inactive
  update sources set
    review_status = 'rejected',
    status = 'inactive',
    review_note = p_note,
    reviewed_by = v_reviewer.id,
    reviewed_at = now()
  where id = p_source_id;

  -- Audit log
  insert into audit_logs (actor_id, action, object_type, object_id, summary)
  values (
    v_reviewer.id,
    'reject_source',
    'sources',
    p_source_id,
    jsonb_build_object('note', left(p_note, 500), 'reviewer', v_reviewer.id)
  );
end;
$$;

-- ---------- 5. RLS Policies ----------
-- Editor tidak bisa ubah status/review_status langsung
drop policy if exists "Editor can update sources" on sources;
create policy "Editor can only update own draft sources" on sources
  for update using (
    auth.uid() = uploaded_by 
    and status = 'draft' 
    and review_status in ('draft', 'failed')
  );

-- Reviewer bisa approve/reject via fungsi, tidak langsung
drop policy if exists "Reviewer can update sources" on sources;
create policy "Reviewer can read sources for review" on sources
  for select using (
    exists (
      select 1 from profiles 
      where id = auth.uid() 
      and role in ('reviewer', 'super_admin')
    )
  );

-- ---------- 6. Helper: Reset to draft after rejection ----------
create or replace function public.reset_source_for_revision(p_source_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update sources set
    review_status = 'draft',
    review_note = null,
    reviewed_by = null,
    reviewed_at = null
  where id = p_source_id
    and review_status = 'rejected'
    and uploaded_by = auth.uid();
end;
$$;

commit;