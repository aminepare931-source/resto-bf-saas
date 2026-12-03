-- Mode par défaut : RestoBF encaisse les paiements des clients, puis reverse au restaurant.
-- Le restaurateur ne donne que son numéro mobile money ; les clés GeniusPay perso deviennent optionnelles.

ALTER TABLE public.restaurant_payment_settings
  ALTER COLUMN api_key DROP NOT NULL,
  ALTER COLUMN api_secret DROP NOT NULL,
  ALTER COLUMN webhook_secret DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'own_keys' CHECK (mode IN ('own_keys', 'platform')),
  ADD COLUMN IF NOT EXISTS payout_method text,
  ADD COLUMN IF NOT EXISTS payout_phone text;

ALTER TABLE public.online_payments
  ADD COLUMN IF NOT EXISTS collected_by text NOT NULL DEFAULT 'restaurant' CHECK (collected_by IN ('restaurant', 'platform')),
  ADD COLUMN IF NOT EXISTS fee numeric NOT NULL DEFAULT 0;

-- Reversements faits par RestoBF aux restaurants (saisis par le super admin).
CREATE TABLE IF NOT EXISTS public.restaurant_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.restaurant_payouts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owner or admin reads payouts" ON public.restaurant_payouts;
CREATE POLICY "Owner or admin reads payouts" ON public.restaurant_payouts
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.user_id = auth.uid())
    OR public.has_role(auth.uid(), 'super_admin')
  );
REVOKE INSERT, UPDATE, DELETE ON public.restaurant_payouts FROM anon, authenticated;
