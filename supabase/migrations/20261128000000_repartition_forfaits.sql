-- Répartition des fonctionnalités par forfait (voir repartition-forfaits-restobf.xlsx).
-- Idempotent : peut être relancé sans effet de bord.
-- Les colonnes name et category sont NOT NULL : chaque ligne est donc insérée complète.

-- 1. Renommer les anciennes limites de plats (10 -> 15, 30 -> 50) si elles existent encore.
UPDATE public.plan_features SET slug = 'menu-15-plats'
 WHERE slug = 'menu-10-plats' AND NOT EXISTS (SELECT 1 FROM public.plan_features WHERE slug = 'menu-15-plats');
UPDATE public.plan_features SET slug = 'menu-50-plats'
 WHERE slug = 'menu-30-plats' AND NOT EXISTS (SELECT 1 FROM public.plan_features WHERE slug = 'menu-50-plats');

-- 2. Créer ou mettre à jour les lignes concernées.
INSERT INTO public.plan_features (slug, name, description, category, icon, plans) VALUES
  ('menu-15-plats',           'Jusqu''à 15 plats',          'Limite de 15 plats dans le menu',       'menu',  '📋',   ARRAY['basique']),
  ('menu-50-plats',           'Jusqu''à 50 plats',          'Limite de 50 plats dans le menu',       'menu',  '📋',   ARRAY['standard','premium']),
  ('categories-plats',        'Catégories de plats',        'Organiser les plats par catégories',    'menu',  '📂',   ARRAY['basique','standard','premium']),
  ('notifications-commandes', 'Notifications commandes',    'Notification à chaque commande',        'order', '🔔',   ARRAY['standard','premium']),
  ('espace-cuisine',          'Espace cuisine',             'Interface cuisine avec minuteur',       'staff', '👨‍🍳', ARRAY['standard','premium'])
ON CONFLICT (slug) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      plans = EXCLUDED.plans;

-- 3. Noms des fonctionnalités de templates (cosmétique, affichés dans le super admin).
UPDATE public.plan_features SET name = '4 Templates de base', description = 'Soleil, Savane, Vert, Épuré' WHERE slug = 'template-basique';
UPDATE public.plan_features SET name = '4 Templates Standard', description = 'Palais Royal, Aurum Nuit, Ignis, Luxe Grill' WHERE slug = 'template-standard';
UPDATE public.plan_features SET name = '4 Templates Premium motion', description = 'Aurum, Braise, Néon Lounge, Terroir Solaire' WHERE slug = 'template-premium';

-- 4. Contrôle : doit renvoyer 5 lignes.
SELECT slug, plans FROM public.plan_features
 WHERE slug IN ('menu-15-plats','menu-50-plats','categories-plats','notifications-commandes','espace-cuisine')
 ORDER BY slug;
