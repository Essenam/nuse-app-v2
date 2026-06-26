-- ─── Pro tier ────────────────────────────────────────────────────────────────
-- 1. Add tier column to profiles ('free' | 'pro')
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS tier text NOT NULL DEFAULT 'free'
  CHECK (tier IN ('free', 'pro'));

-- 2. Pro lessons — managed by admin, read by pro users
CREATE TABLE IF NOT EXISTS pro_lessons (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_fr      text NOT NULL,
  title_en      text NOT NULL,
  description_fr text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  video_url     text,               -- YouTube, Vimeo embed URL, or /videos/... path
  thumbnail_url text,
  duration_label text NOT NULL DEFAULT '',
  tags          text[] NOT NULL DEFAULT '{}',
  order_index   integer NOT NULL DEFAULT 0,
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE pro_lessons ENABLE ROW LEVEL SECURITY;

-- Admin: full access
CREATE POLICY "admin_all_pro_lessons"
  ON pro_lessons FOR ALL
  USING   (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin','super_admin')))
  WITH CHECK (EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('admin','super_admin')));

-- Pro users: read active lessons
CREATE POLICY "pro_users_read_lessons"
  ON pro_lessons FOR SELECT
  USING (
    active = true
    AND EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND tier = 'pro')
  );

-- 3. Pro goals — optional weekly/monthly targets
CREATE TABLE IF NOT EXISTS pro_goals (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type       text NOT NULL CHECK (type IN ('weekly_sales','monthly_sales','monthly_savings','monthly_profit')),
  target     numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE pro_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pro_goals_own"
  ON pro_goals FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Index for fast per-user lookups
CREATE INDEX IF NOT EXISTS pro_goals_user_idx ON pro_goals(user_id);

-- Seed a few example lessons (inactive by default so admin activates them)
INSERT INTO pro_lessons (title_fr, title_en, description_fr, description_en, duration_label, order_index, active)
VALUES
  ('Comprendre votre bénéfice', 'Understanding your profit',
   'Apprenez à calculer votre bénéfice net chaque semaine pour savoir si votre commerce grandit.',
   'Learn to calculate your weekly net profit so you know if your business is growing.',
   '3 min', 1, false),
  ('Fixer un bon prix de vente', 'Pricing your products right',
   'Comment couvrir vos coûts et ajouter une marge raisonnable sans perdre de clients.',
   'How to cover your costs and add a fair margin without losing customers.',
   '4 min', 2, false),
  ('Séparer les finances', 'Separating business and personal money',
   'Pourquoi mélanger l''argent du ménage et celui du commerce est dangereux — et comment éviter ça.',
   'Why mixing household and business money is risky — and how to avoid it.',
   '3 min', 3, false),
  ('Gérer vos stocks', 'Managing your stock',
   'Suivre ce que vous achetez et vendez pour éviter les ruptures et les surplus.',
   'Track what you buy and sell to avoid shortages and overstock.',
   '5 min', 4, false),
  ('Constituer une épargne', 'Building savings',
   'La règle du 10% : mettre de côté un peu chaque jour pour faire face aux imprévus.',
   'The 10% rule: set aside a little each day to handle unexpected costs.',
   '3 min', 5, false);
