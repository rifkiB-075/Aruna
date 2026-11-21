-- Hapus mandatory check di approve_source function
-- Field metadata tidak wajib untuk approve

CREATE OR REPLACE FUNCTION approve_source(p_source_id UUID)
RETURNS VOID AS $$
DECLARE
  v_source record;
  v_uploader record;
  v_reviewer record;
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

  -- MANDATORY FIELDS DIHAPUS - approve tanpa harus isi semua field
  -- IF v_source.document_number is null or v_source.document_number = '' then
  --   raise exception 'Nomor dokumen wajib diisi';
  -- end if;
  -- IF v_source.document_date is null then
  --   raise exception 'Tanggal dokumen wajib diisi';
  -- end if;
  -- IF v_source.responsible_person is null or v_source.responsible_person = '' then
  --   raise exception 'Penanggung jawab wajib diisi';
  -- end if;
  -- IF v_source.effective_date is null then
  --   raise exception 'Tanggal berlaku wajib diisi';
  -- end if;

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
$$ LANGUAGE plpgsql;