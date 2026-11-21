UPDATE auth.users
SET
  confirmation_token = '',
  email_change = '',
  email_change_token_new = '',
  phone = '',
  phone_change = '',
  phone_change_token = '',
  email_confirmed_at = COALESCE(email_confirmed_at, now())
WHERE email = 'admin@aruna.local';