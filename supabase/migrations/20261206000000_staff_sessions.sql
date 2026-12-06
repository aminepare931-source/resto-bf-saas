-- Sessions employé (nom + PIN).
-- Avant : l'employé n'avait aucune session côté base, donc les règles RLS (réservées au
-- propriétaire connecté) lui cachaient les commandes et le stock : cuisine et commandes
-- s'affichaient vides et aucun statut ne pouvait être modifié.
-- Maintenant : staff_login renvoie un jeton aléatoire (stocké haché, valable 14 h) et des
-- fonctions sécurisées font le travail, limitées à SON restaurant et à SON rôle.

CREATE TABLE IF NOT EXISTS public.staff_sessions (
  token_hash bytea PRIMARY KEY,
  staff_id uuid NOT NULL REFERENCES public.staff_members(id) ON DELETE CASCADE,
  restaurant_id uuid NOT NULL,
  role text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS staff_sessions_exp_idx ON public.staff_sessions (expires_at);
ALTER TABLE public.staff_sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.staff_sessions FROM anon, authenticated;

-- Connexion : vérifie le PIN (avec le verrouillage existant) puis ouvre une session.
CREATE OR REPLACE FUNCTION public.staff_login(p_staff_id uuid, p_pin text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  s record;
  t text;
BEGIN
  SELECT * INTO s FROM public.staff_verify_pin(p_staff_id, p_pin) LIMIT 1;
  IF s.id IS NULL THEN RETURN NULL; END IF;
  t := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  DELETE FROM public.staff_sessions WHERE expires_at < now();
  INSERT INTO public.staff_sessions (token_hash, staff_id, restaurant_id, role, expires_at)
  VALUES (sha256(convert_to(t, 'utf8')), s.id, s.restaurant_id, s.role, now() + interval '14 hours');
  RETURN jsonb_build_object('id', s.id, 'name', s.name, 'role', s.role,
                            'restaurant_id', s.restaurant_id, 'token', t);
END $$;
GRANT EXECUTE ON FUNCTION public.staff_login(uuid, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.staff_logout(p_token text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  DELETE FROM public.staff_sessions WHERE token_hash = sha256(convert_to(p_token, 'utf8'));
$$;
GRANT EXECUTE ON FUNCTION public.staff_logout(text) TO anon, authenticated;

-- Contexte d'une session valide (employé actif, rôle autorisé). Usage interne uniquement.
CREATE OR REPLACE FUNCTION public._staff_ctx(p_token text, p_roles text[])
RETURNS TABLE (c_staff uuid, c_resto uuid, c_role text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.staff_id, s.restaurant_id, s.role
    FROM public.staff_sessions s
    JOIN public.staff_members m ON m.id = s.staff_id AND m.is_active = true
   WHERE s.token_hash = sha256(convert_to(COALESCE(p_token, ''), 'utf8'))
     AND s.expires_at > now()
     AND s.role = ANY (p_roles)
$$;
REVOKE ALL ON FUNCTION public._staff_ctx(text, text[]) FROM PUBLIC, anon, authenticated;

-- Commandes du restaurant (le cuisinier ne voit que celles à préparer).
CREATE OR REPLACE FUNCTION public.staff_orders(
  p_token text, p_statuses text[] DEFAULT NULL, p_since timestamptz DEFAULT NULL, p_limit int DEFAULT 200)
RETURNS SETOF public.orders LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE c record;
BEGIN
  SELECT * INTO c FROM public._staff_ctx(p_token, ARRAY['cuisinier','serveur','manager']) LIMIT 1;
  IF c.c_resto IS NULL THEN RAISE EXCEPTION 'session_invalide'; END IF;
  RETURN QUERY
    SELECT o.* FROM public.orders o
     WHERE o.restaurant_id = c.c_resto
       AND (p_statuses IS NULL OR o.status = ANY (p_statuses))
       AND (p_since IS NULL OR o.created_at >= p_since)
       AND (c.c_role <> 'cuisinier' OR o.status IN ('new', 'in_kitchen', 'ready'))
       AND (c.c_role = 'manager' OR o.created_at >= now() - interval '3 days')
     ORDER BY o.created_at DESC
     LIMIT LEAST(GREATEST(p_limit, 1), 2000);
END $$;
GRANT EXECUTE ON FUNCTION public.staff_orders(text, text[], timestamptz, int) TO anon, authenticated;

-- Changement de statut, limité par rôle.
CREATE OR REPLACE FUNCTION public.staff_set_order_status(p_token text, p_order uuid, p_status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record; ok boolean;
BEGIN
  SELECT * INTO c FROM public._staff_ctx(p_token, ARRAY['cuisinier','serveur','manager']) LIMIT 1;
  IF c.c_resto IS NULL THEN RAISE EXCEPTION 'session_invalide'; END IF;
  ok := CASE c.c_role
    WHEN 'cuisinier' THEN p_status IN ('in_kitchen', 'ready', 'served', 'cancelled')
    WHEN 'serveur'   THEN p_status IN ('in_kitchen', 'served', 'cancelled')
    ELSE p_status IN ('in_kitchen', 'ready', 'served', 'cancelled')
  END;
  IF NOT ok THEN RAISE EXCEPTION 'action_interdite'; END IF;
  UPDATE public.orders SET status = p_status
   WHERE id = p_order AND restaurant_id = c.c_resto;
  IF NOT FOUND THEN RAISE EXCEPTION 'commande_introuvable'; END IF;
END $$;
GRANT EXECUTE ON FUNCTION public.staff_set_order_status(text, uuid, text) TO anon, authenticated;

-- Paiements en attente (codes mobile money) et validation, pour serveur et manager.
CREATE OR REPLACE FUNCTION public.staff_pending_payments(p_token text)
RETURNS TABLE (order_id uuid, code text, method text, amount numeric, status text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE c record;
BEGIN
  SELECT * INTO c FROM public._staff_ctx(p_token, ARRAY['serveur','manager']) LIMIT 1;
  IF c.c_resto IS NULL THEN RAISE EXCEPTION 'session_invalide'; END IF;
  RETURN QUERY
    SELECT p.order_id, p.code, p.method, p.amount, p.status
      FROM public.payment_codes p
     WHERE p.restaurant_id = c.c_resto AND p.status IN ('pending', 'claimed');
END $$;
GRANT EXECUTE ON FUNCTION public.staff_pending_payments(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.staff_confirm_payment(p_token text, p_order uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record;
BEGIN
  SELECT * INTO c FROM public._staff_ctx(p_token, ARRAY['serveur','manager']) LIMIT 1;
  IF c.c_resto IS NULL THEN RAISE EXCEPTION 'session_invalide'; END IF;
  PERFORM 1 FROM public.orders WHERE id = p_order AND restaurant_id = c.c_resto;
  IF NOT FOUND THEN RAISE EXCEPTION 'commande_introuvable'; END IF;
  UPDATE public.payment_codes SET status = 'confirmed' WHERE order_id = p_order AND restaurant_id = c.c_resto;
  UPDATE public.orders SET payment_status = 'paid' WHERE id = p_order AND restaurant_id = c.c_resto;
END $$;
GRANT EXECUTE ON FUNCTION public.staff_confirm_payment(text, uuid) TO anon, authenticated;

-- Tables : statut modifiable par serveur et manager.
CREATE OR REPLACE FUNCTION public.staff_set_table_status(p_token text, p_table uuid, p_status text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record;
BEGIN
  SELECT * INTO c FROM public._staff_ctx(p_token, ARRAY['serveur','manager']) LIMIT 1;
  IF c.c_resto IS NULL THEN RAISE EXCEPTION 'session_invalide'; END IF;
  UPDATE public.restaurant_tables SET status = p_status
   WHERE id = p_table AND restaurant_id = c.c_resto;
  IF NOT FOUND THEN RAISE EXCEPTION 'table_introuvable'; END IF;
END $$;
GRANT EXECUTE ON FUNCTION public.staff_set_table_status(text, uuid, text) TO anon, authenticated;

-- Stock : lecture et ajustement de quantité pour cuisinier et manager.
CREATE OR REPLACE FUNCTION public.staff_stock_list(p_token text)
RETURNS SETOF public.stock_items LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE c record;
BEGIN
  SELECT * INTO c FROM public._staff_ctx(p_token, ARRAY['cuisinier','manager']) LIMIT 1;
  IF c.c_resto IS NULL THEN RAISE EXCEPTION 'session_invalide'; END IF;
  RETURN QUERY SELECT s.* FROM public.stock_items s WHERE s.restaurant_id = c.c_resto ORDER BY s.name;
END $$;
GRANT EXECUTE ON FUNCTION public.staff_stock_list(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.staff_stock_set(p_token text, p_item uuid, p_qty numeric)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c record; mn numeric; q numeric;
BEGIN
  SELECT * INTO c FROM public._staff_ctx(p_token, ARRAY['cuisinier','manager']) LIMIT 1;
  IF c.c_resto IS NULL THEN RAISE EXCEPTION 'session_invalide'; END IF;
  q := GREATEST(COALESCE(p_qty, 0), 0);
  SELECT min_quantity INTO mn FROM public.stock_items WHERE id = p_item AND restaurant_id = c.c_resto;
  IF NOT FOUND THEN RAISE EXCEPTION 'article_introuvable'; END IF;
  UPDATE public.stock_items
     SET current_quantity = q,
         status = CASE WHEN q <= mn THEN (CASE WHEN q = 0 THEN 'critical' ELSE 'low' END) ELSE 'ok' END
   WHERE id = p_item AND restaurant_id = c.c_resto;
END $$;
GRANT EXECUTE ON FUNCTION public.staff_stock_set(text, uuid, numeric) TO anon, authenticated;
