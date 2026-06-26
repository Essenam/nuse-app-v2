-- ─── Inventory items — Pro tier feature ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS inventory_items (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name             text NOT NULL,
  qty              numeric NOT NULL DEFAULT 0,
  unit             text NOT NULL DEFAULT 'unité',
  cost_per_unit    numeric NOT NULL DEFAULT 0,
  alert_threshold  numeric NOT NULL DEFAULT 5,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;

-- Users can only see and modify their own inventory
CREATE POLICY "inventory_own"
  ON inventory_items FOR ALL
  USING   (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Index for fast per-user lookups
CREATE INDEX IF NOT EXISTS inventory_items_user_idx ON inventory_items(user_id);

-- Auto-update updated_at on row change
CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS inventory_items_updated ON inventory_items;
CREATE TRIGGER inventory_items_updated
  BEFORE UPDATE ON inventory_items
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();
