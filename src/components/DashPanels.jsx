import { useStats, useChart, useCardGlow, useTraffic, useTransactions, fmtIDR } from "./use-dashboard.js";

const GLASS = {
  background: "linear-gradient(160deg, rgba(22,40,72,0.62) 0%, rgba(10,20,42,0.78) 100%)",
  backdropFilter: "blur(16px) saturate(140%)",
  WebkitBackdropFilter: "blur(16px) saturate(140%)",
};

const CARD = "relative overflow-hidden rounded-2xl border border-[rgba(120,170,235,0.14)]";

function Sparkline({ data, up }) {
  const w = 76, h = 26;
  const max = Math.max(...data), min = Math.min(...data);
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - ((v - min) / (max - min || 1)) * h;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="shrink-0">
      <polyline
        points={pts} fill="none"
        stroke={up ? "#59a7eb" : "#7a4a5c"} strokeWidth="1.6"
        strokeLinecap="round" strokeLinejoin="round"
      />
    </svg>
  );
}

export function DashStats() {
  const { items } = useStats();
  const glow = useCardGlow();

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((s) => (
        <article
          key={s.label}
          onMouseMove={glow}
          className={`${CARD} dash-glow p-5 transition-transform duration-200 hover:-translate-y-0.5`}
          style={GLASS}
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#5d6b82]">{s.label}</p>
          <div className="mt-2 flex items-end justify-between gap-3">
            <p className="text-2xl font-semibold tracking-tight text-[#e8eef7]">{s.value}</p>
            <Sparkline data={s.spark} up={s.up} />
          </div>
          <p className={`mt-2 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
            s.up ? "bg-[rgba(89,167,235,0.14)] text-[#9fcbf2]" : "bg-[rgba(122,74,92,0.18)] text-[#c98a9b]"
          }`}>
            <svg width="9" height="9" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
              <path d={s.up ? "M6 2l4 6H2z" : "M6 10L2 4h8z"} />
            </svg>
            {s.delta}
          </p>
        </article>
      ))}
    </div>
  );
}

export function DashChart() {
  const c = useChart();
  const glow = useCardGlow();

  return (
    <article className={`${CARD} dash-glow p-5`} style={GLASS} onMouseMove={glow}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#e8eef7]">Revenue trend</h2>
          <p className="mt-0.5 text-xs text-[#5d6b82]">12 bulan terakhir, dalam juta rupiah</p>
        </div>
        <div className="flex items-center gap-4 text-[11px] text-[#828ca0]">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-4 rounded-full bg-[#59a7eb]" /> Tahun ini
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-4 rounded-full bg-[#3a4658]" /> Tahun lalu
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${c.width} ${c.height}`}
        className="mt-4 w-full"
        role="img"
        aria-label={`Revenue trend, puncak ${c.peak} juta`}
      >
        <defs>
          <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#59a7eb" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#59a7eb" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((f) => (
          <line
            key={f}
            x1={c.pad} x2={c.width - c.pad}
            y1={c.pad + f * (c.height - c.pad * 2)}
            y2={c.pad + f * (c.height - c.pad * 2)}
            stroke="rgba(120,170,235,0.08)" strokeWidth="1"
          />
        ))}

        <path d={c.currentArea} fill="url(#areaFill)" />
        <path d={c.comparePath} fill="none" stroke="#3a4658" strokeWidth="1.6" strokeDasharray="4 4" />
        <path d={c.currentPath} fill="none" stroke="#59a7eb" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

        <circle cx={c.last[0]} cy={c.last[1]} r="4.5" fill="#59a7eb" opacity="0.25" />
        <circle cx={c.last[0]} cy={c.last[1]} r="2.6" fill="#9fcbf2" />

        {c.labelsPos.map((x, i) =>
          i % 2 === 0 ? (
            <text key={i} x={x} y={c.height - 6} textAnchor="middle" fill="#3d4a5e" fontSize="9" fontFamily="ui-monospace, monospace">
              {c.labels[i]}
            </text>
          ) : null,
        )}
      </svg>
    </article>
  );
}

export function DashTraffic() {
  const { slices, R, C } = useTraffic();
  const glow = useCardGlow();

  return (
    <article className={`${CARD} dash-glow p-5`} style={GLASS} onMouseMove={glow}>
      <h2 className="text-sm font-semibold text-[#e8eef7]">Traffic source</h2>
      <p className="mt-0.5 text-xs text-[#5d6b82]">Distribusi kunjungan bulan ini</p>

      <div className="mt-4 flex items-center gap-5">
        <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label="Distribusi traffic source">
          <g transform="translate(66 66) rotate(-90)">
            <circle r={R} fill="none" stroke="rgba(120,170,235,0.08)" strokeWidth="11" />
            {slices.map((s) => (
              <circle
                key={s.label}
                r={R} fill="none"
                stroke={s.color} strokeWidth="11"
                strokeDasharray={s.dash}
                strokeDashoffset={s.offset}
                strokeLinecap="butt"
              />
            ))}
          </g>
          <text x="66" y="62" textAnchor="middle" fill="#e8eef7" fontSize="17" fontWeight="600" fontFamily="ui-sans-serif, system-ui">
            8.4k
          </text>
          <text x="66" y="77" textAnchor="middle" fill="#4d5a70" fontSize="9" fontFamily="ui-monospace, monospace">
            TOTAL
          </text>
        </svg>

        <ul className="flex-1 space-y-2">
          {slices.map((s) => (
            <li key={s.label} className="flex items-center gap-2 text-xs">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />
              <span className="flex-1 text-[#828ca0]">{s.label}</span>
              <span className="font-mono tabular-nums text-[#c3cdde]">{s.pct}%</span>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}

const STATUS = {
  paid: ["Lunas", "bg-[rgba(89,167,235,0.14)] text-[#9fcbf2] border-[rgba(89,167,235,0.3)]"],
  pending: ["Pending", "bg-[rgba(190,150,70,0.14)] text-[#d6b46a] border-[rgba(190,150,70,0.3)]"],
  failed: ["Gagal", "bg-[rgba(150,70,90,0.16)] text-[#c98a9b] border-[rgba(150,70,90,0.32)]"],
};

export function DashTransactions() {
  const { rows, filter, setFilter, counts } = useTransactions();
  const glow = useCardGlow();
  const tabs = [
    { id: "all", label: "Semua" },
    { id: "paid", label: "Lunas" },
    { id: "pending", label: "Pending" },
    { id: "failed", label: "Gagal" },
  ];

  return (
    <article className={`${CARD} dash-glow`} style={GLASS} onMouseMove={glow}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(120,170,235,0.1)] p-5">
        <div>
          <h2 className="text-sm font-semibold text-[#e8eef7]">Transaksi terbaru</h2>
          <p className="mt-0.5 text-xs text-[#5d6b82]">{counts.all} transaksi tercatat</p>
        </div>
        <div className="flex flex-wrap gap-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              aria-pressed={filter === t.id}
              className={`rounded-lg px-2.5 py-1 text-[11px] transition ${
                filter === t.id
                  ? "bg-[rgba(89,167,235,0.2)] text-[#9fcbf2]"
                  : "text-[#5d6b82] hover:bg-[rgba(120,170,235,0.07)] hover:text-[#828ca0]"
              }`}
            >
              {t.label}
              <span className="ml-1 font-mono text-[9px] opacity-60">{counts[t.id] ?? 0}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[rgba(120,170,235,0.08)] text-[#3d4a5e]">
              <th className="px-5 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.14em]">Invoice</th>
              <th className="px-3 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.14em]">Klien</th>
              <th className="px-3 py-2.5 text-right font-mono text-[10px] font-normal uppercase tracking-[0.14em]">Jumlah</th>
              <th className="px-3 py-2.5 font-mono text-[10px] font-normal uppercase tracking-[0.14em]">Status</th>
              <th className="px-5 py-2.5 text-right font-mono text-[10px] font-normal uppercase tracking-[0.14em]">Tanggal</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const [label, cls] = STATUS[t.status];
              return (
                <tr key={t.id} className="border-b border-[rgba(120,170,235,0.05)] transition hover:bg-[rgba(120,170,235,0.04)] last:border-0">
                  <td className="px-5 py-3 font-mono text-[11px] text-[#9fcbf2]">{t.id}</td>
                  <td className="px-3 py-3 text-[#c3cdde]">{t.name}</td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-[#e8eef7]">{fmtIDR(t.amount)}</td>
                  <td className="px-3 py-3">
                    <span className={`inline-block rounded-md border px-2 py-0.5 text-[10px] ${cls}`}>{label}</span>
                  </td>
                  <td className="px-5 py-3 text-right text-[#5d6b82]">{t.date}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </article>
  );
}
