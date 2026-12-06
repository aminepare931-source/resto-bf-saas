import { useMemo, useState } from "react";

export type Day = {
  day: string;
  sales: number;
  orders: number;
  other_income: number;
  expenses: number;
};

const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR");
const short = (n: number) => {
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(".0", "")} M`;
  if (a >= 1000) return `${Math.round(n / 1000)} k`;
  return String(Math.round(n));
};

export type Bucket = { label: string; income: number; expense: number; profit: number };

/** Regroupe les jours : jour (<= 31), semaine (<= 93), mois (au-delà). */
export function bucketize(days: Day[]): { buckets: Bucket[]; unit: string } {
  const n = days.length;
  const unit = n <= 31 ? "jour" : n <= 93 ? "semaine" : "mois";
  const map = new Map<string, Bucket>();
  const order: string[] = [];
  for (const d of days) {
    const dt = new Date(`${d.day}T00:00:00`);
    let key: string;
    let label: string;
    if (unit === "jour") {
      key = d.day;
      label = String(dt.getDate());
    } else if (unit === "semaine") {
      const m = new Date(dt);
      m.setDate(dt.getDate() - ((dt.getDay() + 6) % 7));
      key = m.toISOString().slice(0, 10);
      label = `${m.getDate()}/${m.getMonth() + 1}`;
    } else {
      key = d.day.slice(0, 7);
      label = dt.toLocaleDateString("fr-FR", { month: "short" });
    }
    if (!map.has(key)) {
      map.set(key, { label, income: 0, expense: 0, profit: 0 });
      order.push(key);
    }
    const b = map.get(key)!;
    b.income += d.sales + d.other_income;
    b.expense += d.expenses;
    b.profit = b.income - b.expense;
  }
  return { buckets: order.map((k) => map.get(k)!), unit };
}

/** Barres entrées (vert) / sorties (rouge) + courbe du résultat cumulé. Responsive, sans dépendance. */
export function FlowChart({ days }: { days: Day[] }) {
  const { buckets, unit } = useMemo(() => bucketize(days), [days]);
  const [hover, setHover] = useState<number | null>(null);
  const W = 720;
  const H = 240;
  const pad = { l: 44, r: 10, t: 14, b: 26 };
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;

  const cum: number[] = [];
  buckets.reduce((acc, b, i) => ((cum[i] = acc + b.profit), acc + b.profit), 0);
  const maxBar = Math.max(1, ...buckets.map((b) => Math.max(b.income, b.expense)));
  const minLine = Math.min(0, ...cum);
  const maxLine = Math.max(0, ...cum);
  const top = Math.max(maxBar, maxLine, 1);
  const bottom = Math.min(0, minLine);
  const span = top - bottom || 1;
  const y = (v: number) => pad.t + ih - ((v - bottom) / span) * ih;
  const step = iw / Math.max(buckets.length, 1);
  const bw = Math.max(2, Math.min(18, step * 0.34));
  const ticks = [0, 0.5, 1].map((t) => bottom + span * t);
  const every = Math.ceil(buckets.length / 12);

  const line = cum
    .map((v, i) => `${i ? "L" : "M"}${pad.l + step * i + step / 2},${y(v)}`)
    .join(" ");
  const hb = hover != null ? buckets[hover] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        role="img"
        aria-label="Entrées, sorties et résultat cumulé"
      >
        {ticks.map((t, i) => (
          <g key={i}>
            <line
              x1={pad.l}
              x2={W - pad.r}
              y1={y(t)}
              y2={y(t)}
              stroke="currentColor"
              opacity={t === 0 ? 0.35 : 0.1}
            />
            <text
              x={pad.l - 6}
              y={y(t) + 4}
              textAnchor="end"
              fontSize="10"
              fill="currentColor"
              opacity="0.6"
            >
              {short(t)}
            </text>
          </g>
        ))}
        {buckets.map((b, i) => {
          const cx = pad.l + step * i + step / 2;
          return (
            <g
              key={i}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onTouchStart={() => setHover(i)}
            >
              <rect x={pad.l + step * i} y={pad.t} width={step} height={ih} fill="transparent" />
              <rect
                x={cx - bw - 1}
                y={y(b.income)}
                width={bw}
                height={Math.max(0, y(0) - y(b.income))}
                rx="2"
                fill="#10b981"
                opacity={hover === i ? 1 : 0.85}
              />
              <rect
                x={cx + 1}
                y={y(b.expense)}
                width={bw}
                height={Math.max(0, y(0) - y(b.expense))}
                rx="2"
                fill="#ef4444"
                opacity={hover === i ? 1 : 0.85}
              />
              {i % every === 0 && (
                <text
                  x={cx}
                  y={H - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill="currentColor"
                  opacity="0.6"
                >
                  {b.label}
                </text>
              )}
            </g>
          );
        })}
        {buckets.length > 1 && (
          <path d={line} fill="none" stroke="#f59e0b" strokeWidth="2.2" strokeLinejoin="round" />
        )}
      </svg>
      {hb && (
        <div className="absolute top-1 right-1 text-xs rounded-lg border border-border bg-card/95 px-3 py-2 shadow-lg pointer-events-none">
          <p className="font-bold mb-1">
            {unit === "jour" ? "Jour" : unit === "semaine" ? "Semaine du" : "Mois"} {hb.label}
          </p>
          <p className="text-emerald-600">Entrées {fmt(hb.income)}</p>
          <p className="text-red-600">Sorties {fmt(hb.expense)}</p>
          <p className="font-semibold">Résultat {fmt(hb.profit)}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-4 text-xs mt-1 opacity-80">
        <span className="inline-flex items-center gap-1.5">
          <i className="w-3 h-3 rounded-sm bg-emerald-500" /> Entrées
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="w-3 h-3 rounded-sm bg-red-500" /> Sorties
        </span>
        <span className="inline-flex items-center gap-1.5">
          <i className="w-4 h-0.5 bg-amber-500" /> Résultat cumulé
        </span>
      </div>
    </div>
  );
}

const PALETTE = [
  "#c2410c",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
  "#14b8a6",
  "#ef4444",
  "#84cc16",
  "#a16207",
];

export function Donut({ data }: { data: [string, number][] }) {
  const total = data.reduce((a, [, v]) => a + v, 0) || 1;
  const R = 52;
  const C = 2 * Math.PI * R;
  let off = 0;
  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <svg
        viewBox="0 0 140 140"
        className="w-40 h-40 shrink-0 -rotate-90"
        role="img"
        aria-label="Répartition des dépenses"
      >
        <circle
          cx="70"
          cy="70"
          r={R}
          fill="none"
          stroke="currentColor"
          opacity="0.08"
          strokeWidth="18"
        />
        {data.map(([k, v], i) => {
          const len = (v / total) * C;
          const el = (
            <circle
              key={k}
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke={PALETTE[i % PALETTE.length]}
              strokeWidth="18"
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-off}
            />
          );
          off += len;
          return el;
        })}
      </svg>
      <ul className="flex-1 w-full space-y-1.5 text-sm">
        {data.map(([k, v], i) => (
          <li key={k} className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 min-w-0">
              <i
                className="w-3 h-3 rounded-sm shrink-0"
                style={{ background: PALETTE[i % PALETTE.length] }}
              />
              <span className="truncate">{k}</span>
            </span>
            <span className="shrink-0 font-medium">
              {fmt(v)} <span className="opacity-60">({Math.round((v / total) * 100)} %)</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Delta({
  now,
  before,
  invert = false,
}: {
  now: number;
  before: number;
  invert?: boolean;
}) {
  if (!before) return <span className="text-xs opacity-50">Pas de période précédente</span>;
  const pct = Math.round(((now - before) / Math.abs(before)) * 100);
  const good = invert ? pct <= 0 : pct >= 0;
  return (
    <span className={`text-xs font-semibold ${good ? "text-emerald-600" : "text-red-600"}`}>
      {pct >= 0 ? "+" : ""}
      {pct} % <span className="opacity-60 font-normal">vs période précédente</span>
    </span>
  );
}

export function Sparkline({ values, color = "#10b981" }: { values: number[]; color?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * 100},${30 - ((v - min) / (max - min || 1)) * 28}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 32" className="w-full h-8" preserveAspectRatio="none" aria-hidden>
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
