-- Kuis: jejak pembuat/peninjau agar four-eyes bisa ditegakkan di aplikasi dan RLS.
-- Sebelumnya quizzes hanya (id, title, status), sehingga tidak ada cara
-- memeriksa "pembuat tidak boleh menyetujui kuisnya sendiri" setelah dibuat.
alter table quizzes
  add column created_at timestamptz not null default now(),
  add column created_by uuid references profiles (id),
  add column reviewed_by uuid references profiles (id),
  add column review_note text,
  add column generated_by_ai boolean not null default false,
  add column prompt_version text;

-- Peran admin yang boleh melihat kuis (semua status) dan soalnya.
drop policy if exists quizzes_admin_all on quizzes;
drop policy if exists quiz_q_admin_all on quiz_questions;

create policy quizzes_admin_read on quizzes for select
  using (public.current_role_name() in ('editor', 'reviewer', 'super_admin'));
create policy quiz_q_admin_read on quiz_questions for select
  using (public.current_role_name() in ('editor', 'reviewer', 'super_admin'));

-- Pembuatan: hanya editor, selalu in_review, dan tercatat sebagai pembuatnya.
create policy quizzes_editor_insert on quizzes for insert
  with check (
    public.current_role_name() = 'editor'
    and status = 'in_review'
    and created_by = auth.uid()
  );
create policy quiz_q_editor_insert on quiz_questions for insert
  with check (
    exists (
      select 1 from quizzes q
      where q.id = quiz_id
        and q.created_by = auth.uid()
        and q.status = 'in_review'
    )
  );

-- Pembersihan baris gagal oleh pembuatnya sendiri.
create policy quizzes_editor_delete_own on quizzes for delete
  using (public.current_role_name() = 'editor' and created_by = auth.uid() and status = 'in_review');
create policy quiz_q_editor_delete_own on quiz_questions for delete
  using (
    exists (
      select 1 from quizzes q
      where q.id = quiz_id
        and q.created_by = auth.uid()
        and q.status = 'in_review'
    )
  );

-- Keputusan: hanya reviewer/super_admin. Four-eyes ditegakkan trigger di bawah.
create policy quizzes_reviewer_update on quizzes for update
  using (public.current_role_name() in ('reviewer', 'super_admin'))
  with check (public.current_role_name() in ('reviewer', 'super_admin'));

-- Four-eyes di database: yang memutuskan bukan pembuat, dan reviewed_by selalu tercatat.
create or replace function enforce_quiz_review() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status in ('published', 'rejected') and old.status is distinct from new.status then
    if public.current_role_name() not in ('reviewer', 'super_admin') then
      raise exception 'Hanya penyetuju (reviewer) yang dapat memutuskan kuis';
    end if;
    if new.created_by is not null and new.created_by = auth.uid() then
      raise exception 'Pembuat kuis tidak boleh memutuskan kuisnya sendiri';
    end if;
    new.reviewed_by := auth.uid();
  end if;
  return new;
end $$;
create trigger quizzes_review before update on quizzes
  for each row execute function enforce_quiz_review();
