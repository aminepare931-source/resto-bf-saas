-- Médias personnalisables des templates : { "premium-motion/cafe/convive.webp": "<chemin storage>" }
ALTER TABLE public.restaurants
  ADD COLUMN IF NOT EXISTS template_media jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE OR REPLACE VIEW public.public_restaurants
WITH (security_invoker = true) AS
SELECT
  id, name, slug, city, cuisine, description, address, hours,
  phone, whatsapp, email, plan, logo_url, template, hero_title, hero_subtitle,
  about_text, primary_color, font_family, sections, social_links,
  CASE
    WHEN subscription_status = 'trial' AND trial_ends_at IS NOT NULL AND trial_ends_at < now() THEN 'expired'
    WHEN subscription_status = 'active' AND subscription_ends_at IS NOT NULL AND subscription_ends_at < now() THEN 'expired'
    ELSE subscription_status
  END AS subscription_status,
  offers_delivery,
  template_media
FROM public.restaurants;

GRANT SELECT ON public.public_restaurants TO anon, authenticated;
