import { patterns, pitfalls } from "./research.data.js";

export function PatternsAndPitfalls() {
  return (
    <section className="shell py-16 sm:py-20">
      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          <p className="lab-title">07 / Pattern</p>
          <h2 className="lab-h">Pattern yang layak dipakai</h2>
          <ul className="mt-6 space-y-3">
            {patterns.map((p, i) => (
              <li key={p.name} className="sd-rise rounded-xl border border-line bg-surface p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm font-medium text-white/85">{p.name}</p>
                  <span className="shrink-0 font-mono text-[10px] text-white/25">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-accent2/70">
                  {p.tech}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-white/40">{p.why}</p>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="lab-title">08 / Jebakan</p>
          <h2 className="lab-h">Yang sering bikin animasi jelek</h2>
          <ul className="mt-6 space-y-2.5">
            {pitfalls.map((p) => (
              <li
                key={p}
                className="flex gap-3 rounded-lg border border-line/60 bg-surface/50 px-3.5 py-3"
              >
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-amber-400/80" />
                <span className="text-xs leading-relaxed text-white/50">{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
