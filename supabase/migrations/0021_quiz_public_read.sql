-- 0021_quiz_public_read.sql
-- Kuis terbit tidak pernah terbaca publik: 0001 hanya membuat policy admin
-- untuk quizzes/quiz_questions, dan 0019 mempertahankannya, sehingga
-- /api/quiz (client pengguna/anon) selalu kosong meski kuis sudah published.
-- Pola sama dengan contents_public_read (0001) dan hoax_claims_public_read
-- (0020): publik hanya boleh membaca yang sudah diterbitkan.
-- Idempoten (drop-if-exists) agar aman diterapkan ulang dari SQL editor.

drop policy if exists quizzes_public_read on quizzes;
create policy quizzes_public_read on quizzes for select
  using (status = 'published');

drop policy if exists quiz_q_public_read on quiz_questions;
create policy quiz_q_public_read on quiz_questions for select
  using (
    exists (
      select 1 from quizzes q
      where q.id = quiz_id
        and q.status = 'published'
    )
  );
