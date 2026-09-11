ALTER TABLE public.voice_corrections
  ADD COLUMN IF NOT EXISTS consent_to_training boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reviewed_for_training boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS training_approved_at timestamptz;