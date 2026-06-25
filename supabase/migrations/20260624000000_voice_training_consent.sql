-- ─────────────────────────────────────────────────────────────────
-- Voice training consent & anonymized training bucket
-- ─────────────────────────────────────────────────────────────────
-- 1. Add consent + review tracking to voice_corrections
-- 2. Create a private voice-training bucket (admin-only)
-- 3. RLS so only admins can write to voice-training
-- 4. Allow admins to UPDATE voice_corrections (mark reviewed)
-- ─────────────────────────────────────────────────────────────────

-- 1. Consent columns on voice_corrections
ALTER TABLE public.voice_corrections
  ADD COLUMN IF NOT EXISTS consent_to_training BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS reviewed_for_training BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS training_approved_at TIMESTAMPTZ;

-- 2. Private training bucket — anonymized audio only, no user PII in paths
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'voice-training',
  'voice-training',
  false,
  10485760,  -- 10 MB cap per file
  ARRAY['audio/webm', 'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/ogg']
)
ON CONFLICT (id) DO NOTHING;

-- 3. Storage RLS — admins and superadmins only
CREATE POLICY "Admins can upload to voice-training"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'voice-training'
    AND public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Admins can read voice-training"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'voice-training'
    AND public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Admins can delete from voice-training"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'voice-training'
    AND public.has_role(auth.uid(), 'admin')
  );

-- 4. Allow admins to UPDATE voice_corrections (mark reviewed_for_training)
CREATE POLICY "Admins can update voice corrections"
  ON public.voice_corrections FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
