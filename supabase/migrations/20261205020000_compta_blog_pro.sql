-- Version avancée : comptabilité (justificatifs, charges récurrentes, agrégats rapides),
-- blog (catégories, épinglé, programmation, lectures) et suivi des clics réseaux sociaux.
-- À lancer APRÈS 20261205010000_compta_blog.sql.

-- ===== Comptabilité =====
ALTER TABLE public.accounting_entries
  ADD COLUMN IF NOT EXISTS receipt_path text,
  ADD COLUMN IF NOT EXISTS payment_method text CHECK (payment_method IS NULL OR payment_method IN ('cash', 'mobile_money', 'bank', 'other')),
  ADD COLUMN IF NOT EXISTS note text CHECK (note IS NULL OR char_length(note) <= 500),
  ADD COLUMN IF NOT EXISTS recurring_id uuid;

CREATE TABLE IF NOT EXISTS public.recurring_charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category text NOT NULL,
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 200),
  amount numeric NOT NULL CHECK (amount > 0 AND amount < 1000000000),
  day_of_month int NOT NULL DEFAULT 1 CHECK (day_of_month BETWEEN 1 AND 28),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.recurring_charges ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Owner manages recurring" ON public.recurring_charges;
CREATE POLICY "Owner manages recurring" ON public.recurring_charges FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.restaurants r WHERE r.id = restaurant_id AND r.user_id = auth.uid()));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.recurring_charges TO authenticated;

-- Une charge récurrente ne peut être appliquée qu'une fois par mois.
CREATE UNIQUE INDEX IF NOT EXISTS accounting_recurring_once_per_month
  ON public.accounting_entries (recurring_id, (entry_date - (extract(day FROM entry_date)::int - 1)))
  WHERE recurring_id IS NOT NULL;

-- Totaux par jour, calculés dans la base (rapide même avec des milliers de commandes).
-- SECURITY INVOKER : la sécurité par ligne s'applique, le propriétaire ne voit que son restaurant.
CREATE OR REPLACE FUNCTION public.accounting_daily(p_restaurant uuid, p_from date, p_to date)
RETURNS TABLE (day date, sales numeric, orders int, other_income numeric, expenses numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  WITH days AS (
    SELECT d::date AS day FROM generate_series(p_from, LEAST(p_to, p_from + 800), interval '1 day') d
  ),
  o AS (
    SELECT created_at::date AS day, sum(total) AS s, count(*)::int AS n
      FROM public.orders
     WHERE restaurant_id = p_restaurant AND status IN ('served', 'paid')
       AND created_at >= p_from AND created_at < (p_to + 1)
     GROUP BY 1
  ),
  e AS (
    SELECT entry_date AS day,
           sum(amount) FILTER (WHERE kind = 'income') AS i,
           sum(amount) FILTER (WHERE kind = 'expense') AS x
      FROM public.accounting_entries
     WHERE restaurant_id = p_restaurant AND entry_date BETWEEN p_from AND p_to
     GROUP BY 1
  )
  SELECT days.day, COALESCE(o.s, 0), COALESCE(o.n, 0), COALESCE(e.i, 0), COALESCE(e.x, 0)
    FROM days LEFT JOIN o USING (day) LEFT JOIN e USING (day)
   ORDER BY days.day;
$$;
GRANT EXECUTE ON FUNCTION public.accounting_daily(uuid, date, date) TO authenticated;

-- ===== Blog =====
ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS category text CHECK (category IS NULL OR char_length(category) <= 40),
  ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS publish_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS views int NOT NULL DEFAULT 0;

DROP POLICY IF EXISTS "Public reads published posts" ON public.blog_posts;
CREATE POLICY "Public reads published posts" ON public.blog_posts FOR SELECT
  USING (published = true AND publish_at <= now());

CREATE INDEX IF NOT EXISTS blog_posts_public_idx
  ON public.blog_posts (restaurant_id, pinned DESC, publish_at DESC) WHERE published;

-- Compteur de lectures (anonyme, incrémente seulement un article publié).
CREATE OR REPLACE FUNCTION public.blog_add_view(p_post uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.blog_posts SET views = views + 1
   WHERE id = p_post AND published = true AND publish_at <= now();
$$;
GRANT EXECUTE ON FUNCTION public.blog_add_view(uuid) TO anon, authenticated;

-- ===== Réseaux sociaux : clics =====
CREATE TABLE IF NOT EXISTS public.social_clicks (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  network text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS social_clicks_idx ON public.social_clicks (restaurant_id, created_at DESC);
ALTER TABLE public.social_clicks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.social_clicks FROM anon, authenticated;

CREATE OR REPLACE FUNCTION public.track_social_click(p_restaurant uuid, p_network text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF p_network NOT IN ('facebook','instagram','tiktok','youtube','x','whatsapp','menu','reserver','actualites') THEN
    RETURN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.restaurants WHERE id = p_restaurant) THEN
    RETURN;
  END IF;
  INSERT INTO public.social_clicks (restaurant_id, network) VALUES (p_restaurant, p_network);
END;
$$;
GRANT EXECUTE ON FUNCTION public.track_social_click(uuid, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.social_click_stats(p_restaurant uuid, p_days int DEFAULT 30)
RETURNS TABLE (network text, clicks bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.network, count(*)
    FROM public.social_clicks c
    JOIN public.restaurants r ON r.id = c.restaurant_id
   WHERE c.restaurant_id = p_restaurant
     AND r.user_id = auth.uid()
     AND c.created_at >= now() - make_interval(days => LEAST(GREATEST(p_days, 1), 365))
   GROUP BY c.network
   ORDER BY count(*) DESC;
$$;
GRANT EXECUTE ON FUNCTION public.social_click_stats(uuid, int) TO authenticated;
