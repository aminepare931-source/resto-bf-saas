-- Reversements automatiques : chaque paiement encaissé par RestoBF déclenche un virement vers le restaurant.
ALTER TABLE public.restaurant_payouts
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'failed')),
  ADD COLUMN IF NOT EXISTS reference text UNIQUE,
  ADD COLUMN IF NOT EXISTS payment_id uuid UNIQUE REFERENCES public.online_payments(id) ON DELETE SET NULL;
