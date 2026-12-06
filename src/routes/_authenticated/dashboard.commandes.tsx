import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMyRestaurant } from "@/hooks/use-my-restaurant";
import { useDebounce } from "@/hooks/use-debounce";
import { toast } from "sonner";
import {
  Search,
  Clock,
  ArrowUpDown,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Volume2,
  VolumeX,
  Trash2,
  X,
  Armchair,
  ShoppingBag,
  MapPin,
  CheckCircle2,
  CreditCard,
  Bell,
  Printer,
  ChefHat,
} from "lucide-react";
import { OrderCardSkeleton } from "@/components/ui/skeleton";
import type { Order, OrderStatus } from "@/types";
import {
  ORDER_STATUS_LABEL,
  ORDER_STATUS_COLOR,
  ORDER_NEXT_STATUS,
  formatCurrency,
  formatDate,
} from "@/types";
import { PaymentCodeModal } from "@/components/admin/PaymentCodeModal";
import { KitchenTicket } from "@/components/admin/KitchenTicket";
import { announceNewOrder, isVoiceMuted, setVoiceMuted } from "@/lib/voice";
import { isStaffSession, staffRpc, useStaffPolling } from "@/lib/staff-api";

export const Route = createFileRoute("/_authenticated/dashboard/commandes")({
  component: OrdersPage,
});

type SortField = "date" | "total" | "status";
type SortDir = "asc" | "desc";

function OrdersPage() {
  const { restaurant: r } = useMyRestaurant();
  const [orders, setOrders] = useState<Order[]>([]);
  const [paymentByOrder, setPaymentByOrder] = useState<
    Record<string, { code: string; method: string; amount: number; status: string }>
  >({});
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<OrderStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState<"all" | "today" | "week">("all");
  const [sortField, setSortField] = useState<SortField>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const PER_PAGE = 20;
  const lastSeenCount = useRef(0);
  const [paymentModalOrder, setPaymentModalOrder] = useState<Order | null>(null);
  const [voiceMutedState, setVoiceMutedState] = useState(() => isVoiceMuted());
  const [ticketOrder, setTicketOrder] = useState<Order | null>(null);
  const staff = isStaffSession();
  const seenOrderIds = useRef<Set<string> | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);

  const printOrder = (o: Order) => {
    setTicketOrder(o);
    // Laisse le temps au ticket de se monter dans le DOM avant d'ouvrir l'impression
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  };

  useEffect(() => {
    const onPrinted = () => setTicketOrder(null);
    window.addEventListener("kitchen-ticket-printed", onPrinted);
    return () => window.removeEventListener("kitchen-ticket-printed", onPrinted);
  }, []);

  // Debounce la recherche
  const debouncedSearch = useDebounce(search, 300);

  const loadStaff = async () => {
    try {
      const rows = await staffRpc<Order[]>("staff_orders", { p_limit: 200 });
      const list = rows ?? [];
      if (seenOrderIds.current) {
        const fresh = list.filter((o) => !seenOrderIds.current!.has(o.id));
        if (fresh.length) {
          toast.success(`${fresh.length} nouvelle${fresh.length > 1 ? "s" : ""} commande${fresh.length > 1 ? "s" : ""}`);
          fresh.forEach((o) =>
            announceNewOrder({ tableNumber: o.table_number, items: o.items ?? [], total: o.total }),
          );
        }
      }
      seenOrderIds.current = new Set(list.map((o) => o.id));
      setOrders(list);
      lastSeenCount.current = list.length;
      try {
        const pend = await staffRpc<any[]>("staff_pending_payments");
        const map: Record<string, any> = {};
        (pend ?? []).forEach((p) => (map[p.order_id] = p));
        setPaymentByOrder(map);
      } catch {
        /* le cuisinier n'a pas accès aux paiements */
      }
    } catch {
      /* réessai au prochain passage */
    } finally {
      setLoading(false);
    }
  };
  useStaffPolling(loadStaff, staff && !!r);

  useEffect(() => {
    if (!r) return;
    if (staff) {
      void loadStaff();
      return;
    }
    let cancelled = false;
    setLoading(true);

    (async () => {
      const { data } = await supabase
        .from("orders" as never)
        .select("*")
        .eq("restaurant_id", r.id)
        .order("created_at", { ascending: false })
        .limit(200);

      if (!cancelled && data) {
        setOrders(data as unknown as Order[]);
        lastSeenCount.current = data.length;
      }

      const { data: pending } = await supabase
        .from("payment_codes" as never)
        .select("order_id, code, method, amount, status")
        .eq("restaurant_id", r.id)
        .in("status", ["pending", "claimed"]);
      if (!cancelled && pending) {
        const map: Record<string, any> = {};
        (pending as any[]).forEach((p) => {
          map[p.order_id] = p;
        });
        setPaymentByOrder(map);
      }

      if (!cancelled) setLoading(false);
    })();

    const channel = supabase
      .channel(`orders-${r.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders", filter: `restaurant_id=eq.${r.id}` },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newOrder = payload.new as unknown as Order;
            setOrders((prev) => [newOrder, ...prev]);
            toast.success(
              `Nouvelle commande${newOrder.table_number ? ` · Table ${newOrder.table_number}` : ""}`,
            );
            try {
              const audio = new Audio(
                "data:audio/wav;base64,UklGRl9vT19XQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQ==",
              );
              audio.play().catch(() => {});
            } catch {}
            announceNewOrder({
              tableNumber: newOrder.table_number,
              items: newOrder.items ?? [],
              total: newOrder.total,
            });
          } else if (payload.eventType === "UPDATE") {
            const upd = payload.new as unknown as Order;
            if (upd.payment_status === "paid" && (payload.old as { payment_status?: string })?.payment_status !== "paid") {
              toast.success(
                `Paiement reçu : ${formatCurrency(upd.total)}${upd.table_number ? ` · Table ${upd.table_number}` : ""}`,
              );
            }
            setOrders((prev) =>
              prev.map((o) =>
                o.id === (payload.new as Order).id ? (payload.new as unknown as Order) : o,
              ),
            );
          } else if (payload.eventType === "DELETE") {
            setOrders((prev) => prev.filter((o) => o.id !== (payload.old as Order).id));
          }
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [r]);

  const setStatus = async (o: Order, status: OrderStatus) => {
    if (staff) {
      try {
        await staffRpc("staff_set_order_status", { p_order: o.id, p_status: status });
        setOrders((prev) => prev.map((x) => (x.id === o.id ? { ...x, status } : x)));
        toast.success(`Commande #${o.id.slice(0, 8)} → ${ORDER_STATUS_LABEL[status]}`);
      } catch (e) {
        toast.error((e as Error).message);
      }
      return;
    }
    const { error } = await supabase
      .from("orders" as never)
      .update({ status } as never)
      .eq("id", o.id);
    if (error) toast.error(error.message);
    else toast.success(`Commande #${o.id.slice(0, 8)} → ${ORDER_STATUS_LABEL[status]}`);
  };

  const confirmPayment = async (orderId: string) => {
    if (staff) {
      try {
        await staffRpc("staff_confirm_payment", { p_order: orderId });
        setPaymentByOrder((prev) => {
          const next = { ...prev };
          delete next[orderId];
          return next;
        });
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, payment_status: "paid" as any } : o)),
        );
        toast.success("Paiement validé");
      } catch (e) {
        toast.error((e as Error).message);
      }
      return;
    }
    const { error: codeError } = await supabase
      .from("payment_codes" as never)
      .update({ status: "confirmed" } as never)
      .eq("order_id", orderId);
    const { error: orderError } = await supabase
      .from("orders" as never)
      .update({ payment_status: "paid" } as never)
      .eq("id", orderId);
    if (codeError || orderError) {
      toast.error("Erreur : " + (codeError || orderError)?.message);
      return;
    }
    setPaymentByOrder((prev) => {
      const next = { ...prev };
      delete next[orderId];
      return next;
    });
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, payment_status: "paid" as any } : o)),
    );
    toast.success("Paiement validé");
  };

  const deleteOrder = async (o: Order) => {
    if (
      !confirm(
        `Supprimer définitivement la commande #${o.id.slice(0, 8)} (${formatCurrency(Number(o.total))}) ? Cette action est irréversible.`,
      )
    )
      return;

    const { error } = await supabase.from("orders" as never).delete().eq("id", o.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    setOrders((prev) => prev.filter((ord) => ord.id !== o.id));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(o.id);
      return next;
    });
    toast.success(`Commande #${o.id.slice(0, 8)} supprimée`);
  };

  const toggleSelected = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      paginatedOrders.forEach((o) => next.add(o.id));
      return next;
    });
  };

  const deleteSelected = async () => {
    if (selectedIds.size === 0) return;
    if (
      !confirm(
        `Supprimer définitivement ${selectedIds.size} commande${selectedIds.size > 1 ? "s" : ""} ? Cette action est irréversible.`,
      )
    )
      return;

    setDeleting(true);
    const ids = Array.from(selectedIds);
    const { error } = await supabase.from("orders" as never).delete().in("id", ids);
    setDeleting(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    setOrders((prev) => prev.filter((o) => !selectedIds.has(o.id)));
    toast.success(`${ids.length} commande${ids.length > 1 ? "s" : ""} supprimée${ids.length > 1 ? "s" : ""}`);
    setSelectedIds(new Set());
    setSelectMode(false);
  };

  const sendToKitchen = async (order: Order) => {
    if (!r?.whatsapp) {
      toast.error("Configurez votre numéro WhatsApp dans Paramètres");
      return;
    }

    const channel = order.restaurant_id
      ? (
          await supabase
            .from("restaurants")
            .select("notification_orders_channel")
            .eq("id", order.restaurant_id)
            .maybeSingle()
        )?.data?.notification_orders_channel || "both"
      : "both";

    const itemsList = order.items
      .map((it) => `• ${it.qty}x ${it.name} - ${formatCurrency(it.price * it.qty)}`)
      .join("\n");
    const msg =
      `Nouvelle commande pour la cuisine\n\n` +
      `Commande #${order.id.slice(0, 8)}\n` +
      (order.table_number ? `Table ${order.table_number}\n` : "À emporter\n") +
      (order.customer_name ? `Client : ${order.customer_name}\n` : "") +
      (order.customer_phone ? `Téléphone : ${order.customer_phone}\n` : "") +
      `\nDétails :\n${itemsList}\n` +
      `\nTotal : ${formatCurrency(Number(order.total))}` +
      (order.notes ? `\n\nNotes : ${order.notes}` : "") +
      `\n\n${new Date(order.created_at).toLocaleString("fr-FR")}`;

    if (channel === "whatsapp" || channel === "both") {
      const cleanPhone = r.whatsapp.replace(/\D/g, "");
      const encodedMsg = encodeURIComponent(msg);
      window.open(`https://wa.me/${cleanPhone}?text=${encodedMsg}`, "_blank");
      toast.success("Commande envoyée vers la cuisine via WhatsApp");
    } else {
      toast.success("Commande envoyée vers le panneau cuisine");
    }

    await setStatus(order, "in_kitchen");
  };

  // Filtrage et tri
  const filtered = useMemo(() => {
    let result = orders;

    // Filtre statut
    if (filter !== "all") {
      result = result.filter((o) => o.status === filter);
    }

    // Filtre date
    if (dateFilter === "today") {
      const today = new Date().toDateString();
      result = result.filter((o) => new Date(o.created_at).toDateString() === today);
    } else if (dateFilter === "week") {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      result = result.filter((o) => new Date(o.created_at) >= weekAgo);
    }

    // Recherche (debounced)
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase();
      result = result.filter(
        (o) =>
          o.table_number?.toLowerCase().includes(q) ||
          o.customer_name?.toLowerCase().includes(q) ||
          o.customer_phone?.toLowerCase().includes(q) ||
          o.items.some((item) => item.name.toLowerCase().includes(q)) ||
          o.notes?.toLowerCase().includes(q) ||
          o.id.toLowerCase().includes(q),
      );
    }

    // Tri
    result.sort((a, b) => {
      let cmp = 0;
      if (sortField === "date")
        cmp = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      else if (sortField === "total") cmp = a.total - b.total;
      else if (sortField === "status") cmp = a.status.localeCompare(b.status);
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [orders, filter, debouncedSearch, dateFilter, sortField, sortDir]);

  // Pagination
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginatedOrders = filtered.slice(0, page * PER_PAGE);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: orders.length };
    for (const s of Object.keys(ORDER_STATUS_LABEL))
      c[s] = orders.filter((o) => o.status === s).length;
    return c;
  }, [orders]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  };

  if (!r) return <p className="text-muted-foreground">Chargement...</p>;

  return (
    <div className="max-w-6xl">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-terracotta font-bold mb-2">
            Commandes
          </p>
          <h1 className="text-3xl font-black">Commandes en direct</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Les commandes des clients (QR code, WhatsApp, manuel) arrivent ici en temps réel.
          </p>
        </div>
        <button
          onClick={() =>
            setVoiceMutedState((v) => {
              setVoiceMuted(!v);
              return !v;
            })
          }
          className="shrink-0 flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-muted-foreground hover:text-terracotta hover:border-terracotta/30 transition-colors"
          title={
            voiceMutedState
              ? "Activer l'annonce vocale des commandes"
              : "Couper l'annonce vocale des commandes"
          }
        >
          {voiceMutedState ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span className="hidden sm:inline">
            {voiceMutedState ? "Voix coupée" : "Voix activée"}
          </span>
        </button>
      </div>

      {/* Barre de recherche */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Rechercher par table, client, plat, notes..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-card border border-border text-sm outline-none focus:border-terracotta/50 transition-colors"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
          >
            ✕
          </button>
        )}
      </div>

      {/* Filtres */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex flex-wrap gap-2 flex-1">
          {(["all", ...Object.keys(ORDER_STATUS_LABEL)] as Array<OrderStatus | "all">).map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                filter === s
                  ? "bg-terracotta-tint border-terracotta/40 text-terracotta-deep"
                  : "border-border text-muted-foreground hover:text-foreground hover:bg-surface-warm"
              }`}
            >
              {s === "all" ? "Toutes" : ORDER_STATUS_LABEL[s as OrderStatus]} · {counts[s] ?? 0}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {(["all", "today", "week"] as const).map((d) => (
            <button
              key={d}
              onClick={() => setDateFilter(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                dateFilter === d
                  ? "bg-emerald-tint border-emerald/40 text-emerald-deep"
                  : "border-border text-muted-foreground hover:text-foreground hover:bg-surface-warm"
              }`}
            >
              {d === "all" ? "Tout" : d === "today" ? "Aujourd'hui" : "7 jours"}
            </button>
          ))}
        </div>
      </div>

      {/* Tri et résultats */}
      <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
        <p className="text-xs text-muted-foreground">
          {filtered.length} commande{filtered.length > 1 ? "s" : ""}
          {debouncedSearch && ` pour "${debouncedSearch}"`}
          {paginatedOrders.length < filtered.length && ` (affichage ${paginatedOrders.length})`}
        </p>
        <div className="flex items-center gap-2">
          {!staff && (
          <button
            onClick={() => {
              setSelectMode((v) => !v);
              if (selectMode) setSelectedIds(new Set());
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
              selectMode
                ? "bg-destructive/10 border-destructive/30 text-destructive"
                : "border-border text-muted-foreground hover:text-foreground hover:bg-surface-warm"
            }`}
          >
            {selectMode ? (
              <>
                <X className="w-3.5 h-3.5" /> Annuler
              </>
            ) : (
              <>
                <Trash2 className="w-3.5 h-3.5" /> Supprimer des commandes
              </>
            )}
          </button>
          )}
          <div className="flex gap-1">
            {(["date", "total", "status"] as SortField[]).map((field) => (
              <button
                key={field}
                onClick={() => toggleSort(field)}
                className={`flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold transition-colors ${
                  sortField === field
                    ? "text-terracotta-deep bg-terracotta-tint"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <ArrowUpDown className="w-3 h-3" />
                {field === "date" ? "Date" : field === "total" ? "Montant" : "Statut"}
                {sortField === field &&
                  (sortDir === "asc" ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  ))}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Barre d'action groupée (mode sélection) */}
      {selectMode && (
        <div className="flex items-center justify-between gap-3 mb-3 p-3 rounded-xl border border-destructive/30 bg-destructive/10 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-foreground">
              {selectedIds.size} commande{selectedIds.size > 1 ? "s" : ""} sélectionnée
              {selectedIds.size > 1 ? "s" : ""}
            </span>
            <button
              onClick={selectAllVisible}
              className="text-xs font-bold text-terracotta-deep hover:underline"
            >
              Tout sélectionner ({paginatedOrders.length})
            </button>
            {selectedIds.size > 0 && (
              <button
                onClick={() => setSelectedIds(new Set())}
                className="text-xs font-bold text-muted-foreground hover:text-foreground"
              >
                Désélectionner
              </button>
            )}
          </div>
          <button
            onClick={deleteSelected}
            disabled={selectedIds.size === 0 || deleting}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-destructive text-white text-xs font-bold hover:bg-destructive/90 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {deleting ? "Suppression..." : `Supprimer (${selectedIds.size})`}
          </button>
        </div>
      )}

      {/* Liste des commandes */}
      <div className="space-y-3">
        {loading ? (
          <>
            {[1, 2, 3].map((i) => (
              <OrderCardSkeleton key={i} />
            ))}
          </>
        ) : paginatedOrders.length === 0 ? (
          <div className="p-10 text-center rounded-2xl border border-dashed border-border text-muted-foreground">
            {debouncedSearch
              ? "Aucune commande trouvée pour cette recherche."
              : "Aucune commande pour le moment."}
          </div>
        ) : (
          paginatedOrders.map((o) => {
            const next = ORDER_NEXT_STATUS[o.status];
            const isExpanded = expandedId === o.id;

            return (
              <article
                key={o.id}
                className={`p-5 rounded-2xl border transition-all ${
                  selectMode && selectedIds.has(o.id)
                    ? "border-destructive/50 bg-destructive/5"
                    : "border-border bg-card hover:border-terracotta/25"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0 flex items-start gap-3">
                    {selectMode && (
                      <input
                        type="checkbox"
                        checked={selectedIds.has(o.id)}
                        onChange={() => toggleSelected(o.id)}
                        className="mt-1 w-4 h-4 shrink-0 accent-destructive cursor-pointer"
                      />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <strong className="text-base inline-flex items-center gap-1.5">
                          {o.table_number ? (
                            <>
                              <Armchair className="w-4 h-4 text-terracotta" /> Table{" "}
                              {o.table_number}
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-4 h-4 text-terracotta" /> À emporter
                            </>
                          )}
                        </strong>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border ${ORDER_STATUS_COLOR[o.status]}`}
                        >
                          {ORDER_STATUS_LABEL[o.status]}
                        </span>
                        {o.payment_status === "paid" && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider border bg-emerald-500/15 text-emerald-600 border-emerald-500/30">
                            Payé
                          </span>
                        )}
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          {o.source}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDate(o.created_at)}
                        {o.customer_name && ` · ${o.customer_name}`}
                        {o.customer_phone && ` · ${o.customer_phone}`}
                      </p>
                      {o.delivery_lat != null && o.delivery_lng != null && (
                        <a
                          href={`https://www.google.com/maps?q=${o.delivery_lat},${o.delivery_lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 mt-1.5 px-2.5 py-1 rounded-lg border border-terracotta/30 bg-terracotta-tint text-terracotta-deep text-xs font-bold hover:bg-terracotta/15 transition-colors"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          Voir la position exacte sur Maps
                        </a>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <strong className="text-xl text-terracotta-deep">
                      {formatCurrency(Number(o.total))}
                    </strong>
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : o.id)}
                      className="p-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Articles (toujours visibles) */}
                <ul className="text-sm space-y-1 mb-3">
                  {o.items.slice(0, isExpanded ? undefined : 3).map((it, i) => (
                    <li key={i} className="flex justify-between">
                      <span>
                        {it.qty}× {it.name}
                      </span>
                      <span className="text-muted-foreground">
                        {formatCurrency(it.price * it.qty)}
                      </span>
                    </li>
                  ))}
                  {!isExpanded && o.items.length > 3 && (
                    <li className="text-xs text-muted-foreground">
                      +{o.items.length - 3} article{o.items.length - 3 > 1 ? "s" : ""}...
                    </li>
                  )}
                </ul>

                {o.notes && (
                  <p className="text-xs italic text-muted-foreground p-3 rounded-lg bg-surface-warm border border-border mb-3">
                    {o.notes}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {next && (
                    <button
                      onClick={() => setStatus(o, next)}
                      className="px-4 py-2 rounded-lg bg-terracotta text-white font-bold text-xs hover:bg-terracotta-deep transition-colors inline-flex items-center gap-1.5"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      {ORDER_STATUS_LABEL[next]}
                    </button>
                  )}
                  {o.status === "new" && (
                    <button
                      onClick={() => sendToKitchen(o)}
                      className="px-4 py-2 rounded-lg border border-terracotta/30 bg-terracotta-tint text-terracotta-deep font-bold text-xs hover:bg-terracotta/15 transition-colors inline-flex items-center gap-1.5"
                    >
                      <ChefHat className="w-3.5 h-3.5" />
                      Envoyer en cuisine
                    </button>
                  )}
                  {o.status === "ready" && (
                    <button
                      onClick={() => setStatus(o, "served")}
                      className="px-4 py-2 rounded-lg bg-emerald text-white font-bold text-xs hover:bg-emerald-deep transition-colors inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Marquer servi
                    </button>
                  )}
                  {o.status === "served" && o.payment_status !== "paid" && !paymentByOrder[o.id] && (
                    <button
                      onClick={() => (staff ? confirmPayment(o.id) : setPaymentModalOrder(o))}
                      className="px-4 py-2 rounded-lg border border-emerald/30 bg-emerald-tint text-emerald-deep font-bold text-xs hover:bg-emerald/15 transition-colors inline-flex items-center gap-1.5"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      {staff ? "Encaisser (paiement reçu)" : "Générer code paiement"}
                    </button>
                  )}
                  {paymentByOrder[o.id]?.status === "pending" && (
                    <span className="px-3 py-2 rounded-lg border border-amber-brand/40 bg-amber-tint text-amber-deep font-bold text-xs inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      En attente du client
                    </span>
                  )}
                  {paymentByOrder[o.id]?.status === "claimed" && (
                    <button
                      onClick={() => confirmPayment(o.id)}
                      className="px-4 py-2 rounded-lg bg-amber-brand text-charcoal font-bold text-xs hover:bg-amber-brand/90 transition-colors inline-flex items-center gap-1.5"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      Valider le paiement client
                    </button>
                  )}
                  {o.status !== "cancelled" && o.status !== "paid" && (
                    <button
                      onClick={() => setStatus(o, "cancelled")}
                      className="px-4 py-2 rounded-lg border border-destructive/30 text-destructive font-bold text-xs hover:bg-destructive/10 transition-colors"
                    >
                      Annuler
                    </button>
                  )}
                  <button
                    onClick={() => printOrder(o)}
                    className="px-4 py-2 rounded-lg border border-border text-muted-foreground font-bold text-xs hover:text-terracotta hover:border-terracotta/30 transition-colors flex items-center gap-1.5"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Imprimer le ticket
                  </button>
                  {!staff && (
                  <button
                    onClick={() => deleteOrder(o)}
                    className="px-4 py-2 rounded-lg border border-destructive/20 text-destructive/80 font-bold text-xs hover:bg-destructive/10 hover:border-destructive/40 hover:text-destructive transition-colors flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Supprimer
                  </button>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>

      {ticketOrder && <KitchenTicket order={ticketOrder} restaurantName={r?.name ?? ""} />}

      {paymentModalOrder && (
        <PaymentCodeModal
          order={paymentModalOrder}
          onClose={async () => {
            const closedOrderId = paymentModalOrder?.id;
            setPaymentModalOrder(null);
            if (!closedOrderId || !r) return;

            const { data: freshOrder } = await supabase
              .from("orders" as never)
              .select("payment_status")
              .eq("id", closedOrderId)
              .maybeSingle();
            if (freshOrder) {
              setOrders((prev) =>
                prev.map((o) =>
                  o.id === closedOrderId
                    ? { ...o, payment_status: (freshOrder as any).payment_status }
                    : o,
                ),
              );
            }

            const { data: pending } = await supabase
              .from("payment_codes" as never)
              .select("order_id, code, method, amount, status")
              .eq("order_id", closedOrderId)
              .in("status", ["pending", "claimed"])
              .maybeSingle();
            if (pending) {
              setPaymentByOrder((prev) => ({ ...prev, [closedOrderId]: pending as any }));
            }
          }}
        />
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold disabled:opacity-30 hover:bg-surface-warm transition-colors"
          >
            ← Précédent
          </button>
          <span className="text-xs text-muted-foreground">
            Page {page} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold disabled:opacity-30 hover:bg-surface-warm transition-colors"
          >
            Suivant →
          </button>
        </div>
      )}
    </div>
  );
}
