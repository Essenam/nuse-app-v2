
-- voice_corrections table
CREATE TABLE public.voice_corrections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  language text NOT NULL,
  original_transcript text NOT NULL DEFAULT '',
  corrected_transcript text NOT NULL,
  audio_path text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.voice_corrections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users insert own corrections"
  ON public.voice_corrections FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users read own corrections"
  ON public.voice_corrections FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users delete own corrections"
  ON public.voice_corrections FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins read all corrections"
  ON public.voice_corrections FOR SELECT TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX voice_corrections_user_id_idx ON public.voice_corrections(user_id);
CREATE INDEX voice_corrections_language_idx ON public.voice_corrections(language);

-- Storage bucket for the audio
INSERT INTO storage.buckets (id, name, public)
VALUES ('voice-corrections', 'voice-corrections', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Users upload own voice audio"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'voice-corrections'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users read own voice audio"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'voice-corrections'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users delete own voice audio"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'voice-corrections'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Admins read all voice audio"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'voice-corrections'
    AND has_role(auth.uid(), 'admin'::app_role)
  );
