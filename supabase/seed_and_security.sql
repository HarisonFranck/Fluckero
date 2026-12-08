-- ============================================================
-- FLUCKERO - SCRIPT INITIAL DE SEED + RLS + RPC REVEAL SECURISE
-- A executer dans Supabase SQL Editor
-- ============================================================

-- ============================================================
-- 1. SEED INITIAL DES CATALOGUES (idempotent)
-- ============================================================

INSERT INTO public.professional_domains (name, name_en) VALUES
  ('Développement & Ingénierie Logicielle', 'Software Engineering & Development'),
  ('Intelligence Artificielle, ML & Data', 'Artificial Intelligence, ML & Data'),
  ('Architecture Cloud, DevOps & MLOps', 'Cloud Architecture, DevOps & MLOps'),
  ('Design Produit & Expérience Utilisateur', 'Product Design & UX'),
  ('Product Management & Opérations', 'Product Management & Operations'),
  ('Ressources Humaines & Leadership (RH / DRH)', 'Human Resources & Leadership (HR / CHRO)'),
  ('Stratégie, R&D & Direction Générale', 'Strategy, R&D & Executive Leadership'),
  ('Cybersécurité & Gouvernance', 'Cybersecurity & Governance')
ON CONFLICT (name) DO UPDATE SET name_en = EXCLUDED.name_en;

INSERT INTO public.sectors (name, name_en) VALUES
  ('Tech & Logiciels (SaaS)', 'Tech & SaaS'),
  ('Intelligence Artificielle & Data', 'AI & Data'),
  ('Numérique responsable', 'Sustainable Tech'),
  ('RH & Futur du travail', 'HR & Future of Work'),
  ('Cybersécurité & Cloud', 'Cybersecurity & Cloud'),
  ('Finance, Banque & FinTech', 'Finance & FinTech'),
  ('Santé & BioTech', 'Healthcare & BioTech'),
  ('Énergie & Climat', 'Energy & Climate'),
  ('Industrie & DeepTech', 'Industry & DeepTech'),
  ('Conseil & Services B2B', 'Consulting & B2B Services'),
  ('E-commerce & Retail', 'E-commerce & Retail'),
  ('Secteur public & EdTech', 'Public Sector & EdTech'),
  ('Culture & Médias', 'Culture & Media'),
  ('Logistique & Mobilité', 'Logistics & Mobility')
ON CONFLICT (name) DO UPDATE SET name_en = EXCLUDED.name_en;

INSERT INTO public.skill_categories (name, name_en) VALUES
  ('Tech, Data & IA', 'Tech, Data & AI'),
  ('Produit & Ops', 'Product & Ops'),
  ('RH & Stratégie', 'HR & Strategy')
ON CONFLICT (name) DO UPDATE SET name_en = EXCLUDED.name_en;

INSERT INTO public.skills (category_id, name, name_en, skill_type)
SELECT c.id, v.name, v.name_en, v.skill_type
FROM (VALUES
  ('Tech, Data & IA', 'Développement Full-Stack', 'Full-Stack Development', 'technical'),
  ('Tech, Data & IA', 'Développement Frontend & Mobile', 'Frontend & Mobile Dev', 'technical'),
  ('Tech, Data & IA', 'Développement Backend & API', 'Backend & API Dev', 'technical'),
  ('Tech, Data & IA', 'Ingénieur IA', 'AI Engineer', 'technical'),
  ('Tech, Data & IA', 'Machine Learning (ML)', 'Machine Learning (ML)', 'technical'),
  ('Tech, Data & IA', 'MLOps & LLMOps', 'MLOps & LLMOps', 'technical'),
  ('Tech, Data & IA', 'Data Engineer', 'Data Engineer', 'technical'),
  ('Tech, Data & IA', 'Data Science & Analytics', 'Data Science & Analytics', 'technical'),
  ('Tech, Data & IA', 'Architecture IA', 'AI Architecture', 'technical'),
  ('Tech, Data & IA', 'Architecture Cloud & DevOps', 'Cloud Architecture & DevOps', 'technical'),
  ('Tech, Data & IA', 'Cybersécurité', 'Cybersecurity', 'technical'),
  ('Tech, Data & IA', 'Gouvernance Data', 'Data Governance', 'domain'),
  ('Produit & Ops', 'Design Produit', 'Product Design', 'functional'),
  ('Produit & Ops', 'Product Management', 'Product Management', 'functional'),
  ('Produit & Ops', 'Assistant Virtuel & Ops', 'Virtual Assistant & Ops', 'functional'),
  ('Produit & Ops', 'No-Code & Automatisation', 'No-Code & Automation', 'technical'),
  ('Produit & Ops', 'Gestion de projet / PMO', 'Project Management / PMO', 'functional'),
  ('Produit & Ops', 'Facilitation', 'Facilitation', 'functional'),
  ('RH & Stratégie', 'Ressources Humaines (RH)', 'Human Resources (HR)', 'functional'),
  ('RH & Stratégie', 'DRH & Leadership RH', 'CHRO & HR Leadership', 'domain'),
  ('RH & Stratégie', 'Talent Acquisition & Recrutement', 'Talent Acquisition', 'functional'),
  ('RH & Stratégie', 'Stratégie R&D', 'R&D Strategy', 'domain'),
  ('RH & Stratégie', 'Direction Générale / C-Level', 'Executive / C-Level', 'domain'),
  ('RH & Stratégie', 'Finance & Contrôle', 'Finance & Controlling', 'domain'),
  ('RH & Stratégie', 'Growth & Ventes B2B', 'Growth & B2B Sales', 'functional'),
  ('RH & Stratégie', 'Juridique & Conformité', 'Legal & Compliance', 'domain')
) AS v(cat_name, name, name_en, skill_type)
JOIN public.skill_categories c ON c.name = v.cat_name
ON CONFLICT (name) DO UPDATE
SET category_id = EXCLUDED.category_id,
    name_en = EXCLUDED.name_en,
    skill_type = EXCLUDED.skill_type;

INSERT INTO public.intentions (name, name_en) VALUES
  ('Partager des idées', 'Share ideas'),
  ('Obtenir des conseils', 'Get advice'),
  ('Découvrir des compétences', 'Discover skills'),
  ('Rencontrer des personnes intéressantes', 'Meet interesting people'),
  ('Trouver des partenaires de collaboration', 'Find collaboration partners'),
  ('Échanger librement sur des sujets professionnels', 'Exchange freely on professional topics')
ON CONFLICT (name) DO UPDATE SET name_en = EXCLUDED.name_en;

INSERT INTO public.roles (name, description) VALUES
  ('admin', 'Administrateur plateforme : gestion éditoriale, vérifications de compétences et modération globale'),
  ('moderator', 'Modérateur : traitement des signalements, masquage de contenu et revue des justificatifs')
ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description;

-- ============================================================
-- 2. SEED EDITORIAL INITIAL (Question du jour + Archives + Dossiers)
-- ============================================================

INSERT INTO public.daily_questions (
  publication_date, domain, domain_en, question, question_en, prompt, prompt_en, status, published_at
)
SELECT
  '2026-12-03'::date,
  'Architecture & Produit',
  'Architecture & Product',
  'Comment décider de la fin d''une fonctionnalité qui fonctionne encore mais alourdit le produit ?',
  'How do you decide to sunset a feature that still works but weighs down the product?',
  'Partagez un critère concret, une expérience vécue ou une règle que vous appliquez avec votre équipe.',
  'Share a concrete criterion, lived experience, or rule you apply with your team.',
  'published',
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM public.daily_questions WHERE publication_date = '2026-12-03'::date
);

INSERT INTO public.daily_questions (
  publication_date, domain, domain_en, question, question_en, prompt, prompt_en, status, published_at
)
SELECT
  v.pub_date, v.domain, v.domain_en, v.question, v.question_en, v.prompt, v.prompt_en, 'archived', NOW() - interval '2 days'
FROM (VALUES
  ('2026-12-02'::date, 'Management & Culture', 'Management & Culture',
   'Quelle décision impopulaire a pourtant assaini durablement votre organisation ?',
   'Which unpopular decision ended up making your organization healthier long-term?',
   'Racontez le contexte sans nommer d''entreprise.',
   'Share the context without naming any company.'),
  ('2026-12-01'::date, 'Intelligence Artificielle', 'Artificial Intelligence',
   'Où tracez-vous la limite entre assistance IA utile et perte de jugement métier ?',
   'Where do you draw the line between useful AI assistance and loss of craft judgment?',
   'Précisez votre méthode de revue ou de validation humaine.',
   'Explain your human review or validation method.'),
  ('2026-11-30'::date, 'Architecture & Infra', 'Architecture & Infra',
   'À quel moment une architecture modulaire devient-elle plus coûteuse qu''un monolithe assumé ?',
   'When does a modular architecture become costlier than an intentional monolith?',
   'Appuyez-vous sur un seuil d''équipe ou de complexité.',
   'Ground your answer in team size or complexity thresholds.')
) AS v(pub_date, domain, domain_en, question, question_en, prompt, prompt_en)
WHERE NOT EXISTS (
  SELECT 1 FROM public.daily_questions dq WHERE dq.publication_date = v.pub_date
);

INSERT INTO public.editorial_topics (
  domain, domain_en, title, title_en, summary, summary_en, full_text, full_text_en, read_time_minutes, status, published_at
)
SELECT
  'Gouvernance Technique', 'Technical Governance',
  'L''audit silencieux : évaluer une compétence sans exposer de CV',
  'Silent Audits: Verifying Skill Without Exposing a Resume',
  'Comment des pairs vérifient la maîtrise réelle à partir de cas anonymisés et de justificatifs confidentiels.',
  'How peers verify real mastery from anonymized case studies and confidential proofs.',
  'Sur les réseaux classiques, le prestige du titre masque souvent la réalité du savoir-faire. Sur Fluckero, les documents transmis restent privés et seuls les niveaux validés (Déclarée, Justifiée, Évaluée) apparaissent sur votre profil anonyme.',
  'On traditional networks, title prestige often masks real know-how. On Fluckero, submitted documents remain private and only verified levels appear on your anonymous profile.',
  4, 'published', NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM public.editorial_topics WHERE title = 'L''audit silencieux : évaluer une compétence sans exposer de CV'
);

INSERT INTO public.editorial_topics (
  domain, domain_en, title, title_en, summary, summary_en, full_text, full_text_en, read_time_minutes, status, published_at
)
SELECT
  'Éthique & Design', 'Ethics & Design',
  'Concevoir sans fil infini : pourquoi une question par jour suffit',
  'Designing Without Infinite Feeds: Why One Question a Day Works',
  'Remplacer la course à la visibilité par un rendez-vous quotidien calme et structuré.',
  'Replacing visibility chasing with a calm, structured daily prompt.',
  'L''absence de défilement infini oblige à choisir l''essentiel : une question éditoriale soignée par jour, des réponses réfléchies et des échanges privés choisis librement.',
  'Removing the infinite feed focuses attention on what matters: one thoughtful daily prompt, deeper replies, and intentional private exchanges.',
  3, 'published', NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM public.editorial_topics WHERE title = 'Concevoir sans fil infini : pourquoi une question par jour suffit'
);

-- ============================================================
-- 3. RLS STRICT SUR private_profiles, reveal_requests, reveal_consents
-- ============================================================

ALTER TABLE public.private_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reveal_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reveal_consents ENABLE ROW LEVEL SECURITY;

-- Un membre ne peut consulter/modifier que SON propre profil privé
DROP POLICY IF EXISTS "private_profiles_select_own" ON public.private_profiles;
CREATE POLICY "private_profiles_select_own"
  ON public.private_profiles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "private_profiles_insert_own" ON public.private_profiles;
CREATE POLICY "private_profiles_insert_own"
  ON public.private_profiles FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "private_profiles_update_own" ON public.private_profiles;
CREATE POLICY "private_profiles_update_own"
  ON public.private_profiles FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- reveal_requests : visible et modifiable uniquement par les deux participants
DROP POLICY IF EXISTS "reveal_requests_select_participant" ON public.reveal_requests;
CREATE POLICY "reveal_requests_select_participant"
  ON public.reveal_requests FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.anonymous_profiles ap
      WHERE ap.user_id = auth.uid()
        AND (ap.id = reveal_requests.requester_profile_id OR ap.id = reveal_requests.recipient_profile_id)
    )
  );

DROP POLICY IF EXISTS "reveal_requests_insert_requester" ON public.reveal_requests;
CREATE POLICY "reveal_requests_insert_requester"
  ON public.reveal_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.anonymous_profiles ap
      WHERE ap.user_id = auth.uid()
        AND ap.id = reveal_requests.requester_profile_id
    )
  );

DROP POLICY IF EXISTS "reveal_requests_update_participant" ON public.reveal_requests;
CREATE POLICY "reveal_requests_update_participant"
  ON public.reveal_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.anonymous_profiles ap
      WHERE ap.user_id = auth.uid()
        AND (ap.id = reveal_requests.requester_profile_id OR ap.id = reveal_requests.recipient_profile_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.anonymous_profiles ap
      WHERE ap.user_id = auth.uid()
        AND (ap.id = reveal_requests.requester_profile_id OR ap.id = reveal_requests.recipient_profile_id)
    )
  );

-- reveal_consents : lecture aux participants, écriture uniquement pour son propre profile_id
DROP POLICY IF EXISTS "reveal_consents_select_participant" ON public.reveal_consents;
CREATE POLICY "reveal_consents_select_participant"
  ON public.reveal_consents FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.reveal_requests rr
      JOIN public.anonymous_profiles ap ON ap.user_id = auth.uid()
      WHERE rr.id = reveal_consents.reveal_request_id
        AND (ap.id = rr.requester_profile_id OR ap.id = rr.recipient_profile_id)
    )
  );

DROP POLICY IF EXISTS "reveal_consents_insert_own" ON public.reveal_consents;
CREATE POLICY "reveal_consents_insert_own"
  ON public.reveal_consents FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.reveal_requests rr
      JOIN public.anonymous_profiles ap ON ap.user_id = auth.uid()
      WHERE rr.id = reveal_consents.reveal_request_id
        AND ap.id = reveal_consents.profile_id
        AND (ap.id = rr.requester_profile_id OR ap.id = rr.recipient_profile_id)
    )
  );

DROP POLICY IF EXISTS "reveal_consents_update_own" ON public.reveal_consents;
CREATE POLICY "reveal_consents_update_own"
  ON public.reveal_consents FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.anonymous_profiles ap
      WHERE ap.user_id = auth.uid() AND ap.id = reveal_consents.profile_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.anonymous_profiles ap
      WHERE ap.user_id = auth.uid() AND ap.id = reveal_consents.profile_id
    )
  );

-- ============================================================
-- 4. FONCTION RPC SECURISEE : get_revealed_profile(target_user_id UUID)
-- ============================================================

CREATE OR REPLACE FUNCTION public.get_revealed_profile(target_user_id UUID)
RETURNS TABLE (
  user_id UUID,
  reveal_request_id UUID,
  full_name TEXT,
  professional_role TEXT,
  organization TEXT,
  contact_email TEXT,
  city TEXT,
  country TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_user_id UUID := auth.uid();
  v_caller_profile_id UUID;
  v_target_profile_id UUID;
  v_reveal_request RECORD;
  v_caller_consent RECORD;
  v_target_consent RECORD;
  v_fields JSONB;
BEGIN
  -- 1. Authentification obligatoire et cible distincte
  IF v_caller_user_id IS NULL OR target_user_id IS NULL OR target_user_id = v_caller_user_id THEN
    RETURN;
  END IF;

  -- 2. Résolution des profils anonymes des deux participants
  SELECT id INTO v_caller_profile_id
  FROM public.anonymous_profiles
  WHERE public.anonymous_profiles.user_id = v_caller_user_id
  LIMIT 1;

  SELECT id INTO v_target_profile_id
  FROM public.anonymous_profiles
  WHERE public.anonymous_profiles.user_id = target_user_id
  LIMIT 1;

  IF v_caller_profile_id IS NULL OR v_target_profile_id IS NULL THEN
    RETURN;
  END IF;

  -- 3. Vérifier un reveal_requests accepté et valide entre ces deux participants
  SELECT * INTO v_reveal_request
  FROM public.reveal_requests rr
  WHERE rr.status = 'accepted'
    AND (
      (rr.requester_profile_id = v_caller_profile_id AND rr.recipient_profile_id = v_target_profile_id)
      OR
      (rr.requester_profile_id = v_target_profile_id AND rr.recipient_profile_id = v_caller_profile_id)
    )
  ORDER BY COALESCE(rr.responded_at, rr.created_at) DESC
  LIMIT 1;

  IF v_reveal_request.id IS NULL THEN
    RETURN;
  END IF;

  -- 4. Vérifier que LES DEUX participants ont un consentement actif non révoqué
  SELECT * INTO v_caller_consent
  FROM public.reveal_consents rc
  WHERE rc.reveal_request_id = v_reveal_request.id
    AND rc.profile_id = v_caller_profile_id
    AND rc.revoked_at IS NULL
  LIMIT 1;

  SELECT * INTO v_target_consent
  FROM public.reveal_consents rc
  WHERE rc.reveal_request_id = v_reveal_request.id
    AND rc.profile_id = v_target_profile_id
    AND rc.revoked_at IS NULL
  LIMIT 1;

  IF v_caller_consent.id IS NULL OR v_target_consent.id IS NULL THEN
    RETURN;
  END IF;

  -- 5. Retourner uniquement les champs explicitement autorisés par la cible
  v_fields := COALESCE(v_target_consent.shared_fields, '{}'::jsonb);

  RETURN QUERY
  SELECT
    pp.user_id,
    v_reveal_request.id AS reveal_request_id,
    CASE
      WHEN COALESCE((v_fields->>'fullName')::boolean, (v_fields->>'full_name')::boolean, false)
      THEN pp.full_name ELSE NULL
    END AS full_name,
    CASE
      WHEN COALESCE((v_fields->>'role')::boolean, (v_fields->>'professional_role')::boolean, false)
      THEN pp.professional_role ELSE NULL
    END AS professional_role,
    CASE
      WHEN COALESCE((v_fields->>'organization')::boolean, false)
      THEN pp.organization ELSE NULL
    END AS organization,
    CASE
      WHEN COALESCE((v_fields->>'email')::boolean, (v_fields->>'contact_email')::boolean, false)
      THEN pp.contact_email ELSE NULL
    END AS contact_email,
    CASE
      WHEN COALESCE((v_fields->>'city')::boolean, false)
      THEN pp.city ELSE NULL
    END AS city,
    CASE
      WHEN COALESCE((v_fields->>'country')::boolean, false)
      THEN pp.country ELSE NULL
    END AS country
  FROM public.private_profiles pp
  WHERE pp.user_id = target_user_id;
END;
$$;

REVOKE ALL ON FUNCTION public.get_revealed_profile(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_revealed_profile(UUID) TO authenticated;

-- ============================================================
-- 5. RLS COMPLEMENTAIRES (Catalogues, Profils anonymes, Messagerie, Notifications)
-- ============================================================

-- Catalogues lisibles publiquement
ALTER TABLE public.professional_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.intentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.editorial_topics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "catalog_read_domains" ON public.professional_domains;
CREATE POLICY "catalog_read_domains" ON public.professional_domains FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "catalog_read_sectors" ON public.sectors;
CREATE POLICY "catalog_read_sectors" ON public.sectors FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "catalog_read_skill_categories" ON public.skill_categories;
CREATE POLICY "catalog_read_skill_categories" ON public.skill_categories FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "catalog_read_skills" ON public.skills;
CREATE POLICY "catalog_read_skills" ON public.skills FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "catalog_read_intentions" ON public.intentions;
CREATE POLICY "catalog_read_intentions" ON public.intentions FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "catalog_read_roles" ON public.roles;
CREATE POLICY "catalog_read_roles" ON public.roles FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "daily_questions_read_public" ON public.daily_questions;
CREATE POLICY "daily_questions_read_public"
  ON public.daily_questions FOR SELECT TO anon, authenticated
  USING (status IN ('published', 'archived'));

DROP POLICY IF EXISTS "editorial_topics_read_public" ON public.editorial_topics;
CREATE POLICY "editorial_topics_read_public"
  ON public.editorial_topics FOR SELECT TO anon, authenticated
  USING (status = 'published');

-- Droits SQL explicites (indispensables si les tables ont été créées manuellement sans GRANT par défaut)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

GRANT SELECT ON
  public.professional_domains,
  public.sectors,
  public.skill_categories,
  public.skills,
  public.intentions,
  public.interests,
  public.daily_questions,
  public.editorial_topics,
  public.anonymous_profiles,
  public.profile_skills,
  public.anonymous_experiences,
  public.contributions,
  public.contribution_comments,
  public.contribution_reactions
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

-- Backfill idempotent des comptes existants + filet de sécurité trigger
INSERT INTO public.user_accounts (id, account_status)
SELECT id, 'active'
FROM auth.users
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.fluckero_ensure_user_account()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_accounts (id, account_status)
  VALUES (NEW.id, 'active')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fluckero_ensure_user_account_trigger ON auth.users;
CREATE TRIGGER fluckero_ensure_user_account_trigger
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.fluckero_ensure_user_account();

-- Profils anonymes & paramètres compte
ALTER TABLE public.user_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anonymous_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_privacy_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_accounts_own" ON public.user_accounts;
DROP POLICY IF EXISTS "user_accounts_select_own" ON public.user_accounts;
DROP POLICY IF EXISTS "user_accounts_insert_own" ON public.user_accounts;
DROP POLICY IF EXISTS "user_accounts_update_own" ON public.user_accounts;
CREATE POLICY "user_accounts_select_own" ON public.user_accounts
  FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "user_accounts_insert_own" ON public.user_accounts
  FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "user_accounts_update_own" ON public.user_accounts
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "anonymous_profiles_read" ON public.anonymous_profiles;
CREATE POLICY "anonymous_profiles_read" ON public.anonymous_profiles
  FOR SELECT TO anon, authenticated
  USING (visibility = 'public' OR user_id = auth.uid());

DROP POLICY IF EXISTS "anonymous_profiles_write_own" ON public.anonymous_profiles;
DROP POLICY IF EXISTS "anonymous_profiles_insert_own" ON public.anonymous_profiles;
DROP POLICY IF EXISTS "anonymous_profiles_update_own" ON public.anonymous_profiles;
DROP POLICY IF EXISTS "anonymous_profiles_delete_own" ON public.anonymous_profiles;
CREATE POLICY "anonymous_profiles_insert_own" ON public.anonymous_profiles
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "anonymous_profiles_update_own" ON public.anonymous_profiles
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "anonymous_profiles_delete_own" ON public.anonymous_profiles
  FOR DELETE TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "privacy_settings_own" ON public.profile_privacy_settings;
CREATE POLICY "privacy_settings_own" ON public.profile_privacy_settings
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_id AND ap.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_id AND ap.user_id = auth.uid()));

DROP POLICY IF EXISTS "notif_prefs_own" ON public.notification_preferences;
CREATE POLICY "notif_prefs_own" ON public.notification_preferences
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "notifications_own" ON public.notifications;
CREATE POLICY "notifications_own" ON public.notifications
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- Tables de liaison profil (domaines, secteurs, intentions, centres d'intérêt)
ALTER TABLE public.profile_domains ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_intentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profile_interests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.interests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "interests_read" ON public.interests;
CREATE POLICY "interests_read" ON public.interests
  FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "interests_insert_auth" ON public.interests;
CREATE POLICY "interests_insert_auth" ON public.interests
  FOR INSERT TO authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "interests_update_auth" ON public.interests;

DROP POLICY IF EXISTS "profile_domains_read" ON public.profile_domains;
CREATE POLICY "profile_domains_read" ON public.profile_domains
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_domains.profile_id AND (ap.visibility = 'public' OR ap.user_id = auth.uid())));
DROP POLICY IF EXISTS "profile_domains_write_own" ON public.profile_domains;
CREATE POLICY "profile_domains_write_own" ON public.profile_domains
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_domains.profile_id AND ap.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_domains.profile_id AND ap.user_id = auth.uid()));

DROP POLICY IF EXISTS "profile_sectors_read" ON public.profile_sectors;
CREATE POLICY "profile_sectors_read" ON public.profile_sectors
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_sectors.profile_id AND (ap.visibility = 'public' OR ap.user_id = auth.uid())));
DROP POLICY IF EXISTS "profile_sectors_write_own" ON public.profile_sectors;
CREATE POLICY "profile_sectors_write_own" ON public.profile_sectors
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_sectors.profile_id AND ap.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_sectors.profile_id AND ap.user_id = auth.uid()));

DROP POLICY IF EXISTS "profile_intentions_read" ON public.profile_intentions;
CREATE POLICY "profile_intentions_read" ON public.profile_intentions
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_intentions.profile_id AND (ap.visibility = 'public' OR ap.user_id = auth.uid())));
DROP POLICY IF EXISTS "profile_intentions_write_own" ON public.profile_intentions;
CREATE POLICY "profile_intentions_write_own" ON public.profile_intentions
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_intentions.profile_id AND ap.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_intentions.profile_id AND ap.user_id = auth.uid()));

DROP POLICY IF EXISTS "profile_interests_read" ON public.profile_interests;
CREATE POLICY "profile_interests_read" ON public.profile_interests
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_interests.profile_id AND (ap.visibility = 'public' OR ap.user_id = auth.uid())));
DROP POLICY IF EXISTS "profile_interests_write_own" ON public.profile_interests;
CREATE POLICY "profile_interests_write_own" ON public.profile_interests
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_interests.profile_id AND ap.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_interests.profile_id AND ap.user_id = auth.uid()));

-- Helpers SECURITY DEFINER pour éviter les boucles RLS
CREATE OR REPLACE FUNCTION public.is_moderator_or_admin(uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = uid
      AND r.name IN ('admin', 'moderator')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_conversation_participant(conv_id UUID, uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversation_participants cp
    JOIN public.anonymous_profiles ap ON ap.id = cp.profile_id
    WHERE cp.conversation_id = conv_id
      AND ap.user_id = uid
  );
$$;

-- Rôles utilisateurs (lecture de ses propres rôles uniquement)
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "user_roles_select_own" ON public.user_roles;
CREATE POLICY "user_roles_select_own" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_moderator_or_admin(auth.uid()));

-- Compétences, justificatifs & expériences anonymisées
ALTER TABLE public.profile_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_evidences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anonymous_experiences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profile_skills_read" ON public.profile_skills;
CREATE POLICY "profile_skills_read" ON public.profile_skills
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.anonymous_profiles ap
      WHERE ap.id = profile_skills.profile_id
        AND (ap.visibility = 'public' OR ap.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "profile_skills_write_own" ON public.profile_skills;
CREATE POLICY "profile_skills_write_own" ON public.profile_skills
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_skills.profile_id AND ap.user_id = auth.uid())
    OR public.is_moderator_or_admin(auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = profile_skills.profile_id AND ap.user_id = auth.uid())
    OR public.is_moderator_or_admin(auth.uid())
  );

DROP POLICY IF EXISTS "skill_evidences_select_own_or_mod" ON public.skill_evidences;
CREATE POLICY "skill_evidences_select_own_or_mod" ON public.skill_evidences
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.profile_skills ps
      JOIN public.anonymous_profiles ap ON ap.id = ps.profile_id
      WHERE ps.id = skill_evidences.profile_skill_id
        AND ap.user_id = auth.uid()
    )
    OR public.is_moderator_or_admin(auth.uid())
  );

DROP POLICY IF EXISTS "skill_evidences_insert_own" ON public.skill_evidences;
CREATE POLICY "skill_evidences_insert_own" ON public.skill_evidences
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.profile_skills ps
      JOIN public.anonymous_profiles ap ON ap.id = ps.profile_id
      WHERE ps.id = skill_evidences.profile_skill_id
        AND ap.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "skill_evidences_update_mod" ON public.skill_evidences;
CREATE POLICY "skill_evidences_update_mod" ON public.skill_evidences
  FOR UPDATE TO authenticated
  USING (public.is_moderator_or_admin(auth.uid()))
  WITH CHECK (public.is_moderator_or_admin(auth.uid()));

DROP POLICY IF EXISTS "anonymous_experiences_read" ON public.anonymous_experiences;
CREATE POLICY "anonymous_experiences_read" ON public.anonymous_experiences
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.anonymous_profiles ap
      WHERE ap.id = anonymous_experiences.profile_id
        AND (ap.visibility = 'public' OR ap.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "anonymous_experiences_write_own" ON public.anonymous_experiences;
CREATE POLICY "anonymous_experiences_write_own" ON public.anonymous_experiences
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = anonymous_experiences.profile_id AND ap.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = anonymous_experiences.profile_id AND ap.user_id = auth.uid()));

-- Contributions, commentaires, réactions, favoris, discussions suivies
ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contribution_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contribution_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.followed_discussions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "contributions_read_visible" ON public.contributions;
CREATE POLICY "contributions_read_visible" ON public.contributions
  FOR SELECT TO anon, authenticated
  USING (
    moderation_status = 'visible'
    OR EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = contributions.profile_id AND ap.user_id = auth.uid())
    OR public.is_moderator_or_admin(auth.uid())
  );

DROP POLICY IF EXISTS "contributions_insert_own" ON public.contributions;
CREATE POLICY "contributions_insert_own" ON public.contributions
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = contributions.profile_id AND ap.user_id = auth.uid()));

DROP POLICY IF EXISTS "contributions_update_own_or_mod" ON public.contributions;
CREATE POLICY "contributions_update_own_or_mod" ON public.contributions
  FOR UPDATE TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = contributions.profile_id AND ap.user_id = auth.uid())
    OR public.is_moderator_or_admin(auth.uid())
  );

DROP POLICY IF EXISTS "contribution_comments_read_visible" ON public.contribution_comments;
CREATE POLICY "contribution_comments_read_visible" ON public.contribution_comments
  FOR SELECT TO anon, authenticated
  USING (
    moderation_status = 'visible'
    OR EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = contribution_comments.profile_id AND ap.user_id = auth.uid())
    OR public.is_moderator_or_admin(auth.uid())
  );

DROP POLICY IF EXISTS "contribution_comments_insert_own" ON public.contribution_comments;
CREATE POLICY "contribution_comments_insert_own" ON public.contribution_comments
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = contribution_comments.profile_id AND ap.user_id = auth.uid()));

DROP POLICY IF EXISTS "contribution_reactions_read" ON public.contribution_reactions;
CREATE POLICY "contribution_reactions_read" ON public.contribution_reactions
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "contribution_reactions_write_own" ON public.contribution_reactions;
CREATE POLICY "contribution_reactions_write_own" ON public.contribution_reactions
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = contribution_reactions.profile_id AND ap.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = contribution_reactions.profile_id AND ap.user_id = auth.uid()));

DROP POLICY IF EXISTS "bookmarks_own" ON public.bookmarks;
CREATE POLICY "bookmarks_own" ON public.bookmarks
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = bookmarks.profile_id AND ap.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = bookmarks.profile_id AND ap.user_id = auth.uid()));

DROP POLICY IF EXISTS "followed_discussions_own" ON public.followed_discussions;
CREATE POLICY "followed_discussions_own" ON public.followed_discussions
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = followed_discussions.profile_id AND ap.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = followed_discussions.profile_id AND ap.user_id = auth.uid()));

-- Demandes de discussion, conversations et messagerie privée
ALTER TABLE public.discussion_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "discussion_requests_participant" ON public.discussion_requests;
CREATE POLICY "discussion_requests_participant" ON public.discussion_requests
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.anonymous_profiles ap
      WHERE ap.user_id = auth.uid()
        AND (ap.id = discussion_requests.sender_profile_id OR ap.id = discussion_requests.receiver_profile_id)
    )
  );

DROP POLICY IF EXISTS "discussion_requests_insert_sender" ON public.discussion_requests;
CREATE POLICY "discussion_requests_insert_sender" ON public.discussion_requests
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.user_id = auth.uid() AND ap.id = discussion_requests.sender_profile_id)
  );

DROP POLICY IF EXISTS "discussion_requests_update_participant" ON public.discussion_requests;
CREATE POLICY "discussion_requests_update_participant" ON public.discussion_requests
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.anonymous_profiles ap
      WHERE ap.user_id = auth.uid()
        AND (ap.id = discussion_requests.sender_profile_id OR ap.id = discussion_requests.receiver_profile_id)
    )
  );

DROP POLICY IF EXISTS "conversations_select_participant" ON public.conversations;
CREATE POLICY "conversations_select_participant" ON public.conversations
  FOR SELECT TO authenticated
  USING (public.is_conversation_participant(id, auth.uid()));

DROP POLICY IF EXISTS "conversation_participants_select_participant" ON public.conversation_participants;
CREATE POLICY "conversation_participants_select_participant" ON public.conversation_participants
  FOR SELECT TO authenticated
  USING (public.is_conversation_participant(conversation_id, auth.uid()));

DROP POLICY IF EXISTS "conversation_participants_update_own" ON public.conversation_participants;
CREATE POLICY "conversation_participants_update_own" ON public.conversation_participants
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = conversation_participants.profile_id AND ap.user_id = auth.uid()));

DROP POLICY IF EXISTS "messages_select_participant" ON public.messages;
CREATE POLICY "messages_select_participant" ON public.messages
  FOR SELECT TO authenticated
  USING (public.is_conversation_participant(conversation_id, auth.uid()));

DROP POLICY IF EXISTS "messages_insert_participant_own" ON public.messages;
CREATE POLICY "messages_insert_participant_own" ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_conversation_participant(conversation_id, auth.uid())
    AND EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = messages.sender_profile_id AND ap.user_id = auth.uid())
  );

-- RPC atomique pour accepter une demande de discussion et ouvrir la conversation privée
CREATE OR REPLACE FUNCTION public.accept_discussion_request(p_request_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_req RECORD;
  v_receiver_uid UUID;
  v_conv_id UUID;
BEGIN
  IF v_uid IS NULL OR p_request_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;

  SELECT * INTO v_req FROM public.discussion_requests WHERE id = p_request_id LIMIT 1;
  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'Request not found';
  END IF;

  SELECT user_id INTO v_receiver_uid FROM public.anonymous_profiles WHERE id = v_req.receiver_profile_id;
  IF v_receiver_uid IS DISTINCT FROM v_uid THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  UPDATE public.discussion_requests
  SET status = 'accepted', responded_at = NOW()
  WHERE id = p_request_id;

  SELECT cp1.conversation_id INTO v_conv_id
  FROM public.conversation_participants cp1
  JOIN public.conversation_participants cp2 ON cp2.conversation_id = cp1.conversation_id
  JOIN public.conversations c ON c.id = cp1.conversation_id
  WHERE c.conversation_type = 'direct'
    AND cp1.profile_id = v_req.sender_profile_id
    AND cp2.profile_id = v_req.receiver_profile_id
  LIMIT 1;

  IF v_conv_id IS NULL THEN
    INSERT INTO public.conversations (conversation_type) VALUES ('direct') RETURNING id INTO v_conv_id;
    INSERT INTO public.conversation_participants (conversation_id, profile_id, participant_role)
    VALUES
      (v_conv_id, v_req.sender_profile_id, 'member'),
      (v_conv_id, v_req.receiver_profile_id, 'member');

    IF COALESCE(trim(v_req.intro_message), '') <> '' THEN
      INSERT INTO public.messages (conversation_id, sender_profile_id, content)
      VALUES (v_conv_id, v_req.sender_profile_id, v_req.intro_message);
    END IF;
  END IF;

  RETURN v_conv_id;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_discussion_request(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_discussion_request(UUID) TO authenticated;

-- Blocages, signalements & actions de modération
ALTER TABLE public.blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_actions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "blocks_own" ON public.blocks;
CREATE POLICY "blocks_own" ON public.blocks
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = blocks.blocker_profile_id AND ap.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = blocks.blocker_profile_id AND ap.user_id = auth.uid()));

DROP POLICY IF EXISTS "reports_insert_own" ON public.reports;
CREATE POLICY "reports_insert_own" ON public.reports
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = reports.reporter_profile_id AND ap.user_id = auth.uid()));

DROP POLICY IF EXISTS "reports_select_own_or_mod" ON public.reports;
CREATE POLICY "reports_select_own_or_mod" ON public.reports
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.anonymous_profiles ap WHERE ap.id = reports.reporter_profile_id AND ap.user_id = auth.uid())
    OR public.is_moderator_or_admin(auth.uid())
  );

DROP POLICY IF EXISTS "reports_update_mod" ON public.reports;
CREATE POLICY "reports_update_mod" ON public.reports
  FOR UPDATE TO authenticated
  USING (public.is_moderator_or_admin(auth.uid()));

DROP POLICY IF EXISTS "moderation_actions_mod_only" ON public.moderation_actions;
CREATE POLICY "moderation_actions_mod_only" ON public.moderation_actions
  FOR ALL TO authenticated
  USING (public.is_moderator_or_admin(auth.uid()))
  WITH CHECK (public.is_moderator_or_admin(auth.uid()));

-- Bucket privé pour les justificatifs de compétences (jamais publics)
INSERT INTO storage.buckets (id, name, public)
VALUES ('skill-evidences', 'skill-evidences', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "skill_evidences_bucket_own_insert" ON storage.objects;
CREATE POLICY "skill_evidences_bucket_own_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'skill-evidences'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "skill_evidences_bucket_own_or_mod_select" ON storage.objects;
CREATE POLICY "skill_evidences_bucket_own_or_mod_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'skill-evidences'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_moderator_or_admin(auth.uid())
    )
  );

