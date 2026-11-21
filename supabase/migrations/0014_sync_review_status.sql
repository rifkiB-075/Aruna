-- Sync review_status dengan status otomatis
-- Ketika status berubah, review_status otomatis mengikuti

CREATE OR REPLACE FUNCTION sync_review_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Sync review_status berdasarkan status
  NEW.review_status = CASE
    WHEN NEW.status = 'draft' THEN 'draft'
    WHEN NEW.status = 'ready_for_review' AND (OLD.review_status IS NULL OR OLD.review_status = 'draft') THEN 'ready_for_review'
    WHEN NEW.status = 'active' THEN 'approved'
    WHEN NEW.status = 'rejected' THEN 'rejected'
    WHEN NEW.status = 'inactive' THEN COALESCE(NEW.review_status, 'draft')
    ELSE COALESCE(NEW.review_status, 'draft')
  END;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Hapus trigger lama kalau ada
DROP TRIGGER IF EXISTS sync_review_status_trigger ON sources;

-- Buat trigger
CREATE TRIGGER sync_review_status_trigger
  BEFORE INSERT OR UPDATE OF status ON sources
  FOR EACH ROW
  EXECUTE FUNCTION sync_review_status();

-- Fix data yang sudah tidak sinkron
UPDATE sources 
SET review_status = 'ready_for_review' 
WHERE status = 'ready_for_review' AND review_status != 'ready_for_review';

UPDATE sources 
SET review_status = 'approved' 
WHERE status = 'active' AND review_status NOT IN ('approved', 'ready_for_review');

UPDATE sources 
SET review_status = 'rejected' 
WHERE status = 'rejected' AND review_status != 'rejected';

UPDATE sources 
SET review_status = 'draft' 
WHERE status = 'draft' AND review_status NOT IN ('draft', 'ready_for_review');