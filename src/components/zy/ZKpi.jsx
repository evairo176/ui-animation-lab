import { ZIcon } from "./ZIcon.jsx";
import { KPIS } from "./data.js";

const TONE = {
  blue: { text: "text-blue2", ring: "rgba(59,130,246,0.18)" },
  cyan: { text: "text-[var(--zy-cyan)]", ring: "rgba(56,189,248,0.18)" },
  amber: { text: "text-amber", ring: "rgba(245,158,11,0.18)" },
};

/** 4 kolom KPI. */
export function ZKpiGrid() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {KPIS.map((k, i) => {
        const tone = TONE[k.tone] ?? TONE.blue;
        return (
          <article
            key={k.overline}
            className="zy-glass group relative overflow-hidden rounded-lg border border-[var(--zy-hair)] p-3.5 transition-all duration-150 hover:border-[var(--zy-hair-hi)] hover:shadow-[0_0_16px_rgba(59,130,246,0.10)]"
          >
            <div
              className="pointer-events-none absolute -right-6 -top-6 h-16 w-16 rounded-full blur-xl transition-opacity duration-200 opacity-0 group-hover:opacity-100"
              style={{ background: tone.ring }}
            />
            <div className="mb-1.5 flex items-start justify-between gap-2">
              <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-[var(--zy-micro)]">
                {k.overline}
              </p>
              <ZIcon name={k.icon} size={13} className={`shrink-0 ${tone.text} opacity-70`} />
            </div>
            <p
              className={`truncate font-bold tracking-tight text-[var(--zy-ink)] ${
                k.mono ? "font-mono text-[15px]" : "text-[19px]"
              }`}
              title={k.value}
            >
              {k.value}
            </p>
            <p className="mt-0.5 truncate font-mono text-[10px] text-[var(--zy-mute-2)]">{k.sub}</p>
          </article>
        );
      })}
    </div>
  );
}

/** Header halaman: judul + subtitle + CTA glow. */
export function ZPageHeader({ onSync }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-[var(--zy-ink)]">
          Orbital Route Map
        </h1>
        <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--zy-mute-2)]">
          Space satellite relay tracking client IP origins and live model routes.
        </p>
      </div>
      <button
        type="button"
        onClick={onSync}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[var(--zy-blue-2)]/40 bg-gradient-to-b from-blue to-blue2 px-3 py-1.5 text-[11px] font-semibold text-white shadow-[0_0_16px_rgba(59,130,246,0.35)] transition-all duration-150 hover:brightness-110 hover:shadow-[0_0_22px_rgba(59,130,246,0.55)] active:scale-[0.98]"
      >
        <ZIcon name="refresh" size={13} strokeWidth={2.2} />
        Sync map
      </button>
    </div>
  );
}
