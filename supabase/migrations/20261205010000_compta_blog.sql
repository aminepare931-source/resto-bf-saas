-- Comptabilité simple : écritures manuelles (sorties, et entrées hors commandes).
-- Les ventes des commandes servies/payées sont ajoutées automatiquement dans l'écran.
CREATE TABLE IF NOT EXISTS public.accounting_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('income', 'expense')),
  category text NOT NULL,
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 200),
  amount numeric NOT NULL CHECK (amount > 0 AND amount < 1000000000),
  entry_date date NOT NULL DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS accounting_entries_resto_date_idx
  ON public.accounting_entries (restaurant_id, entry_date DESC);
ALTER TABLE public.accounting_entries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owner manages accounting" ON public.accounting_entries;
CREATE POLICY "Owner manages accounting" ON public.accounting_entries FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.user_id = auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.accounting_entries TO authenticated;

-- Blog / actualités du restaurant
CREATE TABLE IF NOT EXISTS public.blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 160),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 8000),
  photos text[] NOT NULL DEFAULT '{}' CHECK (cardinality(photos) <= 8),
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS blog_posts_resto_idx ON public.blog_posts (restaurant_id, created_at DESC);
ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public reads published posts" ON public.blog_posts;
CREATE POLICY "Public reads published posts" ON public.blog_posts FOR SELECT
  USING (published = true);
DROP POLICY IF EXISTS "Owner manages posts" ON public.blog_posts;
CREATE POLICY "Owner manages posts" ON public.blog_posts FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.user_id = auth.uid()));
GRANT SELECT ON public.blog_posts TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.blog_posts TO authenticated;
