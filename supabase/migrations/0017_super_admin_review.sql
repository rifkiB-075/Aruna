-- Izinkan reviewer dan super_admin melakukan tinjauan sumber (approve/reject).
-- Aturan four-eyes, status siap tinjau, dan konflik topik tetap dipertahankan.
-- Catatan: approved_by diisi otomatis oleh trigger sources_activation dari auth.uid().

create or replace function public.approve_source(p_source_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source record;
  v_uploader record;
  v_approver record;
  v_old_source record;
begin
  select * into v_source from sources where id = p_source_id;
  if v_source is null then
    raise exception 'Dokumen tidak ditemukan';
  end if;

  select id, role into v_uploader from profiles where id = v_source.uploaded_by;
  if v_uploader is null then
    raise exception 'Pengunggah tidak ditemukan';
  end if;

  perform auth.uid();
  select id, role into v_approver from profiles where id = auth.uid();
  if v_approver is null then
    raise exception 'Profil penyetuju tidak ditemukan';
  end if;

  if v_approver.role not in ('reviewer', 'super_admin') then
    raise exception 'Hanya reviewer atau super admin yang boleh menyetujui dokumen';
  end if;

  -- Four-eyes: pengunggah tidak boleh menyetujui dokumennya sendiri.
  if v_source.uploaded_by = v_approver.id then
    raise exception 'Tidak boleh menyetujui dokumen sendiri (four-eyes)';
  end if;

  if v_source.review_status != 'ready_for_review' then
    raise exception 'Dokumen harus berstatus siap ditinjau';
  end if;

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

  -- Trigger sources_activation mengisi approved_by = auth.uid().
  update sources set
    review_status = 'approved',
    status = 'active',
    reviewed_by = v_approver.id,
    reviewed_at = now()
  where id = p_source_id;

  if v_source.replaces_source_id is not null then
    update sources set
      status = 'inactive',
      review_status = 'superseded'
    where id = v_source.replaces_source_id;
  end if;

  insert into audit_logs (actor_id, action, object_type, object_id, summary)
  values (
    v_approver.id,
    'approve_source',
    'sources',
    p_source_id,
    jsonb_build_object('status', 'active', 'approver', v_approver.id, 'role', v_approver.role)
  );
end;
$$;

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
  if p_note is null or trim(p_note) = '' then
    raise exception 'Catatan penolakan wajib diisi';
  end if;

  select * into v_source from sources where id = p_source_id;
  if v_source is null then
    raise exception 'Dokumen tidak ditemukan';
  end if;

  select id, role into v_reviewer from profiles where id = auth.uid();
  if v_reviewer is null then
    raise exception 'Profil tidak ditemukan';
  end if;

  if v_reviewer.role not in ('reviewer', 'super_admin') then
    raise exception 'Hanya reviewer atau super admin yang boleh menolak dokumen';
  end if;

  update sources set
    review_status = 'rejected',
    status = 'inactive',
    review_note = p_note,
    reviewed_by = v_reviewer.id,
    reviewed_at = now()
  where id = p_source_id;

  insert into audit_logs (actor_id, action, object_type, object_id, summary)
  values (
    v_reviewer.id,
    'reject_source',
    'sources',
    p_source_id,
    jsonb_build_object('note', left(p_note, 500), 'reviewer', v_reviewer.id, 'role', v_reviewer.role)
  );
end;
$$;

-- Trigger aktivasi juga harus menerima super_admin, sambil tetap menolak
-- pengunggah dokumen itu sendiri dan menulis approved_by dari auth.uid().
create or replace function public.enforce_source_activation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'active' and old.status is distinct from 'active' then
    if public.current_role_name() not in ('reviewer', 'super_admin') then
      raise exception 'Hanya penyetuju (reviewer atau super admin) yang dapat mengaktifkan sumber';
    end if;
    if new.uploaded_by = auth.uid() then
      raise exception 'Pengunggah tidak boleh menyetujui dokumennya sendiri';
    end if;
    new.approved_by := auth.uid();
  end if;
  return new;
end $$;
