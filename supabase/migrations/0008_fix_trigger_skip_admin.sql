-- Migration 0008: Fix trigger create_citizen_account - skip admin users
--
-- Bug: Trigger mencoba insert citizen_account untuk admin, tapi admin seharusnya
-- hanya ada di tabel profiles. Trigger ini hanya untuk citizen signup biasa.
--
-- Solusi: Skip insert jika user sudah ada di public.profiles (admin).

CREATE OR REPLACE FUNCTION create_citizen_account()
RETURNS trigger AS $$
BEGIN
  -- Skip jika sudah ada di profiles (admin)
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = NEW.id) THEN
    RETURN NEW;
  END IF;

  -- Insert citizen_account untuk user biasa (non-admin)
  INSERT INTO public.citizen_accounts (id, email)
  VALUES (NEW.id, NEW.email)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION create_citizen_account IS
  'Auto-create citizen_account untuk user baru via Auth.signUp. Skip admin (ada di profiles).';