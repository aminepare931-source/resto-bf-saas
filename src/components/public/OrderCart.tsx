import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { usePlanAccess } from "@/lib/plans";
import { startOrderPayment, refreshOrderPayment } from "@/lib/payments.functions";
import type { PublicMenuItem, PublicRestaurant } from "./shared";
import { orderSchema, firstZodError, type OrderItem } from "@/lib/validation";
import { fmtPrice } from "./shared";
import { useCart } from "./CartContext";
import {
  Banknote,
  CheckCircle2,
  ChefHat,
  PackageCheck,
  PartyPopper,
  Receipt,
  ShoppingCart,
  XCircle,
  type LucideIcon,
} from "lucide-react";

export const STATUS_LABELS: Record<string, string> = {
  new: "Reçue",
  in_kitchen: "En préparation",
  ready: "Prête",
  served: "Servie / Livrée",
  paid: "Payée",
  cancelled: "Annulée",
};

export const STATUS_ICONS: Record<string, LucideIcon> = {
  new: Receipt,
  in_kitchen: ChefHat,
  ready: PackageCheck,
  served: PartyPopper,
  paid: Banknote,
  cancelled: XCircle,
};

const TERMINAL_STATUSES = new Set(["served", "paid", "cancelled"]);

function trackingKey(restaurantId: string) {
  return `resto-order-tracking:${restaurantId}`;
}

export function useOrderFlow({
  restaurant,
  menu,
  tableNumber,
}: {
  restaurant: PublicRestaurant;
  menu: PublicMenuItem[];
  tableNumber: string | null;
}) {
  const cart = useCart();
  const [localOpen, setLocalOpen] = useState(false);
  const [localItems, setLocalItems] = useState<Record<string, number>>({});
  // Utilise le panier partagé (CartProvider) s'il est présent, sinon un état local de secours.
  const open = cart ? cart.isOpen : localOpen;
  const setOpen = cart ? cart.setIsOpen : setLocalOpen;
  const items = cart ? cart.items : localItems;
  const setQty = cart
    ? cart.setQty
    : (id: string, q: number) =>
        setLocalItems((prev) => {
          const next = { ...prev };
          if (q <= 0) delete next[id];
          else next[id] = Math.min(q, 50);
          return next;
        });
  const [customer, setCustomer] = useState({ name: "", phone: "", notes: "", address: "" });
  const [mode, setMode] = useState<"sur_place" | "livraison">("sur_place");
  const [tableInput, setTableInput] = useState("");
  const [geoLocation, setGeoLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<"idle" | "loading" | "done" | "error">("idle");

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus("error");
      toast.error("La géolocalisation n'est pas disponible sur cet appareil");
      return;
    }
    setGeoStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoStatus("done");
        toast.success("Position détectée ✓");
      },
      () => {
        setGeoStatus("error");
        toast.error("Impossible de détecter votre position — autorisez la localisation");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };
  const canDeliver = restaurant.offers_delivery === true;
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [orderStatus, setOrderStatus] = useState<string>("new");
  const [paymentInfo, setPaymentInfo] = useState<{
    method: string;
    amount: number;
    code: string;
    status: string;
  } | null>(null);
  const [claimingPayment, setClaimingPayment] = useState(false);
  const [paidOnline, setPaidOnline] = useState(false);
  const [payingOnline, setPayingOnline] = useState(false);
  const planAccess = usePlanAccess(restaurant.plan);
  const onlineEnabled =
    (restaurant as any).online_payments_enabled === true && planAccess.has("paiement-en-ligne");
  const [statusHistory, setStatusHistory] = useState<Array<{ status: string; time: Date }>>([]);

  // Reprendre le suivi d'une commande en cours si la page est rafraîchie
  useEffect(() => {
    const raw = localStorage.getItem(trackingKey(restaurant.id));
    if (!raw) return;
    try {
      const saved = JSON.parse(raw) as { orderId: string; savedAt: number };
      if (Date.now() - saved.savedAt > 1000 * 60 * 60 * 8) {
        localStorage.removeItem(trackingKey(restaurant.id));
        return;
      }
      (supabase as any)
        .rpc("get_order_status", { p_order_id: saved.orderId })
        .then(({ data: rows }: { data: any[] | null }) => {
          const row = rows?.[0] as { id: string; status: string } | null;
          if (!row) {
            localStorage.removeItem(trackingKey(restaurant.id));
            return;
          }
          if (TERMINAL_STATUSES.has(row.status)) {
            localStorage.removeItem(trackingKey(restaurant.id));
            return;
          }
          setLastOrderId(row.id);
          setOrderStatus(row.status);
          setStatusHistory([{ status: row.status, time: new Date() }]);
          setDone(true);
        });
    } catch {
      localStorage.removeItem(trackingKey(restaurant.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurant.id]);

  // Suivi en direct : tant qu'une commande est affichée et pas terminée,
  // on revérifie son statut toutes les 5 secondes — le client voit la
  // cuisine avancer sans jamais recharger la page.
  useEffect(() => {
    if (!done || !lastOrderId || TERMINAL_STATUSES.has(orderStatus)) return;

    const intervalId = setInterval(async () => {
      const { data: rows } = await (supabase as any).rpc("get_order_status", {
        p_order_id: lastOrderId,
      });
      const row = rows?.[0] as { id: string; status: string } | null;
      if (!row) return;
      setOrderStatus((prev) => {
        if (prev !== row.status) {
          setStatusHistory((h) => [...h, { status: row.status, time: new Date() }]);
        }
        return row.status;
      });
      if (TERMINAL_STATUSES.has(row.status)) {
        localStorage.removeItem(trackingKey(restaurant.id));
      }
    }, 5000);

    return () => clearInterval(intervalId);
  }, [done, lastOrderId, orderStatus]);

  // Sondage des infos de paiement — continue même une fois la commande
  // "servie", tant que le paiement n'est pas confirmé par l'admin.
  useEffect(() => {
    if (!done || !lastOrderId || orderStatus === "cancelled") return;
    if (paymentInfo?.status === "confirmed") return;

    const checkPayment = async () => {
      const { data: payRows } = await (supabase as any).rpc("get_order_payment", {
        p_order_id: lastOrderId,
      });
      const pay = payRows?.[0] as
        | { method: string; amount: number; code: string; status: string }
        | undefined;
      if (pay) setPaymentInfo(pay);
    };
    checkPayment();
    const intervalId = setInterval(checkPayment, 5000);
    return () => clearInterval(intervalId);
  }, [done, lastOrderId, orderStatus, paymentInfo?.status]);

  // Paiement en ligne : au retour de GeniusPay on relit le paiement, puis on surveille le statut.
  useEffect(() => {
    if (!done || !lastOrderId || paidOnline || !onlineEnabled) return;
    let stop = false;
    const params = new URLSearchParams(window.location.search);
    if (params.get("paiement") === "ok") {
      refreshOrderPayment({ data: { orderId: lastOrderId } }).catch(() => undefined);
    }
    const check = async () => {
      const { data: paid } = await (supabase as any).rpc("get_order_paid", {
        p_order_id: lastOrderId,
      });
      if (!stop && paid === true) {
        setPaidOnline(true);
        toast.success("Paiement reçu, merci !");
      }
    };
    check();
    const id = setInterval(check, 5000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [done, lastOrderId, paidOnline, onlineEnabled]);

  const payOnline = async () => {
    if (!lastOrderId) return;
    setPayingOnline(true);
    try {
      const { url } = await startOrderPayment({ data: { orderId: lastOrderId } });
      window.location.href = url;
    } catch (e) {
      setPayingOnline(false);
      toast.error(e instanceof Error ? e.message : "Paiement en ligne indisponible");
    }
  };

  const claimPayment = async () => {
    if (!lastOrderId || !paymentInfo) return;
    setClaimingPayment(true);
    const { data: ok } = await (supabase as any).rpc("client_claim_payment", {
      p_order_id: lastOrderId,
      p_code: paymentInfo.code,
    });
    setClaimingPayment(false);
    if (ok) {
      setPaymentInfo((prev) => (prev ? { ...prev, status: "claimed" } : prev));
      toast.success("Merci ! Le restaurant va vérifier et valider votre paiement.");
    } else {
      toast.error("Une erreur est survenue, réessayez.");
    }
  };

  const available = useMemo(() => menu.filter((m) => m.available), [menu]);
  const lines: OrderItem[] = useMemo(
    () =>
      available
        .filter((m) => (items[m.id] ?? 0) > 0)
        .map((m) => ({
          menu_item_id: m.id,
          name: m.name,
          price: Number(m.price),
          qty: items[m.id],
        })),
    [available, items],
  );
  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);

  const submit = async () => {
    if (!customer.phone.trim()) {
      toast.error("Un numéro de téléphone est requis pour vous contacter");
      return;
    }
    const effectiveMode = canDeliver ? mode : "sur_place";
    if (!tableNumber && effectiveMode === "sur_place" && !tableInput.trim()) {
      toast.error("Merci d'indiquer votre numéro de table pour qu'on puisse vous servir");
      return;
    }
    if (!tableNumber && effectiveMode === "livraison" && canDeliver && !customer.address.trim()) {
      toast.error("Merci d'indiquer votre adresse de livraison");
      return;
    }
    const effectiveTable = tableNumber || (effectiveMode === "sur_place" ? tableInput.trim() : null);
    const locationNote =
      effectiveMode === "livraison" && !tableNumber
        ? `Livraison — ${customer.address.trim()}`
        : null;
    const notes = [locationNote, customer.notes.trim() || null].filter(Boolean).join(" — ");
    const payload = {
      restaurant_id: restaurant.id,
      table_number: effectiveTable,
      customer_name: customer.name.trim() || null,
      customer_phone: customer.phone.trim() || null,
      notes: notes || null,
      items: lines,
    };
    const parsed = orderSchema.safeParse(payload);
    if (!parsed.success) {
      toast.error(firstZodError(parsed.error));
      return;
    }
    setBusy(true);
    const newOrderId = crypto.randomUUID();
    const { error } = await supabase
      .from("orders" as never)
      .insert({
        id: newOrderId,
        restaurant_id: restaurant.id,
        table_number: effectiveTable,
        customer_name: customer.name.trim() || null,
        customer_phone: customer.phone.trim() || null,
        notes: notes || null,
        items: lines,
        subtotal: total,
        total,
        status: "new",
        source: "qr",
        delivery_lat:
          !tableNumber && effectiveMode === "livraison" ? (geoLocation?.lat ?? null) : null,
        delivery_lng:
          !tableNumber && effectiveMode === "livraison" ? (geoLocation?.lng ?? null) : null,
      } as never);

    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setLastOrderId(newOrderId);
    setOrderStatus("new");
    setStatusHistory([{ status: "new", time: new Date() }]);
    localStorage.setItem(
      trackingKey(restaurant.id),
      JSON.stringify({ orderId: newOrderId, savedAt: Date.now() }),
    );
    toast.success("Commande envoyée à la cuisine");
    setDone(true);
  };

  // Écouter les mises à jour de statut en temps réel
  useEffect(() => {
    if (!lastOrderId) return;

    const channel = supabase
      .channel(`order-${lastOrderId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${lastOrderId}`,
        },
        (payload) => {
          const newStatus = payload.new.status as string;
          setOrderStatus(newStatus);
          setStatusHistory((prev) => [...prev, { status: newStatus, time: new Date() }]);
          if (TERMINAL_STATUSES.has(newStatus)) {
            localStorage.removeItem(trackingKey(restaurant.id));
          }

          // Notification selon le statut
          if (newStatus === "in_kitchen") {
            toast.info("La cuisine prépare votre commande");
          } else if (newStatus === "ready") {
            toast.success("Votre commande est prête !");
          } else if (newStatus === "served") {
            toast.success("Bon appétit !");
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [lastOrderId]);

  const count = Object.values(items).reduce((s, q) => s + q, 0);

  const reset = () => {
    setDone(false);
    setLastOrderId(null);
    setOrderStatus("new");
    setStatusHistory([]);
    setPaymentInfo(null);
    setBusy(false);
    try {
      localStorage.removeItem(trackingKey(restaurant.id));
    } catch {
      /* ignoré */
    }
  };

  return {
    cart,
    open,
    setOpen,
    items,
    setQty,
    customer,
    setCustomer,
    mode,
    setMode,
    tableInput,
    setTableInput,
    geoStatus,
    detectLocation,
    canDeliver,
    busy,
    done,
    lastOrderId,
    orderStatus,
    paymentInfo,
    claimingPayment,
    claimPayment,
    paidOnline,
    payingOnline,
    onlineEnabled,
    payOnline,
    statusHistory,
    available,
    lines,
    total,
    submit,
    count,
    reset,
  };
}

export function OrderCartFab({
  restaurant,
  menu,
  tableNumber,
}: {
  restaurant: PublicRestaurant;
  menu: PublicMenuItem[];
  tableNumber: string | null;
}) {
  const {
    open,
    setOpen,
    items,
    setQty,
    customer,
    setCustomer,
    mode,
    setMode,
    tableInput,
    setTableInput,
    geoStatus,
    detectLocation,
    canDeliver,
    busy,
    done,
    lastOrderId,
    orderStatus,
    paidOnline,
    payingOnline,
    onlineEnabled,
    payOnline,
    paymentInfo,
    claimingPayment,
    claimPayment,
    statusHistory,
    available,
    lines,
    total,
    submit,
    count,
  } = useOrderFlow({ restaurant, menu, tableNumber });

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-24 sm:bottom-5 left-5 z-40 px-5 py-3 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold text-sm shadow-2xl hover:scale-105 transition flex items-center gap-2"
      >
        {done && lastOrderId ? (
          <>
            <Receipt className="w-4 h-4 shrink-0" />
            Ma commande · {STATUS_LABELS[orderStatus] ?? "Reçue"}
          </>
        ) : (
          <>
            <ShoppingCart className="w-4 h-4 shrink-0" />
            Commander{count > 0 ? ` · ${count}` : ""}
          </>
        )}
        {tableNumber && !done && (
          <span className="ml-2 px-2 py-0.5 rounded-full bg-black/20 text-[10px]">
            Table {tableNumber}
          </span>
        )}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => !busy && setOpen(false)}
        >
          <div
            className="w-full max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-white/10 bg-[#0a0a0f] text-white shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-white/5 flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-amber-400 font-bold">
                  Commande
                </p>
                <strong className="text-lg">{restaurant.name}</strong>
                {tableNumber && <p className="text-xs text-white/60">Table {tableNumber}</p>}
              </div>
              <button
                onClick={() => !busy && setOpen(false)}
                className="text-white/40 hover:text-white text-2xl leading-none"
              >
                ×
              </button>
            </div>

            {done ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center gap-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                <strong className="text-xl">Commande envoyée !</strong>
                <p className="text-sm text-white/60">La cuisine prépare votre commande.</p>

                {/* Suivi en temps réel */}
                {lastOrderId && (
                  <div className="mt-6 w-full max-w-sm">
                    <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                      <p className="text-xs uppercase tracking-widest text-amber-400 font-bold mb-3">
                        Suivi en direct
                      </p>
                      <div className="space-y-2">
                        {statusHistory.map((h, i) => {
                          const StatusIcon = STATUS_ICONS[h.status] ?? Receipt;
                          return (
                            <div key={i} className="flex items-center gap-2 text-sm">
                              <StatusIcon className="w-4 h-4 shrink-0 text-amber-400" />
                              <span className="flex-1 text-white/80">
                                {STATUS_LABELS[h.status] || h.status}
                              </span>
                              <span className="text-[10px] text-white/40">
                                {h.time.toLocaleTimeString("fr-FR", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      {orderStatus && (
                        <div className="mt-3 pt-3 border-t border-white/10">
                          <p className="text-xs text-white/60">
                            Statut actuel :{" "}
                            <span className="text-amber-400 font-bold">
                              {STATUS_LABELS[orderStatus] || orderStatus}
                            </span>
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {onlineEnabled && !paidOnline && orderStatus !== "cancelled" && paymentInfo?.status !== "confirmed" && (
                  <div className="mt-4 w-full max-w-sm">
                    <button
                      onClick={payOnline}
                      disabled={payingOnline}
                      className="w-full py-3 rounded-xl bg-emerald-500 text-black font-bold text-sm disabled:opacity-60"
                    >
                      {payingOnline ? "Redirection..." : "Payer en ligne (Orange, Moov, Wave, carte)"}
                    </button>
                  </div>
                )}
                {paidOnline && (
                  <div className="mt-4 w-full max-w-sm p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
                    <p className="text-emerald-400 font-bold text-sm inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Paiement en ligne reçu
                    </p>
                  </div>
                )}

                {/* Instructions de paiement Mobile Money */}
                {!paidOnline && paymentInfo && paymentInfo.status !== "confirmed" && (
                  <div className="mt-4 w-full max-w-sm">
                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30">
                      {paymentInfo.status === "pending" && (
                        <>
                          <p className="text-xs uppercase tracking-widest text-amber-400 font-bold mb-2">
                            Paiement à effectuer
                          </p>
                          <p className="text-sm text-white/80 mb-1">
                            Payez{" "}
                            <strong className="text-amber-400">
                              {Number(paymentInfo.amount).toLocaleString("fr-FR")} FCFA
                            </strong>{" "}
                            via{" "}
                            <strong>
                              {paymentInfo.method === "orange_money"
                                ? "Orange Money"
                                : paymentInfo.method === "moov_money"
                                  ? "Moov Money"
                                  : "Wave"}
                            </strong>
                          </p>
                          <p className="text-xs text-white/60 mb-3">
                            Indiquez cette référence dans le libellé du transfert :{" "}
                            <span className="font-mono font-bold text-white">
                              {paymentInfo.code}
                            </span>
                          </p>
                          <button
                            onClick={claimPayment}
                            disabled={claimingPayment}
                            className="w-full py-2.5 rounded-xl bg-amber-500 text-black font-bold text-sm disabled:opacity-60"
                          >
                            {claimingPayment ? "..." : "J'ai payé"}
                          </button>
                        </>
                      )}
                      {paymentInfo.status === "claimed" && (
                        <>
                          <p className="text-xs uppercase tracking-widest text-amber-400 font-bold mb-1">
                            En attente de validation
                          </p>
                          <p className="text-sm text-white/70">
                            Le restaurant vérifie votre paiement, ça ne devrait pas tarder.
                          </p>
                        </>
                      )}
                    </div>
                  </div>
                )}
                {paymentInfo?.status === "confirmed" && (
                  <div className="mt-4 w-full max-w-sm p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
                    <p className="text-emerald-400 font-bold text-sm inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Paiement confirmé
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="flex-1 overflow-y-auto p-5 space-y-2">
                  {available.length === 0 && (
                    <p className="text-white/60 text-sm">Le menu est vide.</p>
                  )}
                  {available.map((m) => {
                    const q = items[m.id] ?? 0;
                    return (
                      <div key={m.id} className="flex items-center gap-3 p-3 rounded-xl bg-white/5">
                        <div className="flex-1 min-w-0">
                          <strong className="block text-sm truncate">{m.name}</strong>
                          <span className="text-xs text-amber-400 font-bold">
                            {fmtPrice(Number(m.price))}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setQty(m.id, q - 1)}
                            className="w-8 h-8 rounded-lg bg-white/10 font-bold disabled:opacity-30"
                            disabled={q === 0}
                          >
                            −
                          </button>
                          <span className="w-6 text-center font-bold">{q}</span>
                          <button
                            onClick={() => setQty(m.id, q + 1)}
                            className="w-8 h-8 rounded-lg bg-amber-500 text-black font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {lines.length > 0 && (
                  <div className="p-5 border-t border-white/5 space-y-3 bg-black/50">
                    {!tableNumber && canDeliver && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setMode("sur_place")}
                          className={`py-2.5 rounded-xl text-sm font-bold border ${mode === "sur_place" ? "bg-amber-500 text-black border-amber-500" : "bg-white/5 border-white/10 text-white/70"}`}
                        >
                          Sur place
                        </button>
                        <button
                          type="button"
                          onClick={() => setMode("livraison")}
                          className={`py-2.5 rounded-xl text-sm font-bold border ${mode === "livraison" ? "bg-amber-500 text-black border-amber-500" : "bg-white/5 border-white/10 text-white/70"}`}
                        >
                          Livraison
                        </button>
                      </div>
                    )}
                    {!tableNumber && (canDeliver ? mode === "sur_place" : true) && (
                      <input
                        value={tableInput}
                        onChange={(e) => setTableInput(e.target.value.slice(0, 20))}
                        placeholder="Numéro de votre table * (ex: 4, Terrasse 2...)"
                        required
                        className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-amber-500/30 text-sm placeholder:text-white/40"
                      />
                    )}
                    <input
                      value={customer.name}
                      onChange={(e) =>
                        setCustomer({ ...customer, name: e.target.value.slice(0, 80) })
                      }
                      placeholder="Votre nom (optionnel)"
                      className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm"
                    />
                    <input
                      value={customer.phone}
                      onChange={(e) =>
                        setCustomer({ ...customer, phone: e.target.value.slice(0, 20) })
                      }
                      placeholder="Téléphone * (pour vous contacter)"
                      required
                      className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm"
                    />
                    {!tableNumber && canDeliver && mode === "livraison" && (
                      <>
                        <input
                          value={customer.address}
                          onChange={(e) =>
                            setCustomer({ ...customer, address: e.target.value.slice(0, 200) })
                          }
                          placeholder="Adresse de livraison *"
                          required
                          className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm"
                        />
                        <button
                          type="button"
                          onClick={detectLocation}
                          disabled={geoStatus === "loading"}
                          className={`w-full py-2.5 rounded-xl text-sm font-bold border flex items-center justify-center gap-2 transition-colors ${
                            geoStatus === "done"
                              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-400"
                              : "bg-white/5 border-white/10 text-white/80 hover:border-amber-500/40"
                          }`}
                        >
                          {geoStatus === "loading"
                            ? "Détection en cours..."
                            : geoStatus === "done"
                              ? "✓ Position précise partagée"
                              : "Partager ma position exacte (recommandé)"}
                        </button>
                      </>
                    )}
                    <textarea
                      value={customer.notes}
                      onChange={(e) =>
                        setCustomer({ ...customer, notes: e.target.value.slice(0, 500) })
                      }
                      placeholder="Notes (allergies, cuisson…)"
                      rows={2}
                      className="w-full px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm"
                    />
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white/60">Total</span>
                      <strong className="text-xl text-amber-400">{fmtPrice(total)}</strong>
                    </div>
                    <button
                      onClick={submit}
                      disabled={busy}
                      className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 text-black font-black disabled:opacity-60"
                    >
                      {busy ? "Envoi..." : "Envoyer la commande"}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
