-- Commandes publiques (QR / WhatsApp) : les prix et le total ne sont plus crus sur parole.
-- Avant : un visiteur pouvait envoyer n'importe quel prix/total, et même payment_status = 'paid'.
-- Maintenant : le serveur recalcule chaque ligne depuis la carte du restaurant et force 'unpaid'.
-- (Indispensable avant le paiement en ligne : seul le serveur pourra passer une commande à 'paid'.)

CREATE OR REPLACE FUNCTION public.orders_enforce_server_prices()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  it jsonb;
  mi record;
  q int;
  new_items jsonb := '[]'::jsonb;
  s numeric := 0;
BEGIN
  -- Saisie manuelle du gérant / téléphone : on ne touche à rien.
  IF NEW.source NOT IN ('qr', 'whatsapp') THEN
    RETURN NEW;
  END IF;

  NEW.payment_status := 'unpaid';

  FOR it IN SELECT * FROM jsonb_array_elements(NEW.items) LOOP
    q := COALESCE((it->>'qty')::int, 0);
    IF q < 1 OR q > 99 THEN
      RAISE EXCEPTION 'Quantité invalide';
    END IF;
    SELECT id, name, price, available INTO mi
      FROM public.menu_items
     WHERE id = NULLIF(it->>'menu_item_id', '')::uuid
       AND restaurant_id = NEW.restaurant_id;
    IF NOT FOUND OR NOT mi.available THEN
      RAISE EXCEPTION 'Un plat de la commande n''est plus disponible';
    END IF;
    new_items := new_items || jsonb_build_object(
      'menu_item_id', mi.id, 'name', mi.name, 'price', mi.price, 'qty', q
    );
    s := s + mi.price * q;
  END LOOP;

  NEW.items := new_items;
  NEW.subtotal := s;
  NEW.total := s;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_server_prices ON public.orders;
CREATE TRIGGER trg_orders_server_prices
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.orders_enforce_server_prices();
