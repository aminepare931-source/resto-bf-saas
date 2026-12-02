-- Le Premium ne garde que 4 templates : pm-fastfood, pm-maquis, pm-signature, pm-cafe.
-- Les restaurants qui utilisaient les anciens passent sur « Aurum Signature ».
UPDATE public.restaurants
   SET template = 'pm-signature'
 WHERE template IN ('pm-aurum', 'pm-braise', 'pm-neon', 'pm-terroir');

-- Contrôle : doit renvoyer 0 ligne.
SELECT id, name, template FROM public.restaurants
 WHERE template IN ('pm-aurum', 'pm-braise', 'pm-neon', 'pm-terroir');
