CREATE TABLE public.learning_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title_fr text NOT NULL, title_en text NOT NULL,
  intro_fr text, intro_en text,
  pass_percent integer NOT NULL DEFAULT 70 CHECK (pass_percent BETWEEN 1 AND 100),
  certificate_title_fr text NOT NULL, certificate_title_en text NOT NULL,
  certificate_body_fr text NOT NULL, certificate_body_en text NOT NULL,
  certificate_note_fr text NOT NULL, certificate_note_en text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.learning_chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.learning_programs(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 1,
  title_fr text NOT NULL, title_en text NOT NULL,
  milestone_fr text, milestone_en text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.learning_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_key text UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
  chapter_id uuid NOT NULL REFERENCES public.learning_chapters(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 1,
  title_fr text NOT NULL, title_en text NOT NULL,
  desc_fr text, desc_en text,
  video_url text,
  video_langs text[] NOT NULL DEFAULT '{}',
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('published','planned')),
  required boolean NOT NULL DEFAULT true,
  factual boolean NOT NULL DEFAULT false,
  source_url text,
  reviewed_at date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON COLUMN public.learning_lessons.lesson_key IS 'Matches lesson_progress.lesson_id so existing progress is kept.';
COMMENT ON COLUMN public.learning_lessons.factual IS 'Insurance/AMU facts: publishing or editing needs source_url and reviewed_at.';
CREATE TABLE public.learning_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.learning_lessons(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 1,
  question_fr text NOT NULL, question_en text NOT NULL,
  options_fr text[] NOT NULL, options_en text[] NOT NULL,
  correct_index integer NOT NULL DEFAULT 0,
  audio_key text,
  in_final boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (correct_index >= 0 AND correct_index < cardinality(options_fr) AND cardinality(options_fr) = cardinality(options_en))
);
CREATE TABLE public.learning_assessment_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  program_id uuid NOT NULL REFERENCES public.learning_programs(id) ON DELETE CASCADE,
  score integer NOT NULL, total integer NOT NULL, passed boolean NOT NULL,
  missed_lesson_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.learning_certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  program_id uuid NOT NULL REFERENCES public.learning_programs(id) ON DELETE CASCADE,
  recipient_name text NOT NULL,
  issued_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, program_id)
);
CREATE INDEX ON public.learning_chapters(program_id, sort_order);
CREATE INDEX ON public.learning_lessons(chapter_id, sort_order);
CREATE INDEX ON public.learning_questions(lesson_id, sort_order);
CREATE INDEX ON public.learning_assessment_attempts(user_id, program_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.learning_programs, public.learning_chapters, public.learning_lessons, public.learning_questions TO authenticated;
GRANT SELECT ON public.learning_assessment_attempts, public.learning_certificates TO authenticated;
GRANT ALL ON public.learning_programs, public.learning_chapters, public.learning_lessons, public.learning_questions, public.learning_assessment_attempts, public.learning_certificates TO service_role;

ALTER TABLE public.learning_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_assessment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_certificates ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_learning_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'admin') OR public.is_super_admin(auth.uid())
$$;
GRANT EXECUTE ON FUNCTION public.is_learning_admin() TO authenticated;

CREATE POLICY "Signed-in users read programs" ON public.learning_programs FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage programs" ON public.learning_programs FOR ALL TO authenticated USING (public.is_learning_admin()) WITH CHECK (public.is_learning_admin());
CREATE POLICY "Signed-in users read chapters" ON public.learning_chapters FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage chapters" ON public.learning_chapters FOR ALL TO authenticated USING (public.is_learning_admin()) WITH CHECK (public.is_learning_admin());
CREATE POLICY "Users read published lessons" ON public.learning_lessons FOR SELECT TO authenticated USING (status = 'published' OR public.is_learning_admin());
CREATE POLICY "Admins manage lessons" ON public.learning_lessons FOR ALL TO authenticated USING (public.is_learning_admin()) WITH CHECK (public.is_learning_admin());
CREATE POLICY "Signed-in users read questions" ON public.learning_questions FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage questions" ON public.learning_questions FOR ALL TO authenticated USING (public.is_learning_admin()) WITH CHECK (public.is_learning_admin());
CREATE POLICY "Users read own attempts" ON public.learning_assessment_attempts FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_learning_admin());
CREATE POLICY "Users read own certificates" ON public.learning_certificates FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_learning_admin());

CREATE TRIGGER learning_programs_touch BEFORE UPDATE ON public.learning_programs FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER learning_chapters_touch BEFORE UPDATE ON public.learning_chapters FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER learning_lessons_touch BEFORE UPDATE ON public.learning_lessons FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER learning_questions_touch BEFORE UPDATE ON public.learning_questions FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.submit_final_assessment(_program_id uuid, _answers jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _total int; _score int; _pct int; _passed boolean;
  _missing int; _missed uuid[]; _name text; _cert record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  SELECT pass_percent INTO _pct FROM learning_programs WHERE id = _program_id AND active;
  IF _pct IS NULL THEN RAISE EXCEPTION 'program_not_found'; END IF;

  SELECT count(*) INTO _missing
  FROM learning_lessons l JOIN learning_chapters c ON c.id = l.chapter_id
  WHERE c.program_id = _program_id AND l.status = 'published' AND l.required
    AND NOT EXISTS (SELECT 1 FROM lesson_progress p WHERE p.user_id = _uid AND p.lesson_id = l.lesson_key AND p.completed);
  IF _missing > 0 THEN RETURN jsonb_build_object('error', 'lessons_missing', 'missing', _missing); END IF;

  SELECT count(*),
         count(*) FILTER (WHERE (_answers ->> q.id::text)::int = q.correct_index),
         coalesce(array_agg(DISTINCT q.lesson_id) FILTER (WHERE (_answers ->> q.id::text) IS NULL OR (_answers ->> q.id::text)::int <> q.correct_index), '{}')
    INTO _total, _score, _missed
  FROM learning_questions q JOIN learning_lessons l ON l.id = q.lesson_id JOIN learning_chapters c ON c.id = l.chapter_id
  WHERE c.program_id = _program_id AND q.in_final AND l.status = 'published';
  IF _total = 0 THEN RETURN jsonb_build_object('error', 'no_questions'); END IF;

  _passed := (_score * 100) >= (_pct * _total);
  INSERT INTO learning_assessment_attempts (user_id, program_id, score, total, passed, missed_lesson_ids)
  VALUES (_uid, _program_id, _score, _total, _passed, _missed);

  IF _passed THEN
    SELECT coalesce(nullif(trim(name), ''), phone) INTO _name FROM profiles WHERE id = _uid;
    INSERT INTO learning_certificates (user_id, program_id, recipient_name)
    VALUES (_uid, _program_id, coalesce(_name, ''))
    ON CONFLICT (user_id, program_id) DO NOTHING;
  END IF;
  SELECT * INTO _cert FROM learning_certificates WHERE user_id = _uid AND program_id = _program_id;
  RETURN jsonb_build_object('score', _score, 'total', _total, 'passed', _passed, 'pass_percent', _pct,
    'missed_lesson_ids', to_jsonb(_missed),
    'certificate', CASE WHEN _cert.id IS NULL THEN NULL ELSE jsonb_build_object('recipient_name', _cert.recipient_name, 'issued_at', _cert.issued_at) END);
END $$;
REVOKE ALL ON FUNCTION public.submit_final_assessment(uuid, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_final_assessment(uuid, jsonb) TO authenticated;

-- Starter program built from the existing lessons (initial content for the new tables).
INSERT INTO public.learning_programs (id, slug, title_fr, title_en, intro_fr, intro_en, pass_percent, certificate_title_fr, certificate_title_en, certificate_body_fr, certificate_body_en, certificate_note_fr, certificate_note_en) VALUES ('00000000-0000-4000-a000-000000000001', 'take-charge',
'Je prends le pouvoir sur mon activité', 'Take charge of my business',
'Un parcours en trois étapes pour mieux suivre votre argent, préparer vos projets et les imprévus, et grandir avec confiance.',
'A three-step path to follow your money, plan for projects and surprises, and grow with confidence.',
70,
'Attestation de réussite Nuse', 'Nuse Certificate of Completion',
'a suivi toutes les leçons et réussi le test final du programme', 'has completed all lessons and passed the final test of the program',
'Cette attestation confirme la réussite d''un programme d''apprentissage Nuse. Ce n''est pas un diplôme ni une qualification professionnelle reconnue.',
'This certificate confirms completion of a Nuse learning program. It is not an accredited professional qualification.');

INSERT INTO public.learning_chapters (id, program_id, sort_order, title_fr, title_en, milestone_fr, milestone_en) VALUES
('00000000-0000-4000-a000-0000000000c1', '00000000-0000-4000-a000-000000000001', 1, 'Je comprends mon activité', 'I understand my business', 'Bravo ! Vous savez maintenant lire ce qui entre et ce qui sort.', 'Well done! You can now read what comes in and what goes out.'),
('00000000-0000-4000-a000-0000000000c2', '00000000-0000-4000-a000-000000000001', 2, 'Je prépare mes projets et les imprévus', 'I plan for my projects and for surprises', 'Bravo ! Vous savez mettre de côté pour vos projets et pour la santé.', 'Well done! You know how to set money aside for your plans and for health.'),
('00000000-0000-4000-a000-0000000000c3', '00000000-0000-4000-a000-000000000001', 3, 'Je grandis avec confiance', 'I grow with confidence', 'Bravo ! Vous êtes prête à parler financement en connaissant vos chiffres.', 'Well done! You are ready to talk about financing, knowing your numbers.');

INSERT INTO public.learning_lessons (id, lesson_key, chapter_id, sort_order, title_fr, title_en, desc_fr, desc_en, video_url, video_langs, status, required, factual) VALUES
('00000000-0000-4000-a000-000000000101', '1', '00000000-0000-4000-a000-0000000000c1', 1, 'Pourquoi suivre votre argent ?', 'Why Track Your Money?', 'Découvrez pourquoi connaître vos chiffres est important.', 'Learn why knowing your numbers matters.', '/videos/lesson-1.mp4', ARRAY['fr','en','ew'], 'published', true, false),
('00000000-0000-4000-a000-000000000102', '2', '00000000-0000-4000-a000-0000000000c1', 2, 'Séparer professionnel et personnel', 'Separating Business & Personal', 'Gardez l''argent du business séparé du personnel.', 'Keep business money separate from personal.', '/videos/lesson-2.mp4', ARRAY['fr','en','ew'], 'published', true, false),
('00000000-0000-4000-a000-000000000103', '3', '00000000-0000-4000-a000-0000000000c1', 3, 'Comprendre les marges bénéficiaires', 'Understanding Profit Margins', 'Apprenez ce que signifie la marge pour votre entreprise.', 'Learn what profit margin means for your business.', '/videos/lesson-3.mp4', ARRAY['fr','en'], 'published', true, false),
('00000000-0000-4000-a000-000000000106', '6', '00000000-0000-4000-a000-0000000000c1', 4, 'Fixer le prix de vos produits', 'Pricing Your Products', 'Fixez des prix qui couvrent vos coûts et génèrent du profit.', 'Set prices that cover costs and make profit.', '/videos/lesson-6.mp4', ARRAY['fr','en'], 'published', true, false),
('00000000-0000-4000-a000-000000000104', '4', '00000000-0000-4000-a000-0000000000c2', 1, 'Épargner pour votre entreprise', 'Saving for Your Business', 'Comment mettre de l''argent de côté pour grandir.', 'How to set aside money for growth.', '/videos/lesson-4.mp4', ARRAY['fr','en'], 'published', true, false),
('00000000-0000-4000-a000-000000000107', '7', '00000000-0000-4000-a000-0000000000c2', 2, 'Quand la maladie touche le commerce', 'When illness hits the business', 'Une petite réserve santé chaque semaine, et la maladie ne mange plus l’argent du stock.', 'A small health reserve each week keeps an illness from eating your stock money.', NULL, ARRAY[]::text[], 'published', true, false),
('00000000-0000-4000-a000-000000000109', '9', '00000000-0000-4000-a000-0000000000c2', 3, 'Cotiser ensemble pour la santé', 'Saving together for health', 'Dans une tontine santé ou une mutuelle, chacune verse un peu pour que personne ne reste sans soins.', 'In a health tontine or mutual, everyone pays a little so no one goes without care.', NULL, ARRAY[]::text[], 'published', true, false),
('00000000-0000-4000-a000-000000000108', '8', '00000000-0000-4000-a000-0000000000c2', 4, 'L’AMU : c’est quoi, ça paie quoi ?', 'AMU: what it is and what it pays', 'L’AMU prend en charge une partie des soins. Comment s’inscrire, quoi apporter.', 'AMU covers part of the cost of care. Learn how to sign up and what to bring.', NULL, ARRAY[]::text[], 'published', true, true),
('00000000-0000-4000-a000-000000000105', '5', '00000000-0000-4000-a000-0000000000c3', 1, 'Accéder aux prêts', 'Getting Access to Loans', 'Comment l''historique financier vous aide à emprunter.', 'How financial history helps you borrow.', '/videos/lesson-5.mp4', ARRAY['fr','en'], 'published', true, false);

INSERT INTO public.learning_lessons (chapter_id, sort_order, title_fr, title_en, status, required) VALUES
('00000000-0000-4000-a000-0000000000c3', 2, 'Bien gérer un prêt en cours', 'Managing a loan I already have', 'planned', true),
('00000000-0000-4000-a000-0000000000c3', 3, 'Utiliser mes chiffres pour décider', 'Using my records to make decisions', 'planned', true);

INSERT INTO public.learning_questions (lesson_id, sort_order, question_fr, question_en, options_fr, options_en, correct_index, audio_key, in_final) VALUES
('00000000-0000-4000-a000-000000000101', 1, 'Pourquoi est-il important de suivre son argent ?', 'Why is tracking money important?', ARRAY['Pour impressionner les amis','Pour connaître son profit','Pour dépenser plus','Pour éviter le travail'], ARRAY['To impress friends','To know your profit','To spend more','To avoid work'], 1, 'q1_1', true),
('00000000-0000-4000-a000-000000000101', 2, 'Qu''est-ce que le profit ?', 'What is profit?', ARRAY['Total des ventes','Revenus moins dépenses','L''argent en banque','Revenu quotidien'], ARRAY['Total sales','Income minus expenses','Money in the bank','Daily revenue'], 1, 'q1_2', false),
('00000000-0000-4000-a000-000000000101', 3, 'À quelle fréquence faut-il suivre ?', 'How often should you track?', ARRAY['Une fois par an','Chaque mois','Chaque jour','Jamais'], ARRAY['Once a year','Every month','Every day','Never'], 2, 'q1_3', false),
('00000000-0000-4000-a000-000000000102', 1, 'Faut-il mélanger argent personnel et professionnel ?', 'Should you mix personal and business money?', ARRAY['Oui','Non','Parfois','Seulement le week-end'], ARRAY['Yes','No','Sometimes','Only on weekends'], 1, 'q2_1', true),
('00000000-0000-4000-a000-000000000102', 2, 'Qu''est-ce qui aide à séparer l''argent ?', 'What helps separate money?', ARRAY['Deux comptes','Dépenser plus','L''ignorer','Emprunter'], ARRAY['Two accounts','Spending more','Ignoring it','Borrowing'], 0, 'q2_2', false),
('00000000-0000-4000-a000-000000000102', 3, 'Pourquoi séparer l''argent du business ?', 'Why separate business money?', ARRAY['Pour paraître professionnel','Pour connaître le vrai profit','Pour cacher l''argent','Aucune raison'], ARRAY['To look professional','To know true profit','To hide money','No reason'], 1, 'q2_3', false),
('00000000-0000-4000-a000-000000000103', 1, 'Qu''est-ce qu''une bonne marge bénéficiaire ?', 'What is a good profit margin?', ARRAY['0%','10%','50% ou plus','Tout nombre négatif'], ARRAY['0%','10%','50% or more','Any negative number'], 2, 'q3_1', true),
('00000000-0000-4000-a000-000000000103', 2, 'Comment améliorer sa marge ?', 'How to improve profit margin?', ARRAY['Augmenter les prix ou réduire les coûts','Ignorer les dépenses','Emprunter plus','Arrêter de vendre'], ARRAY['Increase prices or reduce costs','Ignore expenses','Borrow more','Stop selling'], 0, 'q3_2', false),
('00000000-0000-4000-a000-000000000103', 3, 'La marge bénéficiaire se calcule comme...', 'Profit margin is calculated as...', ARRAY['Revenus + Dépenses','(Profit / Revenus) × 100','Dépenses / Revenus','Au hasard'], ARRAY['Income + Expenses','(Profit / Income) × 100','Expenses / Income','Random guess'], 1, 'q3_3', false),
('00000000-0000-4000-a000-000000000106', 1, 'Le prix doit couvrir...', 'Price should cover...', ARRAY['Seulement les matériaux','Matériaux + main-d''œuvre + profit','Ce que vous voulez','Rien'], ARRAY['Only materials','Materials + labor + profit','Whatever you feel like','Nothing'], 1, 'q6_1', true),
('00000000-0000-4000-a000-000000000106', 2, 'Si votre prix est trop bas ?', 'What if your price is too low?', ARRAY['Plus de clients toujours','Vous perdez de l''argent','Rien ne se passe','Vous devenez célèbre'], ARRAY['More customers always','You lose money','Nothing happens','You get famous'], 1, 'q6_2', false),
('00000000-0000-4000-a000-000000000106', 3, 'Comment connaître le bon prix ?', 'How to know the right price?', ARRAY['Copier les concurrents','Calculer vos coûts et ajouter le profit','Deviner au hasard','Demander à vos enfants'], ARRAY['Copy competitors','Calculate your costs and add profit','Guess randomly','Ask your children'], 1, 'q6_3', false),
('00000000-0000-4000-a000-000000000104', 1, 'Combien devriez-vous épargner du profit ?', 'How much should you save from profit?', ARRAY['Rien','10-20%','100%','Seulement le reste'], ARRAY['Nothing','10-20%','100%','Only leftover'], 1, 'q4_1', true),
('00000000-0000-4000-a000-000000000104', 2, 'Où mettre l''épargne ?', 'Where should savings go?', ARRAY['Sous le matelas','Un compte d''épargne séparé','Tout dépenser','Donner aux amis'], ARRAY['Under the mattress','A separate savings account','Spend it all','Give to friends'], 1, 'q4_2', false),
('00000000-0000-4000-a000-000000000104', 3, 'L''épargne aide avec...', 'Savings help with...', ARRAY['Les urgences et la croissance','Rien','Plus de dettes','Moins de revenus'], ARRAY['Emergencies and growth','Nothing','More debt','Less income'], 0, 'q4_3', false),
('00000000-0000-4000-a000-000000000107', 1, 'Pourquoi prévoir les dépenses de santé ?', 'Why plan for health costs?', ARRAY['Ce n''est pas utile','Pour que la maladie ne prenne pas l''argent du commerce','Pour acheter plus de stock','Pour payer le loyer'], ARRAY['It is not useful','So illness does not take your business money','To buy more stock','To pay rent'], 1, 'q7_1', true),
('00000000-0000-4000-a000-000000000107', 2, 'Quelle est une bonne habitude ?', 'What is a good habit?', ARRAY['Mettre un petit montant de côté chaque semaine','Attendre d''être malade','Emprunter à chaque fois','Tout dépenser'], ARRAY['Save a small amount for health each week','Wait until you are sick','Borrow every time','Spend everything'], 0, 'q7_2', false),
('00000000-0000-4000-a000-000000000109', 1, 'Une mutuelle de santé, c’est…', 'A health mutual is…', ARRAY['Une boutique','Un groupe qui partage les frais de santé','Un prêt bancaire','Un hôpital'], ARRAY['A shop','A group that shares health costs','A bank loan','A hospital'], 1, 'q9_1', true),
('00000000-0000-4000-a000-000000000109', 2, 'Où suivre votre réserve santé dans Nuse ?', 'Where can you follow your health savings in Nuse?', ARRAY['Nulle part','Dans Santé & Épargne, en cagnotte','Dans Ventes','Dans Cadeau'], ARRAY['Nowhere','In Savings & Health, as a goal','In Sales','In Gift'], 1, 'q9_2', false),
('00000000-0000-4000-a000-000000000108', 1, 'Que fait l''AMU ?', 'What does AMU do?', ARRAY['Elle donne des prêts','Elle vend des médicaments','Elle paie une partie de vos soins','Rien'], ARRAY['Gives loans','Sells medicine','Pays part of your health care','Nothing'], 2, 'q8_1', true),
('00000000-0000-4000-a000-000000000108', 2, 'Avant d’aller au centre de santé, il faut…', 'Before going to a clinic, you should…', ARRAY['Vérifier s''il accepte l''AMU','Ne prendre aucun papier','Y aller seulement la nuit','Payer le double'], ARRAY['Check if it accepts AMU','Bring no papers','Go at night only','Pay double'], 0, 'q8_2', false),
('00000000-0000-4000-a000-000000000105', 1, 'Que regardent les prêteurs ?', 'What do lenders look at?', ARRAY['Vos vêtements','L''historique financier','Les réseaux sociaux','Rien'], ARRAY['Your clothes','Financial history','Social media','Nothing'], 1, 'q5_1', true),
('00000000-0000-4000-a000-000000000105', 2, 'Comment Nuse aide avec les prêts ?', 'How does Nuse help with loans?', ARRAY['Il donne de l''argent gratuit','Il construit l''historique financier','Il cache vos données','Il ne fait rien'], ARRAY['It gives free money','It builds financial history','It hides your data','It does nothing'], 1, 'q5_2', false),
('00000000-0000-4000-a000-000000000105', 3, 'Après combien de jours de suivi peut-on accéder aux prêts ?', 'After how many days of tracking can you access loans?', ARRAY['7 jours','30 jours','90 jours','365 jours'], ARRAY['7 days','30 days','90 days','365 days'], 2, 'q5_3', false);

-- Insurance/AMU facts need a source and review date before being published or changed.
CREATE OR REPLACE FUNCTION public.validate_learning_lesson() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.factual AND NEW.status = 'published' AND (coalesce(trim(NEW.source_url), '') = '' OR NEW.reviewed_at IS NULL) THEN
    IF TG_OP = 'INSERT' OR OLD.status <> 'published' OR NOT OLD.factual
       OR NEW.title_fr IS DISTINCT FROM OLD.title_fr OR NEW.title_en IS DISTINCT FROM OLD.title_en
       OR NEW.desc_fr IS DISTINCT FROM OLD.desc_fr OR NEW.desc_en IS DISTINCT FROM OLD.desc_en THEN
      RAISE EXCEPTION 'source_required' USING HINT = 'Add a source link and review date before publishing this lesson.';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER learning_lessons_validate BEFORE INSERT OR UPDATE ON public.learning_lessons FOR EACH ROW EXECUTE FUNCTION public.validate_learning_lesson();