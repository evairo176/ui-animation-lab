/** Panel kanan: ledger telemetri. */
export function ZLedger({ rows }) {
  return (
    <section className="zy-glass relative flex min-h-0 flex-col overflow-hidden rounded-lg border border-[var(--zy-hair)]">
      <div className="flex items-start justify-between gap-2 border-b border-[var(--zy-hair)] px-3 py-2.5">
        <div className="min-w-0">
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-[var(--zy-micro)]">
            Geo Telemetry
          </p>
          <h2 className="mt-0.5 truncate text-[13px] font-semibold tracking-tight text-[var(--zy-ink)]">
            Client IP &amp; Model Relay Ledger
          </h2>
        </div>
        <span className="mt-0.5 shrink-0 rounded border border-[var(--zy-hair-hi)] bg-[var(--zy-elev)] px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wide text-[var(--zy-cyan)]">
          Async GeoIP Cache
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {/* header kolom */}
        <div className="sticky top-0 z-10 grid grid-cols-[1.45fr_1.1fr_1.15fr_auto] gap-2 border-b border-[var(--zy-rule)] bg-[var(--zy-panel)] px-3 py-1.5">
          {["Model / Time", "Client IP & Origin", "Upstream Cloud", "Status"].map((h) => (
            <span key={h} className="font-mono text-[8px] font-semibold uppercase tracking-[0.08em] text-[var(--zy-micro)]">
              {h}
            </span>
          ))}
        </div>

        <ul>
          {rows.map((r) => (
            <li
              key={r.id}
              className={`zy-row grid grid-cols-[1.45fr_1.1fr_1.15fr_auto] items-start gap-2 border-b border-[var(--zy-rule)] px-3 py-2 transition-colors hover:bg-[var(--zy-hover)] ${
                r.fresh ? "zy-row-in zy-flash" : ""
              }`}
            >
              {/* model + time */}
              <div className="min-w-0">
                <span className="inline-block max-w-full truncate rounded border border-[var(--zy-blue-chip-line)] bg-[var(--zy-blue-soft)] px-1.5 py-px font-mono text-[10px] text-[var(--zy-blue-2)]">
                  {r.model}
                </span>
                <p className="mt-0.5 font-mono text-[9px] text-[var(--zy-micro)]">{r.time}</p>
              </div>

              {/* ip + origin */}
              <div className="min-w-0">
                <p className="truncate font-mono text-[10px] font-bold text-[var(--zy-ink)]">{r.ip}</p>
                <span className="mt-0.5 inline-block max-w-full truncate rounded bg-[var(--zy-elev)] px-1.5 py-px font-mono text-[9px] text-[var(--zy-mute-2)]">
                  Origin: {r.origin}
                </span>
              </div>

              {/* upstream */}
              <p className="min-w-0 truncate font-mono text-[9px] leading-4 text-[var(--zy-mute-2)]" title={r.upstream}>
                {r.upstream}
              </p>

              {/* status */}
              <span
                className={`shrink-0 rounded border px-1.5 py-px font-mono text-[9px] font-semibold ${
                  r.status === 200
                    ? "border-[rgba(16,185,129,0.3)] bg-[rgba(16,185,129,0.12)] text-[var(--zy-ok-text)]"
                    : "border-[rgba(245,158,11,0.3)] bg-[rgba(245,158,11,0.12)] text-[var(--zy-amber)]"
                }`}
              >
                {r.status}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
