ALTER TABLE public.learning_programs
  ADD COLUMN IF NOT EXISTS certificate_kicker_fr text NOT NULL DEFAULT 'Programme d''apprentissage',
  ADD COLUMN IF NOT EXISTS certificate_kicker_en text NOT NULL DEFAULT 'Learning program',
  ADD COLUMN IF NOT EXISTS certificate_awarded_fr text NOT NULL DEFAULT 'Nuse décerne cette attestation à',
  ADD COLUMN IF NOT EXISTS certificate_awarded_en text NOT NULL DEFAULT 'Nuse awards this certificate to',
  ADD COLUMN IF NOT EXISTS certificate_closing_fr text NOT NULL DEFAULT 'et réussi son évaluation finale.',
  ADD COLUMN IF NOT EXISTS certificate_closing_en text NOT NULL DEFAULT 'and passing the final assessment.',
  ADD COLUMN IF NOT EXISTS level_number integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS level_name_fr text NOT NULL DEFAULT 'Les bases',
  ADD COLUMN IF NOT EXISTS level_name_en text NOT NULL DEFAULT 'The basics';

UPDATE public.learning_programs SET
  certificate_title_fr = 'Attestation de réussite',
  certificate_title_en = 'Certificate of Achievement',
  certificate_body_fr = 'pour avoir terminé le programme',
  certificate_body_en = 'for completing the program'
WHERE slug = 'take-charge';