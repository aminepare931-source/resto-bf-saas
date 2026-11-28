-- Répartition des fonctionnalités par forfait (validée dans repartition-forfaits-restobf.xlsx).
-- Idempotent : peut être relancé sans effet de bord.

-- 1. Renommer les slugs de limite de plats (10 -> 15, 30 -> 50).
UPDATE public.plan_features SET slug = 'menu-15-plats', updated_at = now()
 WHERE slug = 'menu-10-plats' AND NOT EXISTS (SELECT 1 FROM public.plan_features WHERE slug = 'menu-15-plats');
UPDATE public.plan_features SET slug = 'menu-50-plats', updated_at = now()
 WHERE slug = 'menu-30-plats' AND NOT EXISTS (SELECT 1 FROM public.plan_features WHERE slug = 'menu-50-plats');

-- 2. Écrire les forfaits voulus (insert si la ligne n'existe pas, sinon mise à jour).
INSERT INTO public.plan_features (slug, plans, updated_at) VALUES
  ('menu-15-plats',            ARRAY['basique'],                       now()),
  ('menu-50-plats',            ARRAY['standard','premium'],            now()),
  ('categories-plats',         ARRAY['basique','standard','premium'],  now()),
  ('notifications-commandes',  ARRAY['standard','premium'],            now()),
  ('espace-cuisine',           ARRAY['standard','premium'],            now())
ON CONFLICT (slug) DO UPDATE
  SET plans = EXCLUDED.plans, updated_at = now();

-- 3. Contrôle : doit renvoyer 5 lignes.
SELECT slug, plans FROM public.plan_features
 WHERE slug IN ('menu-15-plats','menu-50-plats','categories-plats','notifications-commandes','espace-cuisine')
 ORDER BY slug;
