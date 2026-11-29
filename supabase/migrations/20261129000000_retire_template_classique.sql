-- Le template « Classique » est retiré. Les restaurants qui l'utilisaient
-- passent sur « Soleil », inclus dans tous les forfaits.
UPDATE public.restaurants
   SET template = 'std-soleil'
 WHERE template IN ('gratuit-classique', 'classique');

-- Contrôle : doit renvoyer 0 ligne.
SELECT id, name, template FROM public.restaurants
 WHERE template IN ('gratuit-classique', 'classique');
