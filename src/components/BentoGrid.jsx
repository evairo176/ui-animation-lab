import { usePointerGlow } from "./use-lab.js";

const CELLS = [
  { span: "sm:col-span-2 sm:row-span-2", title: "Bento besar", note: "col-span-2 row-span-2", accent: true },
  { span: "", title: "Kecil", note: "1x1" },
  { span: "", title: "Kecil", note: "1x1" },
  { span: "sm:col-span-2", title: "Lebar", note: "col-span-2" },
  { span: "", title: "Kecil", note: "1x1" },
  { span: "sm:row-span-2", title: "Tinggi", note: "row-span-2" },
  { span: "sm:col-span-2", title: "Lebar", note: "col-span-2" },
];

export function BentoGrid() {
  const { onMove } = usePointerGlow();

  return (
    <section className="shell py-16 sm:py-20">
      <p className="lab-title">03 / Layout</p>
      <h2 className="lab-h">Bento grid asimetris</h2>
      <p className="lab-note">
        Grid dengan span campuran. Arahkan kursor ke tiap sel, glow mengikuti pointer lewat CSS
        variable.
      </p>

      <div className="mt-8 grid auto-rows-[104px] grid-cols-2 gap-3 sm:grid-cols-4">
        {CELLS.map((c, i) => (
          <div
            key={`${c.title}-${i}`}
            onPointerMove={onMove}
            className={`bento-glow sd-rise relative flex flex-col justify-between overflow-hidden rounded-xl border border-line p-4 transition-colors hover:border-white/25 ${
              c.accent
                ? "bg-gradient-to-br from-accent/15 via-surface to-surface"
                : "bg-surface"
            } ${c.span}`}
          >
            <span className="relative z-10 font-mono text-[10px] uppercase tracking-wider text-white/30">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="relative z-10">
              <p className="text-sm font-medium text-white/85">{c.title}</p>
              <p className="mt-0.5 font-mono text-[10px] text-white/35">{c.note}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
