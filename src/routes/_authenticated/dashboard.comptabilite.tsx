import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Download, TrendingUp, TrendingDown, Scale } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMyRestaurant } from "@/hooks/use-my-restaurant";
import { formatCurrency } from "@/types";

export const Route = createFileRoute("/_authenticated/dashboard/comptabilite")({
  head: () => ({ meta: [{ title: "Comptabilité — RestoBF" }] }),
  component: ComptabilitePage,
});

type Entry = {
  id: string;
  kind: "income" | "expense";
  category: string;
  label: string;
  amount: number;
  entry_date: string;
};
type OrderRow = { id: string; total: number; created_at: string; table_number: string | null };

const EXPENSE_CATS = [
  "Achats nourriture",
  "Boissons",
  "Salaires",
  "Loyer",
  "Eau / électricité",
  "Gaz / charbon",
  "Transport",
  "Entretien / réparations",
  "Marketing",
  "Impôts et taxes",
  "Autres",
];
const INCOME_CATS = ["Traiteur / événement", "Livraison", "Autres"];

const iso = (d: Date) => {
  const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return z.toISOString().slice(0, 10);
};
const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

type Preset = "month" | "last" | "year" | "custom";

function range(p: Preset, from: string, to: string): [string, string] {
  const now = new Date();
  if (p === "month") return [iso(monthStart(now)), iso(now)];
  if (p === "last") {
    const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const e = new Date(now.getFullYear(), now.getMonth(), 0);
    return [iso(s), iso(e)];
  }
  if (p === "year") return [`${now.getFullYear()}-01-01`, iso(now)];
  return [from, to];
}

function ComptabilitePage() {
  const { restaurant: r } = useMyRestaurant();
  const [preset, setPreset] = useState<Preset>("month");
  const [from, setFrom] = useState(iso(monthStart(new Date())));
  const [to, setTo] = useState(iso(new Date()));
  const [entries, setEntries] = useState<Entry[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState<"income" | "expense" | null>(null);
  const [form, setForm] = useState({
    category: EXPENSE_CATS[0],
    label: "",
    amount: "",
    date: iso(new Date()),
  });
  const [saving, setSaving] = useState(false);

  const [start, end] = range(preset, from, to);

  const load = async () => {
    if (!r) return;
    setLoading(true);
    const endNext = new Date(`${end}T00:00:00`);
    endNext.setDate(endNext.getDate() + 1);
    const [e, o] = await Promise.all([
      supabase
        .from("accounting_entries" as never)
        .select("id, kind, category, label, amount, entry_date")
        .eq("restaurant_id", r.id)
        .gte("entry_date", start)
        .lte("entry_date", end)
        .order("entry_date", { ascending: false }),
      supabase
        .from("orders" as never)
        .select("id, total, created_at, table_number")
        .eq("restaurant_id", r.id)
        .in("status", ["served", "paid"])
        .gte("created_at", new Date(`${start}T00:00:00`).toISOString())
        .lt("created_at", endNext.toISOString())
        .order("created_at", { ascending: false }),
    ]);
    if (e.error || o.error) toast.error("Chargement impossible. La migration est-elle lancée ?");
    setEntries(((e.data as unknown) as Entry[]) ?? []);
    setOrders(((o.data as unknown) as OrderRow[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [r?.id, start, end]);

  const sales = useMemo(() => orders.reduce((a, o) => a + Number(o.total || 0), 0), [orders]);
  const otherIncome = useMemo(
    () => entries.filter((x) => x.kind === "income").reduce((a, x) => a + Number(x.amount), 0),
    [entries],
  );
  const expenses = useMemo(
    () => entries.filter((x) => x.kind === "expense").reduce((a, x) => a + Number(x.amount), 0),
    [entries],
  );
  const income = sales + otherIncome;
  const result = income - expenses;

  const byCat = useMemo(() => {
    const m = new Map<string, number>();
    for (const x of entries.filter((x) => x.kind === "expense"))
      m.set(x.category, (m.get(x.category) ?? 0) + Number(x.amount));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [entries]);

  const open = (kind: "income" | "expense") => {
    setForm({
      category: kind === "expense" ? EXPENSE_CATS[0] : INCOME_CATS[0],
      label: "",
      amount: "",
      date: iso(new Date()),
    });
    setShowForm(kind);
  };

  const save = async () => {
    if (!r || !showForm) return;
    const amount = Math.round(Number(form.amount));
    if (!form.label.trim() || !(amount > 0)) {
      toast.error("Libellé et montant requis");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("accounting_entries" as never).insert({
      restaurant_id: r.id,
      kind: showForm,
      category: form.category,
      label: form.label.trim().slice(0, 200),
      amount,
      entry_date: form.date,
    } as never);
    setSaving(false);
    if (error) {
      toast.error("Enregistrement impossible");
      return;
    }
    toast.success("Enregistré");
    setShowForm(null);
    load();
  };

  const remove = async (id: string) => {
    if (!confirm("Supprimer cette écriture ?")) return;
    const { error } = await supabase.from("accounting_entries" as never).delete().eq("id", id);
    if (error) toast.error("Suppression impossible");
    else setEntries((p) => p.filter((x) => x.id !== id));
  };

  const exportCsv = () => {
    const rows: string[][] = [["Date", "Type", "Catégorie", "Libellé", "Montant"]];
    for (const o of orders)
      rows.push([
        o.created_at.slice(0, 10),
        "Entrée",
        "Ventes",
        `Commande${o.table_number ? ` table ${o.table_number}` : ""}`,
        String(Math.round(Number(o.total))),
      ]);
    for (const x of entries)
      rows.push([
        x.entry_date,
        x.kind === "income" ? "Entrée" : "Sortie",
        x.category,
        x.label,
        String(Math.round(Number(x.amount))),
      ]);
    rows.push([]);
    rows.push(["", "", "", "Total entrées", String(Math.round(income))]);
    rows.push(["", "", "", "Total sorties", String(Math.round(expenses))]);
    rows.push(["", "", "", result >= 0 ? "Bénéfice" : "Perte", String(Math.round(result))]);
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = "﻿" + rows.map((row) => row.map(esc).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `comptabilite-${start}-${end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const inp = "w-full px-3 py-2 rounded-lg border border-border bg-background text-sm";
  const manual = entries;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <p className="text-xs uppercase tracking-[0.3em] text-terracotta font-bold mb-2">Comptabilité</p>
      <h1 className="text-3xl font-black mb-1">Entrées, sorties et résultat</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Les ventes viennent automatiquement des commandes servies ou payées. Ajoutez vos dépenses
        (achats, salaires, loyer...) pour connaître votre bénéfice réel.
      </p>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        {(
          [
            ["month", "Ce mois"],
            ["last", "Mois dernier"],
            ["year", "Cette année"],
            ["custom", "Période libre"],
          ] as [Preset, string][]
        ).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setPreset(k)}
            className={`px-3 py-1.5 rounded-lg text-sm border ${preset === k ? "bg-terracotta text-white border-terracotta font-bold" : "border-border"}`}
          >
            {l}
          </button>
        ))}
        {preset === "custom" && (
          <>
            <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="px-2 py-1.5 rounded-lg border border-border bg-background text-sm" />
            <span className="text-sm">au</span>
            <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="px-2 py-1.5 rounded-lg border border-border bg-background text-sm" />
          </>
        )}
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <div className="p-5 rounded-xl border border-border bg-card">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-500" /> Entrées
          </p>
          <p className="text-2xl font-black mt-1">{formatCurrency(income)}</p>
          <p className="text-xs text-muted-foreground mt-1">
            Ventes {formatCurrency(sales)}
            {otherIncome > 0 ? ` + autres ${formatCurrency(otherIncome)}` : ""}
          </p>
        </div>
        <div className="p-5 rounded-xl border border-border bg-card">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <TrendingDown className="w-4 h-4 text-red-500" /> Sorties
          </p>
          <p className="text-2xl font-black mt-1">{formatCurrency(expenses)}</p>
          <p className="text-xs text-muted-foreground mt-1">{entries.filter((x) => x.kind === "expense").length} dépense(s)</p>
        </div>
        <div className={`p-5 rounded-xl border ${result >= 0 ? "border-emerald-500/40 bg-emerald-500/5" : "border-red-500/40 bg-red-500/5"}`}>
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Scale className="w-4 h-4" /> {result >= 0 ? "Bénéfice" : "Perte"}
          </p>
          <p className={`text-2xl font-black mt-1 ${result >= 0 ? "text-emerald-600" : "text-red-600"}`}>
            {formatCurrency(Math.abs(result))}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {income > 0 ? `Marge ${Math.round((result / income) * 100)} %` : "Aucune vente sur la période"}
          </p>
        </div>
      </div>

      {byCat.length > 0 && (
        <div className="mb-8 p-5 rounded-xl border border-border bg-card">
          <h2 className="font-bold mb-3">Où part l'argent</h2>
          <div className="space-y-2">
            {byCat.map(([cat, v]) => (
              <div key={cat}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{cat}</span>
                  <span className="font-medium">
                    {formatCurrency(v)} · {Math.round((v / expenses) * 100)} %
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-terracotta" style={{ width: `${(v / expenses) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-4">
        <button onClick={() => open("expense")} className="px-4 py-2 rounded-lg bg-terracotta text-white text-sm font-bold inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Ajouter une dépense
        </button>
        <button onClick={() => open("income")} className="px-4 py-2 rounded-lg border border-border text-sm font-bold inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> Ajouter une entrée
        </button>
        <button onClick={exportCsv} className="px-4 py-2 rounded-lg border border-border text-sm font-bold inline-flex items-center gap-1.5 ml-auto">
          <Download className="w-4 h-4" /> Exporter (CSV)
        </button>
      </div>

      {showForm && (
        <div className="mb-6 p-5 rounded-xl border border-border bg-card grid sm:grid-cols-2 gap-3">
          <h3 className="sm:col-span-2 font-bold">
            {showForm === "expense" ? "Nouvelle dépense" : "Nouvelle entrée (hors commandes)"}
          </h3>
          <select className={inp} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            {(showForm === "expense" ? EXPENSE_CATS : INCOME_CATS).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input type="date" className={inp} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          <input className={inp} placeholder="Libellé (ex. 20 kg de poulet)" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} maxLength={200} />
          <input className={inp} inputMode="numeric" placeholder="Montant (FCFA)" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/[^0-9]/g, "") })} />
          <div className="sm:col-span-2 flex gap-2">
            <button onClick={save} disabled={saving} className="px-4 py-2 rounded-lg bg-terracotta text-white text-sm font-bold disabled:opacity-50">
              {saving ? "Enregistrement..." : "Enregistrer"}
            </button>
            <button onClick={() => setShowForm(null)} className="px-4 py-2 rounded-lg border border-border text-sm">
              Annuler
            </button>
          </div>
        </div>
      )}

      <h2 className="font-bold mb-3">Écritures de la période</h2>
      {loading ? (
        <p className="text-sm text-muted-foreground">Chargement...</p>
      ) : manual.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Aucune écriture manuelle. Les ventes ({orders.length} commande{orders.length > 1 ? "s" : ""}) sont déjà comptées.
        </p>
      ) : (
        <div className="rounded-xl border border-border divide-y divide-border">
          {manual.map((x) => (
            <div key={x.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium truncate">{x.label}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(`${x.entry_date}T00:00:00`).toLocaleDateString("fr-FR")} · {x.category}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className={`font-bold ${x.kind === "income" ? "text-emerald-600" : "text-red-600"}`}>
                  {x.kind === "income" ? "+" : "-"} {formatCurrency(Number(x.amount))}
                </span>
                <button onClick={() => remove(x.id)} aria-label="Supprimer" className="p-1.5 rounded-md hover:bg-accent text-muted-foreground">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
