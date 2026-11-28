import { useScrollTimelineSupport, useTypewriter } from "./use-lab.js";

const WORDS = ["scroll-driven animation", "micro-interaction", "bento grid", "view transition"];

export function Hero() {
  const typed = useTypewriter(WORDS);
  const sdSupported = useScrollTimelineSupport();

  return (
    <header className="relative overflow-hidden border-b border-line">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(600px_circle_at_20%_-10%,rgba(89,167,235,0.20),transparent_60%),radial-gradient(500px_circle_at_85%_10%,rgba(159,203,242,0.12),transparent_60%)]"
      />
      <div className="shell relative py-16 sm:py-24">
        <p className="lab-title">UI Animation Lab / hasil riset</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
          Pattern UI dan animasi
          <span className="mt-2 block font-mono text-base font-normal text-accent sm:text-lg">
            {typed}
            <span className="ml-0.5 inline-block h-[1em] w-[2px] translate-y-[2px] bg-accent" />
          </span>
        </h1>
        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-white/50 sm:text-base">
          Semua efek di halaman ini jalan di browser lo sendiri, tanpa library animasi. Satu
          pengecualian: fallback JS kalau browser belum dukung CSS scroll timeline.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-2">
          <span className="tag">CSS scroll-driven</span>
          <span className="tag">0 kB animasi</span>
          <span className="tag">reduced-motion aware</span>
          {sdSupported !== null && (
            <span
              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                sdSupported
                  ? "border-accent2/40 bg-accent2/10 text-accent2"
                  : "border-amber-400/40 bg-amber-400/10 text-amber-300"
              }`}
            >
              {sdSupported ? "timeline: native" : "timeline: fallback"}
            </span>
          )}
        </div>
      </div>
      <div className="h-px">
        <div className="sd-bar h-px origin-left bg-gradient-to-r from-accent to-accent2" />
      </div>
    </header>
  );
}
