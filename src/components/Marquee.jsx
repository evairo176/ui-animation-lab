const ITEMS = [
  "scroll-driven animation",
  "micro-interaction",
  "bento grid",
  "magnetic cursor",
  "view transition",
  "skeleton shimmer",
  "marquee",
  "parallax",
];

export function Marquee() {
  const row = [...ITEMS, ...ITEMS];

  return (
    <section className="overflow-hidden border-y border-line bg-surface/40 py-5">
      <div className="marquee-mask flex">
        <div className="flex shrink-0 animate-marquee gap-8 pr-8 hover:[animation-play-state:paused]">
          {row.map((item, i) => (
            <span
              key={`${item}-${i}`}
              className="flex shrink-0 items-center gap-8 font-mono text-xs uppercase tracking-[0.2em] text-white/35"
            >
              {item}
              <span className="h-1 w-1 rounded-full bg-accent/60" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
