import { useMagnetic, usePointerGlow, useRipple } from "./use-lab.js";

function MagneticButton() {
  const { ref, onMove, onLeave } = useMagnetic(0.3);

  return (
    <div
      className="flex h-28 items-center justify-center"
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      <button
        ref={ref}
        type="button"
        className="rounded-full bg-white px-6 py-2.5 text-sm font-medium text-canvas will-change-transform"
      >
        Tarik gue
      </button>
    </div>
  );
}

function RippleButton() {
  const { ripples, spawn } = useRipple();

  return (
    <div className="flex h-28 items-center justify-center">
      <button
        type="button"
        onClick={spawn}
        className="relative overflow-hidden rounded-xl border border-line bg-surface px-6 py-2.5 text-sm font-medium text-white/90 transition hover:border-accent/50"
      >
        <span className="relative z-10">Klik gue</span>
        {ripples.map((r) => (
          <span
            key={r.id}
            className="pointer-events-none absolute animate-ripple rounded-full bg-accent/50"
            style={{
              left: r.x - r.size / 2,
              top: r.y - r.size / 2,
              width: r.size,
              height: r.size,
            }}
          />
        ))}
      </button>
    </div>
  );
}

function GlowCell() {
  const { onMove } = usePointerGlow();

  return (
    <div
      onPointerMove={onMove}
      className="bento-glow relative flex h-28 items-center justify-center overflow-hidden rounded-xl border border-line bg-surface"
    >
      <span className="relative z-10 font-mono text-xs uppercase tracking-wider text-white/50">
        glow ikut kursor
      </span>
    </div>
  );
}

function ShimmerCell() {
  return (
    <div className="flex h-28 flex-col justify-center gap-2.5 rounded-xl border border-line bg-surface p-5">
      <div className="relative h-3 w-3/4 overflow-hidden rounded bg-white/10">
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      </div>
      <div className="relative h-3 w-full overflow-hidden rounded bg-white/10">
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/25 to-transparent [animation-delay:150ms]" />
      </div>
      <div className="relative h-3 w-1/2 overflow-hidden rounded bg-white/10">
        <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/25 to-transparent [animation-delay:300ms]" />
      </div>
    </div>
  );
}

export function MicroInteractions() {
  return (
    <section className="shell py-16 sm:py-20">
      <p className="lab-title">02 / Micro-interaction</p>
      <h2 className="lab-h">Sentuhan kecil yang bikin UI terasa hidup</h2>
      <p className="lab-note">
        Semua di bawah ini nol dependency. Magnetic pakai transform + easing, ripple pakai node
        sementara, glow pakai CSS variable.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-0">
          <MagneticButton />
          <div className="border-t border-line px-4 py-3">
            <p className="text-xs font-medium text-white/80">Magnetic hover</p>
            <p className="mt-0.5 font-mono text-[10px] text-white/35">translate + cubic-bezier</p>
          </div>
        </div>

        <div className="card p-0">
          <RippleButton />
          <div className="border-t border-line px-4 py-3">
            <p className="text-xs font-medium text-white/80">Ripple click</p>
            <p className="mt-0.5 font-mono text-[10px] text-white/35">scale + opacity</p>
          </div>
        </div>

        <div className="card p-0">
          <GlowCell />
          <div className="border-t border-line px-4 py-3">
            <p className="text-xs font-medium text-white/80">Pointer glow</p>
            <p className="mt-0.5 font-mono text-[10px] text-white/35">CSS var --mx/--my</p>
          </div>
        </div>

        <div className="card p-0">
          <ShimmerCell />
          <div className="border-t border-line px-4 py-3">
            <p className="text-xs font-medium text-white/80">Skeleton shimmer</p>
            <p className="mt-0.5 font-mono text-[10px] text-white/35">translateX + gradient</p>
          </div>
        </div>
      </div>
    </section>
  );
}
