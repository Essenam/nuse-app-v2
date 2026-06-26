-- Partner access requests — anyone can submit, only admins can read/update.
CREATE TABLE IF NOT EXISTS partner_requests (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name            text        NOT NULL,
  email           text        NOT NULL,
  organization    text        NOT NULL,
  phone           text,
  message         text,
  status          text        NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note      text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  reviewed_at     timestamptz
);

ALTER TABLE partner_requests ENABLE ROW LEVEL SECURITY;

-- Anyone (including anon) can insert a request
CREATE POLICY "anyone can submit partner request"
  ON partner_requests FOR INSERT
  WITH CHECK (true);

-- Only admins can read and update
CREATE POLICY "admins can manage partner requests"
  ON partner_requests FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid()
        AND role IN ('admin', 'super_admin')
    )
  );
