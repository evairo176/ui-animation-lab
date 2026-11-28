import { useScrollTimelineSupport } from "./use-lab.js";

export function ScrollDriven() {
  const supported = useScrollTimelineSupport();

  return (
    <section className="shell py-16 sm:py-20">
      <p className="lab-title">04 / Scroll-driven</p>
      <h2 className="lab-h">Animasi digerakkan posisi scroll</h2>
      <p className="lab-note">
        Tanpa satu pun event listener scroll. Browser yang menghitung progres dari posisi viewport.
        Status di bawah dibaca dari <code className="font-mono text-xs text-accent">CSS.supports</code>.
      </p>

      <div className="mt-6 inline-flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2">
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            supported ? "bg-accent2 animate-pulse-dot" : "bg-amber-400"
          }`}
        />
        <span className="font-mono text-[10px] uppercase tracking-wider text-white/45">
          {supported === null
            ? "memeriksa"
            : supported
              ? "animation-timeline: didukung"
              : "animation-timeline: fallback opacity"}
        </span>
      </div>

      <div className="mt-10 space-y-6">
        {[
          { h: "Kartu satu", d: "Naik dan memudar masuk sesuai posisi scroll." },
          { h: "Kartu dua", d: "Progres dihitung dari entry sampai cover viewport." },
          { h: "Kartu tiga", d: "Gak ada JS. Ini murni deklaratif di CSS." },
        ].map((c) => (
          <article
            key={c.h}
            className="sd-rise rounded-2xl border border-line bg-surface p-6"
          >
            <h3 className="text-base font-medium text-white/90">{c.h}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-white/45">{c.d}</p>
            <pre className="mt-4 overflow-x-auto rounded-lg border border-line bg-canvas p-3 font-mono text-[10px] leading-relaxed text-white/50">
{`.sd-rise {
  animation: sd-rise linear both;
  animation-timeline: view();
  animation-range: entry 5% cover 38%;
}`}
            </pre>
          </article>
        ))}
      </div>
    </section>
  );
}
