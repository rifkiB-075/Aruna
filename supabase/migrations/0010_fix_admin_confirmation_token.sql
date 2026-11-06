-- Migration 0009: Fix admin user confirmation_token NULL issue
--
-- Bug: Admin dari seed punya confirmation_token NULL, tapi Supabase Auth expect string.
-- Error: "sql: Scan error on column index 3, name confirmation_token: converting NULL to string is unsupported"
--
-- Solusi: Set confirmation_token jadi empty string untuk admin existing.

UPDATE auth.users
SET
  confirmation_token = '',
  confirmation_sent_at = COALESCE(confirmation_sent_at, now()),
  updated_at = now()
WHERE email = 'admin@aruna.local' AND confirmation_token IS NULL;