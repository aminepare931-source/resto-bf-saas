-- Paiement en ligne GeniusPay : commandes (clés de chaque restaurant) et abonnements RestoBF (clés de la plateforme).

-- 1) Clés GeniusPay de chaque restaurant. Jamais lisibles depuis le navigateur :
--    RLS activée sans aucune politique, seul le serveur (service role) y accède.
CREATE TABLE IF NOT EXISTS public.restaurant_payment_settings (
  restaurant_id uuid PRIMARY KEY REFERENCES public.restaurants(id) ON DELETE CASCADE,
  api_key text NOT NULL,
  api_secret text NOT NULL,
  webhook_secret text NOT NULL,
  sandbox boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.restaurant_payment_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.restaurant_payment_settings FROM anon, authenticated;

-- 2) Drapeau public : le bouton "Payer en ligne" s'affiche seulement si activé (posé par le serveur).
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS online_payments_enabled boolean NOT NULL DEFAULT false;

-- Le propriétaire ne peut pas activer le drapeau lui-même (seul le serveur le fait à l'enregistrement des clés).
CREATE OR REPLACE FUNCTION public.protect_online_payments_flag()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.has_role(auth.uid(), 'super_admin') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.online_payments_enabled := false;
    ELSE
      NEW.online_payments_enabled := OLD.online_payments_enabled;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_protect_online_payments_flag ON public.restaurants;
CREATE TRIGGER trg_protect_online_payments_flag
  BEFORE INSERT OR UPDATE ON public.restaurants
  FOR EACH ROW EXECUTE FUNCTION public.protect_online_payments_flag();

-- 3) Journal des paiements en ligne (commandes et abonnements)
CREATE TABLE IF NOT EXISTS public.online_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('order', 'subscription')),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  plan text,
  months int,
  amount numeric NOT NULL CHECK (amount > 0),
  reference text UNIQUE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'cancelled', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz
);
CREATE INDEX IF NOT EXISTS online_payments_restaurant_idx ON public.online_payments (restaurant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS online_payments_order_idx ON public.online_payments (order_id);
ALTER TABLE public.online_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owner reads own online payments" ON public.online_payments;
CREATE POLICY "Owner reads own online payments" ON public.online_payments
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.user_id = auth.uid())
    OR public.has_role(auth.uid(), 'super_admin')
  );
REVOKE INSERT, UPDATE, DELETE ON public.online_payments FROM anon, authenticated;

-- 4) Le client suit son paiement (statut de la commande) sans accès à la table
CREATE OR REPLACE FUNCTION public.get_order_paid(p_order_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT payment_status = 'paid' FROM public.orders WHERE id = p_order_id), false);
$$;
GRANT EXECUTE ON FUNCTION public.get_order_paid(uuid) TO anon, authenticated;
