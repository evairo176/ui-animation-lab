import { ZIcon } from "./ZIcon.jsx";
import { MODEL_OPTIONS } from "./data.js";
import { useOrbitalGlobe } from "./use-orbital-globe.js";

const LEGEND = [
  { c: "var(--zy-blue-2)", t: "Satellite Relay" },
  { c: "var(--zy-cyan)", t: "Uplink (Client IP → Sat)" },
  { c: "#F59E0B", t: "Downlink (Sat → Provider)" },
];

/** Panel kiri: visualizer orbital. */
export function ZVisualizer({ orbitOn, setOrbitOn, model, setModel, burst, replay, reset, zoom, light }) {
  const canvasRef = useOrbitalGlobe({ orbitOn, burst, zoom, light });

  return (
    <section className="zy-glass relative flex min-h-0 flex-col overflow-hidden rounded-lg border border-[var(--zy-hair)]">
      {/* legend bar */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-[var(--zy-hair)] px-3 py-2">
        {LEGEND.map((l) => (
          <span key={l.t} className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: l.c, boxShadow: `0 0 6px ${l.c}` }} />
            <span className="font-mono text-[9px] uppercase tracking-wide text-[var(--zy-micro)]">{l.t}</span>
          </span>
        ))}
      </div>

      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--zy-hair)] px-3 py-2">
        <div className="relative min-w-0">
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            aria-label="Filter model"
            className="h-7 max-w-[190px] appearance-none rounded-md border border-[var(--zy-hair)] bg-[var(--zy-elev)] pl-2 pr-6 font-mono text-[10px] text-[var(--zy-ink)] transition hover:border-[var(--zy-hair-hi)] focus:border-[var(--zy-blue-2)] focus:outline-none"
          >
            {MODEL_OPTIONS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <ZIcon name="chevron" size={11} className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--zy-micro)]" />
        </div>

        <button
          type="button"
          onClick={() => setOrbitOn((v) => !v)}
          aria-pressed={orbitOn}
          className={`inline-flex h-7 items-center gap-1.5 rounded-md border px-2 font-mono text-[10px] uppercase tracking-wide transition ${
            orbitOn
              ? "border-[var(--zy-blue-2)]/45 bg-blue/20 text-blue2"
              : "border-[var(--zy-hair)] bg-[var(--zy-elev)] text-[var(--zy-micro)] hover:border-[var(--zy-hair-hi)] hover:text-[var(--zy-ink)]"
          }`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${orbitOn ? "bg-blue2" : "bg-micro"}`} />
          Orbit {orbitOn ? "On" : "Off"}
        </button>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={replay}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--zy-hair)] bg-[var(--zy-elev)] px-2 font-mono text-[10px] uppercase tracking-wide text-[var(--zy-mute-2)] transition hover:border-[var(--zy-cyan)] hover:text-[var(--zy-cyan)]"
          >
            <ZIcon name="play" size={10} />
            Replay Burst
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--zy-hair)] bg-[var(--zy-elev)] px-2 font-mono text-[10px] uppercase tracking-wide text-[var(--zy-mute-2)] transition hover:border-[var(--zy-hair-hi)] hover:text-[var(--zy-ink)]"
          >
            <ZIcon name="reset" size={10} />
            Reset
          </button>
        </div>
      </div>

      {/* canvas area */}
      <div className="relative min-h-[380px] flex-1 bg-[var(--zy-canvas)]">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
          style={{ cursor: "grab", touchAction: "none" }}
        />

        {/* HUD pill kiri atas */}
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-md border border-[var(--zy-hair)] bg-[var(--zy-chrome)]/80 px-2 py-1 backdrop-blur-sm">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inset-0 rounded-full bg-blue2 zy-ping" />
            <span className="relative h-1.5 w-1.5 rounded-full bg-blue2" />
          </span>
          <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--zy-mute-2)]">
            Orbital Relay Standby <span className="text-[var(--zy-micro)]">•</span> Waiting for requests
          </span>
        </div>

        {/* callout satelit */}
        <SatCallout />

        {/* hint bawah */}
        <div className="pointer-events-none absolute bottom-3 left-3 font-mono text-[9px] uppercase tracking-[0.1em] text-[var(--zy-hair-hi)]">
          Drag to orbit <span className="mx-1">•</span> Scroll to zoom
        </div>
      </div>
    </section>
  );
}

/** Label melayang dekat satelit. Posisi absolut, CSS animasi halus. */
function SatCallout() {
  return (
    <div className="pointer-events-none absolute right-3 top-3 select-none">
      <div className="rounded border border-[var(--zy-blue-2)]/35 bg-[var(--zy-elev)]/90 px-1.5 py-1 shadow-[0_0_14px_rgba(59,130,246,0.22)] backdrop-blur-sm">
        <p className="flex items-center gap-1 font-mono text-[8px] font-semibold uppercase tracking-[0.1em] text-blue2">
          <span className="h-1 w-1 rounded-full bg-blue2" />
          Zyrouter Orbital Sat
        </p>
        <p className="mt-0.5 font-mono text-[8px] text-[var(--zy-micro)]">GEO • 35,786 km</p>
      </div>
    </div>
  );
}
