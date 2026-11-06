-- 0012_fix_embedding_dimensions.sql
-- Ubah dimensi embedding dari 1536 ke 768 (sesuai model gemini-embedding-001)
-- AGENTS A6: migrasi DB untuk konsistensi model embedding

-- Hapus index HNSW lama (tidak bisa alter column dengan index)
drop index if exists source_chunks_embedding_idx;

-- Ubah kolom embedding ke 768 dimensi
alter table source_chunks
alter column embedding type vector(768);

-- Buat index HNSW baru untuk 768 dimensi
create index source_chunks_embedding_idx on source_chunks using hnsw (embedding vector_cosine_ops);

-- Update fungsi match_chunks untuk 768 dimensi
create or replace function match_chunks(query_embedding vector(768), match_count int, min_score float)
returns table (id uuid, source_id uuid, content text, section_ref text, score float)
language sql stable as $$
  select c.id, c.source_id, c.content, c.section_ref, 1 - (c.embedding <=> query_embedding) as score
  from source_chunks c
  join sources s on s.id = c.source_id
  where s.status = 'active'
    and s.effective_date <= current_date
    and (s.review_due_date is null or s.review_due_date >= current_date)
    and 1 - (c.embedding <=> query_embedding) >= min_score
  order by c.embedding <=> query_embedding
  limit match_count
$$;