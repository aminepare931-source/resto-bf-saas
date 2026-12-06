import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  CalendarClock,
  Download,
  FileText,
  Paperclip,
  Pencil,
  Plus,
  Printer,
  Repeat,
  Scale,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMyRestaurant } from "@/hooks/use-my-restaurant";
import { formatCurrency } from "@/types";
import { deleteRestaurantFile, signedUrl, uploadRestaurantFile } from "@/lib/storage";
import { Delta, Donut, FlowChart, Sparkline, type Day } from "@/components/compta/charts";

export const Route = createFileRoute("/_authenticated/dashboard/comptabilite")({
  head: () => ({ meta: [{ title: "Comptabilité — RestoBF" }] }),
  component: ComptabilitePage,
});

type Kind = "income" | "expense";
type Entry = {
  id: string;
  kind: Kind;
  category: string;
  label: string;
  amount: number;
  entry_date: string;
  receipt_path: string | null;
  payment_method: string | null;
  note: string | null;
  recurring_id: string | null;
};
type Recurring = {
  id: string;
  category: string;
  label: string;
  amount: number;
  day_of_month: number;
  active: boolean;
};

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
const PAY: Record<string, string> = {
  cash: "Espèces",
  mobile_money: "Mobile money",
  bank: "Banque",
  other: "Autre",
};
const PAGE = 20;

const iso = (d: Date) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const addDays = (s: string, n: number) => {
  const d = new Date(`${s}T00:00:00`);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const diffDays = (a: string, b: string) =>
  Math.round(
    (new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / 86400000,
  ) + 1;

type Preset = "7d" | "month" | "last" | "quarter" | "year" | "custom";
const PRESETS: [Preset, string][] = [
  ["7d", "7 jours"],
  ["month", "Ce mois"],
  ["last", "Mois dernier"],
  ["quarter", "Trimestre"],
  ["year", "Année"],
  ["custom", "Libre"],
];

function rangeOf(p: Preset, from: string, to: string): [string, string] {
  const now = new Date();
  const today = iso(now);
  if (p === "7d") return [addDays(today, -6), today];
  if (p === "month") return [iso(new Date(now.getFullYear(), now.getMonth(), 1)), today];
  if (p === "last")
    return [
      iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      iso(new Date(now.getFullYear(), now.getMonth(), 0)),
    ];
  if (p === "quarter")
    return [iso(new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)), today];
  if (p === "year") return [`${now.getFullYear()}-01-01`, today];
  return [from, to];
}

const sum = (days: Day[], f: (d: Day) => number) => days.reduce((a, d) => a + f(d), 0);
const emptyForm = {
  kind: "expense" as Kind,
  category: EXPENSE_CATS[0],
  label: "",
  amount: "",
  date: iso(new Date()),
  pay: "cash",
  note: "",
};

function ComptabilitePage() {
  const { restaurant: r } = useMyRestaurant();
  const [preset, setPreset] = useState<Preset>("month");
  const [from, setFrom] = useState(
    iso(new Date(new Date().getFullYear(), new Date().getMonth(), 1)),
  );
  const [to, setTo] = useState(iso(new Date()));
  const [days, setDays] = useState<Day[]>([]);
  const [prev, setPrev] = useState<Day[]>([]);
  const [cats, setCats] = useState<[string, number][]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [fKind, setFKind] = useState<"all" | Kind>("all");
  const [fCat, setFCat] = useState("all");
  const [rec, setRec] = useState<Recurring[]>([]);
  const [editing, setEditing] = useState<{ id?: string; receipt?: string | null } | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [recForm, setRecForm] = useState({
    category: EXPENSE_CATS[2],
    label: "",
    amount: "",
    day: "1",
  });
  const [showRec, setShowRec] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [start, end] = rangeOf(preset, from, to);
  const len = Math.max(1, Math.min(800, diffDays(start, end)));
  const pEnd = addDays(start, -1);
  const pStart = addDays(pEnd, -(len - 1));

  const loadStats = useCallback(async () => {
    if (!r) return;
    const [a, b, c] = await Promise.all([
      supabase.rpc(
        "accounting_daily" as never,
        { p_restaurant: r.id, p_from: start, p_to: end } as never,
      ),
      supabase.rpc(
        "accounting_daily" as never,
        { p_restaurant: r.id, p_from: pStart, p_to: pEnd } as never,
      ),
      supabase
        .from("accounting_entries" as never)
        .select("category, amount")
        .eq("restaurant_id", r.id)
        .eq("kind", "expense")
        .gte("entry_date", start)
        .lte("entry_date", end)
        .limit(5000),
    ]);
    if (a.error)
      toast.error("Calcul impossible. La migration « compta_blog_pro » est-elle lancée ?");
    const norm = (rows: unknown): Day[] =>
      ((rows as Day[]) ?? []).map((d) => ({
        day: String(d.day),
        sales: Number(d.sales),
        orders: Number(d.orders),
        other_income: Number(d.other_income),
        expenses: Number(d.expenses),
      }));
    setDays(norm(a.data));
    setPrev(norm(b.data));
    const m = new Map<string, number>();
    for (const x of (c.data as unknown as { category: string; amount: number }[]) ?? [])
      m.set(x.category, (m.get(x.category) ?? 0) + Number(x.amount));
    setCats([...m.entries()].sort((x, y) => y[1] - x[1]));
  }, [r?.id, start, end, pStart, pEnd]);

  const loadList = useCallback(async () => {
    if (!r) return;
    let qb = supabase
      .from("accounting_entries" as never)
      .select(
        "id, kind, category, label, amount, entry_date, receipt_path, payment_method, note, recurring_id",
        { count: "exact" },
      )
      .eq("restaurant_id", r.id)
      .gte("entry_date", start)
      .lte("entry_date", end);
    if (fKind !== "all") qb = qb.eq("kind", fKind);
    if (fCat !== "all") qb = qb.eq("category", fCat);
    if (q.trim()) qb = qb.ilike("label", `%${q.trim().replace(/[%,]/g, " ")}%`);
    const { data, count } = await qb
      .order("entry_date", { ascending: false })
      .order("created_at", { ascending: false })
      .range(page * PAGE, page * PAGE + PAGE - 1);
    setEntries((data as unknown as Entry[]) ?? []);
    setTotal(count ?? 0);
  }, [r?.id, start, end, fKind, fCat, q, page]);

  const loadRec = useCallback(async () => {
    if (!r) return;
    const { data } = await supabase
      .from("recurring_charges" as never)
      .select("id, category, label, amount, day_of_month, active")
      .eq("restaurant_id", r.id)
      .order("created_at");
    setRec((data as unknown as Recurring[]) ?? []);
  }, [r?.id]);

  useEffect(() => {
    setLoading(true);
    loadStats().finally(() => setLoading(false));
  }, [loadStats]);
  useEffect(() => {
    const t = setTimeout(loadList, q ? 250 : 0);
    return () => clearTimeout(t);
  }, [loadList]);
  useEffect(() => {
    loadRec();
  }, [loadRec]);
  useEffect(() => setPage(0), [start, end, fKind, fCat, q]);

  const sales = sum(days, (d) => d.sales);
  const orders = sum(days, (d) => d.orders);
  const other = sum(days, (d) => d.other_income);
  const income = sales + other;
  const expenses = sum(days, (d) => d.expenses);
  const result = income - expenses;
  const pIncome = sum(prev, (d) => d.sales + d.other_income);
  const pExpenses = sum(prev, (d) => d.expenses);
  const pResult = pIncome - pExpenses;

  const best = useMemo(
    () =>
      days.reduce<Day | null>(
        (b, d) => (!b || d.sales + d.other_income > b.sales + b.other_income ? d : b),
        null,
      ),
    [days],
  );
  const cumulative = useMemo(() => {
    let a = 0;
    return days.map((d) => (a += d.sales + d.other_income - d.expenses));
  }, [days]);
  const today = iso(new Date());
  const elapsed = today >= start && today <= end ? diffDays(start, today) : 0;
  const projection = elapsed > 0 && elapsed < len ? Math.round((result / elapsed) * len) : null;

  const openNew = (kind: Kind) => {
    setForm({
      ...emptyForm,
      kind,
      category: kind === "expense" ? EXPENSE_CATS[0] : INCOME_CATS[0],
    });
    setFile(null);
    setEditing({});
  };
  const openEdit = (e: Entry) => {
    setForm({
      kind: e.kind,
      category: e.category,
      label: e.label,
      amount: String(Math.round(e.amount)),
      date: e.entry_date,
      pay: e.payment_method ?? "cash",
      note: e.note ?? "",
    });
    setFile(null);
    setEditing({ id: e.id, receipt: e.receipt_path });
  };

  const save = async () => {
    if (!r || !editing) return;
    const amount = Math.round(Number(form.amount));
    if (!form.label.trim() || !(amount > 0)) return toast.error("Libellé et montant requis");
    if (file && (file.size > 6 * 1024 * 1024 || !/^image\//.test(file.type)))
      return toast.error("Justificatif : image de 6 Mo maximum");
    setSaving(true);
    try {
      let receipt = editing.receipt ?? null;
      if (file) {
        const path = await uploadRestaurantFile(r.id, file);
        if (receipt) await deleteRestaurantFile(receipt).catch(() => undefined);
        receipt = path;
      }
      const payload = {
        restaurant_id: r.id,
        kind: form.kind,
        category: form.category,
        label: form.label.trim().slice(0, 200),
        amount,
        entry_date: form.date,
        payment_method: form.pay,
        note: form.note.trim().slice(0, 500) || null,
        receipt_path: receipt,
      };
      const { error } = editing.id
        ? await supabase
            .from("accounting_entries" as never)
            .update(payload as never)
            .eq("id", editing.id)
        : await supabase.from("accounting_entries" as never).insert(payload as never);
      if (error) throw error;
      toast.success("Enregistré");
      setEditing(null);
      await Promise.all([loadStats(), loadList()]);
    } catch {
      toast.error("Enregistrement impossible");
    }
    setSaving(false);
  };

  const remove = async (e: Entry) => {
    if (!confirm("Supprimer cette écriture ?")) return;
    const { error } = await supabase
      .from("accounting_entries" as never)
      .delete()
      .eq("id", e.id);
    if (error) return toast.error("Suppression impossible");
    if (e.receipt_path) deleteRestaurantFile(e.receipt_path).catch(() => undefined);
    await Promise.all([loadStats(), loadList()]);
  };

  const openReceipt = async (p: string) => {
    const u = await signedUrl(p);
    if (u) window.open(u, "_blank", "noopener,noreferrer");
    else toast.error("Justificatif introuvable");
  };

  const addRecurring = async () => {
    if (!r) return;
    const amount = Math.round(Number(recForm.amount));
    if (!recForm.label.trim() || !(amount > 0)) return toast.error("Libellé et montant requis");
    const { error } = await supabase
      .from("recurring_charges" as never)
      .insert({
        restaurant_id: r.id,
        category: recForm.category,
        label: recForm.label.trim().slice(0, 200),
        amount,
        day_of_month: Math.min(28, Math.max(1, Number(recForm.day) || 1)),
      } as never);
    if (error) return toast.error("Ajout impossible");
    setRecForm({ ...recForm, label: "", amount: "" });
    loadRec();
  };
  const toggleRec = async (c: Recurring) => {
    await supabase
      .from("recurring_charges" as never)
      .update({ active: !c.active } as never)
      .eq("id", c.id);
    loadRec();
  };
  const delRec = async (c: Recurring) => {
    if (!confirm(`Supprimer la charge « ${c.label} » ? Les écritures déjà créées restent.`)) return;
    await supabase
      .from("recurring_charges" as never)
      .delete()
      .eq("id", c.id);
    loadRec();
  };
  const applyRecurring = async () => {
    if (!r) return;
    const now = new Date();
    let created = 0;
    for (const c of rec.filter((x) => x.active)) {
      const date = iso(new Date(now.getFullYear(), now.getMonth(), c.day_of_month));
      const { error } = await supabase
        .from("accounting_entries" as never)
        .insert({
          restaurant_id: r.id,
          kind: "expense",
          category: c.category,
          label: c.label,
          amount: c.amount,
          entry_date: date,
          payment_method: "cash",
          recurring_id: c.id,
        } as never);
      if (!error) created++;
    }
    toast.success(
      created ? `${created} charge(s) ajoutée(s) pour ce mois` : "Déjà appliquées pour ce mois",
    );
    await Promise.all([loadStats(), loadList()]);
  };

  const fetchAll = async () => {
    if (!r) return [] as Entry[];
    const { data } = await supabase
      .from("accounting_entries" as never)
      .select(
        "id, kind, category, label, amount, entry_date, payment_method, note, receipt_path, recurring_id",
      )
      .eq("restaurant_id", r.id)
      .gte("entry_date", start)
      .lte("entry_date", end)
      .order("entry_date")
      .limit(5000);
    return (data as unknown as Entry[]) ?? [];
  };

  const exportCsv = async () => {
    const all = await fetchAll();
    const rows: string[][] = [
      ["Date", "Type", "Catégorie", "Libellé", "Paiement", "Montant (FCFA)"],
    ];
    for (const d of days)
      if (d.sales > 0)
        rows.push([
          d.day,
          "Entrée",
          "Ventes",
          `${d.orders} commande(s)`,
          "",
          String(Math.round(d.sales)),
        ]);
    for (const x of all)
      rows.push([
        x.entry_date,
        x.kind === "income" ? "Entrée" : "Sortie",
        x.category,
        x.label,
        PAY[x.payment_method ?? ""] ?? "",
        String(Math.round(x.amount)),
      ]);
    rows.push(
      [],
      ["", "", "", "Total entrées", "", String(Math.round(income))],
      ["", "", "", "Total sorties", "", String(Math.round(expenses))],
      ["", "", "", result >= 0 ? "Bénéfice" : "Perte", "", String(Math.round(result))],
    );
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const url = URL.createObjectURL(
      new Blob(["﻿" + rows.map((x) => x.map(esc).join(";")).join("\n")], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `comptabilite-${start}-${end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printReport = async () => {
    const all = await fetchAll();
    const esc = (v: string) =>
      v.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    const f = (n: number) => Math.round(n).toLocaleString("fr-FR") + " FCFA";
    const d = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString("fr-FR");
    const catRows = cats
      .map(
        ([k, v]) =>
          `<tr><td>${esc(k)}</td><td class=r>${f(v)}</td><td class=r>${Math.round((v / (expenses || 1)) * 100)} %</td></tr>`,
      )
      .join("");
    const rowsHtml = all
      .map(
        (x) =>
          `<tr><td>${d(x.entry_date)}</td><td>${esc(x.category)}</td><td>${esc(x.label)}</td><td class=r>${x.kind === "income" ? "+" : "-"} ${f(x.amount)}</td></tr>`,
      )
      .join("");
    const w = window.open("", "_blank");
    if (!w) return toast.error("Autorisez les fenêtres pour imprimer");
    w.document.write(
      `<!doctype html><meta charset=utf-8><title>Rapport ${start} ${end}</title><style>body{font:14px system-ui;margin:32px;color:#111}h1{margin:0}h2{margin:28px 0 8px;font-size:16px}table{border-collapse:collapse;width:100%}td,th{padding:6px 8px;border-bottom:1px solid #ddd;text-align:left}.r{text-align:right}.k{display:flex;gap:16px;margin:16px 0}.k div{flex:1;border:1px solid #ccc;border-radius:8px;padding:12px}.k b{display:block;font-size:20px}</style><h1>${esc(r?.name ?? "")}</h1><p>Rapport financier du ${d(start)} au ${d(end)}</p><div class=k><div>Entrées<b>${f(income)}</b></div><div>Sorties<b>${f(expenses)}</b></div><div>${result >= 0 ? "Bénéfice" : "Perte"}<b>${f(Math.abs(result))}</b></div></div><p>Ventes : ${f(sales)} (${orders} commandes) · Autres entrées : ${f(other)}</p><h2>Dépenses par catégorie</h2><table>${catRows || "<tr><td>Aucune dépense</td></tr>"}</table><h2>Écritures manuelles</h2><table>${rowsHtml || "<tr><td>Aucune écriture</td></tr>"}</table><script>onload=()=>print()<\/script>`,
    );
    w.document.close();
  };

  const inp = "w-full px-3 py-2 rounded-lg border border-border bg-background text-sm";
  const pages = Math.max(1, Math.ceil(total / PAGE));

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-terracotta font-bold mb-2">
            Comptabilité
          </p>
          <h1 className="text-3xl font-black">Entrées, sorties et résultat</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={printReport}
            className="px-3 py-2 rounded-lg border border-border text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" /> Rapport
          </button>
          <button
            onClick={exportCsv}
            className="px-3 py-2 rounded-lg border border-border text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> CSV
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-6">
        {PRESETS.map(([k, l]) => (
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
            <input
              type="date"
              value={from}
              max={to}
              onChange={(e) => setFrom(e.target.value)}
              className="px-2 py-1.5 rounded-lg border border-border bg-background text-sm"
            />
            <span className="text-sm">au</span>
            <input
              type="date"
              value={to}
              min={from}
              onChange={(e) => setTo(e.target.value)}
              className="px-2 py-1.5 rounded-lg border border-border bg-background text-sm"
            />
          </>
        )}
        <span className="text-xs opacity-60 ml-auto">
          {len} jour{len > 1 ? "s" : ""}
        </span>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-4">
        <div className="p-5 rounded-xl border border-border bg-card">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-500" /> Entrées
          </p>
          <p className="text-2xl font-black mt-1">{loading ? "…" : formatCurrency(income)}</p>
          <Delta now={income} before={pIncome} />
          <p className="text-xs text-muted-foreground mt-1">
            Ventes {formatCurrency(sales)} · {orders} commande{orders > 1 ? "s" : ""}
          </p>
        </div>
        <div className="p-5 rounded-xl border border-border bg-card">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <TrendingDown className="w-4 h-4 text-red-500" /> Sorties
          </p>
          <p className="text-2xl font-black mt-1">{loading ? "…" : formatCurrency(expenses)}</p>
          <Delta now={expenses} before={pExpenses} invert />
          <p className="text-xs text-muted-foreground mt-1">
            {income > 0 ? `${Math.round((expenses / income) * 100)} % des entrées` : "—"}
          </p>
        </div>
        <div
          className={`p-5 rounded-xl border ${result >= 0 ? "border-emerald-500/40 bg-emerald-500/5" : "border-red-500/40 bg-red-500/5"}`}
        >
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Scale className="w-4 h-4" /> {result >= 0 ? "Bénéfice" : "Perte"}
          </p>
          <p
            className={`text-2xl font-black mt-1 ${result >= 0 ? "text-emerald-600" : "text-red-600"}`}
          >
            {loading ? "…" : formatCurrency(Math.abs(result))}
          </p>
          <Delta now={result} before={pResult} />
          <Sparkline values={cumulative} color={result >= 0 ? "#10b981" : "#ef4444"} />
        </div>
      </div>

      <div className="grid sm:grid-cols-4 gap-3 mb-6 text-sm">
        {[
          ["Marge", income > 0 ? `${Math.round((result / income) * 100)} %` : "—"],
          ["Moyenne par jour", formatCurrency(income / len)],
          [
            "Meilleur jour",
            best && best.sales + best.other_income > 0
              ? `${new Date(`${best.day}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} · ${formatCurrency(best.sales + best.other_income)}`
              : "—",
          ],
          [
            projection != null ? "Projection fin de période" : "Panier moyen",
            projection != null
              ? `${projection >= 0 ? "+" : "-"}${formatCurrency(Math.abs(projection))}`
              : orders
                ? formatCurrency(sales / orders)
                : "—",
          ],
        ].map(([k, v]) => (
          <div key={k} className="px-4 py-3 rounded-xl border border-border bg-card">
            <p className="text-xs text-muted-foreground">{k}</p>
            <p className="font-bold mt-0.5">{v}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-5 gap-4 mb-8">
        <div className="lg:col-span-3 p-5 rounded-xl border border-border bg-card">
          <h2 className="font-bold mb-3">Flux de trésorerie</h2>
          {days.length ? (
            <FlowChart days={days} />
          ) : (
            <p className="text-sm text-muted-foreground">Aucune donnée.</p>
          )}
        </div>
        <div className="lg:col-span-2 p-5 rounded-xl border border-border bg-card">
          <h2 className="font-bold mb-3">Où part l'argent</h2>
          {cats.length ? (
            <Donut data={cats} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Aucune dépense sur la période. Ajoutez vos achats et charges pour voir le détail.
            </p>
          )}
        </div>
      </div>

      <div className="mb-8 p-5 rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold inline-flex items-center gap-2">
            <Repeat className="w-4 h-4" /> Charges fixes mensuelles
          </h2>
          <div className="flex gap-2">
            {rec.some((c) => c.active) && (
              <button
                onClick={applyRecurring}
                className="px-3 py-1.5 rounded-lg bg-terracotta text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <CalendarClock className="w-3.5 h-3.5" /> Appliquer pour ce mois
              </button>
            )}
            <button
              onClick={() => setShowRec(!showRec)}
              className="px-3 py-1.5 rounded-lg border border-border text-xs font-bold"
            >
              {showRec ? "Fermer" : "Gérer"}
            </button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Loyer, salaires, abonnements : saisissez-les une fois, puis appliquez-les chaque mois en
          un clic (jamais en double).
        </p>
        {rec.length > 0 && (
          <ul className="mt-3 divide-y divide-border text-sm">
            {rec.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                <span className={c.active ? "" : "opacity-50 line-through"}>
                  {c.label}{" "}
                  <span className="opacity-60">
                    · {c.category} · le {c.day_of_month}
                  </span>
                </span>
                <span className="flex items-center gap-2 shrink-0">
                  <b>{formatCurrency(Number(c.amount))}</b>
                  {showRec && (
                    <>
                      <button onClick={() => toggleRec(c)} className="text-xs underline">
                        {c.active ? "Pause" : "Activer"}
                      </button>
                      <button
                        onClick={() => delRec(c)}
                        aria-label="Supprimer"
                        className="p-1 text-muted-foreground"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        {showRec && (
          <div className="mt-3 grid sm:grid-cols-5 gap-2">
            <select
              className={inp}
              value={recForm.category}
              onChange={(e) => setRecForm({ ...recForm, category: e.target.value })}
            >
              {EXPENSE_CATS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input
              className={`${inp} sm:col-span-2`}
              placeholder="Libellé (ex. Loyer du local)"
              value={recForm.label}
              onChange={(e) => setRecForm({ ...recForm, label: e.target.value })}
              maxLength={200}
            />
            <input
              className={inp}
              inputMode="numeric"
              placeholder="Montant"
              value={recForm.amount}
              onChange={(e) =>
                setRecForm({ ...recForm, amount: e.target.value.replace(/\D/g, "") })
              }
            />
            <div className="flex gap-2">
              <input
                className={inp}
                inputMode="numeric"
                placeholder="Jour"
                title="Jour du mois (1 à 28)"
                value={recForm.day}
                onChange={(e) =>
                  setRecForm({ ...recForm, day: e.target.value.replace(/\D/g, "").slice(0, 2) })
                }
              />
              <button
                onClick={addRecurring}
                className="px-3 rounded-lg bg-terracotta text-white"
                aria-label="Ajouter"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        <h2 className="font-bold mr-auto">Écritures</h2>
        <button
          onClick={() => openNew("expense")}
          className="px-4 py-2 rounded-lg bg-terracotta text-white text-sm font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Dépense
        </button>
        <button
          onClick={() => openNew("income")}
          className="px-4 py-2 rounded-lg border border-border text-sm font-bold inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Entrée
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-3">
        <div className="relative flex-1 min-w-[160px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 opacity-50" />
          <input
            className={`${inp} pl-9`}
            placeholder="Rechercher"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          className={`${inp} w-auto`}
          value={fKind}
          onChange={(e) => setFKind(e.target.value as "all" | Kind)}
        >
          <option value="all">Tout</option>
          <option value="expense">Sorties</option>
          <option value="income">Entrées</option>
        </select>
        <select className={`${inp} w-auto`} value={fCat} onChange={(e) => setFCat(e.target.value)}>
          <option value="all">Toutes catégories</option>
          {[...new Set([...EXPENSE_CATS, ...INCOME_CATS])].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </div>

      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground py-6">
          Aucune écriture. Les ventes sont déjà comptées automatiquement.
        </p>
      ) : (
        <div className="rounded-xl border border-border divide-y divide-border">
          {entries.map((x) => (
            <div key={x.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium truncate flex items-center gap-1.5">
                  {x.recurring_id && <Repeat className="w-3.5 h-3.5 opacity-50 shrink-0" />}
                  {x.label}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(`${x.entry_date}T00:00:00`).toLocaleDateString("fr-FR")} · {x.category}
                  {x.payment_method ? ` · ${PAY[x.payment_method]}` : ""}
                  {x.note ? ` · ${x.note}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span
                  className={`font-bold mr-2 ${x.kind === "income" ? "text-emerald-600" : "text-red-600"}`}
                >
                  {x.kind === "income" ? "+" : "-"} {formatCurrency(Number(x.amount))}
                </span>
                {x.receipt_path && (
                  <button
                    onClick={() => openReceipt(x.receipt_path!)}
                    aria-label="Voir le justificatif"
                    className="p-1.5 rounded-md hover:bg-accent"
                  >
                    <FileText className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => openEdit(x)}
                  aria-label="Modifier"
                  className="p-1.5 rounded-md hover:bg-accent"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  onClick={() => remove(x)}
                  aria-label="Supprimer"
                  className="p-1.5 rounded-md hover:bg-accent text-muted-foreground"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 mt-4 text-sm">
          <button
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
            className="px-3 py-1.5 rounded-lg border border-border disabled:opacity-40"
          >
            Précédent
          </button>
          <span>
            {page + 1} / {pages}
          </span>
          <button
            disabled={page + 1 >= pages}
            onClick={() => setPage(page + 1)}
            className="px-3 py-1.5 rounded-lg border border-border disabled:opacity-40"
          >
            Suivant
          </button>
        </div>
      )}

      {editing && (
        <div
          className="fixed inset-0 z-50 grid place-items-center p-4 bg-black/60"
          onClick={() => setEditing(null)}
        >
          <div
            className="w-full max-w-lg max-h-[92vh] overflow-auto rounded-2xl bg-card border border-border p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold">
                {editing.id
                  ? "Modifier"
                  : form.kind === "expense"
                    ? "Nouvelle dépense"
                    : "Nouvelle entrée"}
              </h3>
              <button onClick={() => setEditing(null)} aria-label="Fermer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <select
                className={inp}
                value={form.kind}
                onChange={(e) => {
                  const k = e.target.value as Kind;
                  setForm({
                    ...form,
                    kind: k,
                    category: k === "expense" ? EXPENSE_CATS[0] : INCOME_CATS[0],
                  });
                }}
              >
                <option value="expense">Sortie</option>
                <option value="income">Entrée</option>
              </select>
              <select
                className={inp}
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {(form.kind === "expense" ? EXPENSE_CATS : INCOME_CATS).map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <input
                className={`${inp} col-span-2`}
                placeholder="Libellé (ex. 20 kg de poulet)"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                maxLength={200}
              />
              <input
                className={inp}
                inputMode="numeric"
                placeholder="Montant (FCFA)"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value.replace(/\D/g, "") })}
              />
              <input
                type="date"
                className={inp}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
              <select
                className={inp}
                value={form.pay}
                onChange={(e) => setForm({ ...form, pay: e.target.value })}
              >
                {Object.entries(PAY).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <input
                className={inp}
                placeholder="Note (facultatif)"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                maxLength={500}
              />
            </div>
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                hidden
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              <button
                onClick={() => fileRef.current?.click()}
                className="px-3 py-2 rounded-lg border border-border text-sm inline-flex items-center gap-1.5"
              >
                <Paperclip className="w-4 h-4" />{" "}
                {file
                  ? file.name
                  : editing.receipt
                    ? "Remplacer le justificatif"
                    : "Photo du reçu / de la facture"}
              </button>
            </div>
            <div className="flex gap-2 pt-1">
              <button
                onClick={save}
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-terracotta text-white text-sm font-bold disabled:opacity-50"
              >
                {saving ? "Enregistrement..." : "Enregistrer"}
              </button>
              <button
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg border border-border text-sm"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
