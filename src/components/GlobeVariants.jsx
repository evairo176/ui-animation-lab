import { useState } from "react";
import {
  GlobeOrbitSingle,
  GlobeOrbitMulti,
  GlobeOrbitRoutes,
} from "./GlobeIllustrations.jsx";

const VARIANTS = [
  {
    id: "single",
    label: "Satu orbit",
    note: "Satu pesawat, ring miring, halo bernapas. Pesawat lewat belakang globe lalu muncul lagi di depan.",
    Comp: GlobeOrbitSingle,
    meta: ["1 pesawat", "1 ring", "dashed track"],
  },
  {
    id: "multi",
    label: "Tiga lintasan",
    note: "Tiga radius beda, tiga kecepatan, tiga warna. Orbit tampak punya kedalaman.",
    Comp: GlobeOrbitMulti,
    meta: ["3 pesawat", "3 ring", "parallax"],
  },
  {
    id: "routes",
    label: "Rute antar kota",
    note: "Node lokasi di permukaan globe, pesawat menelusuri kurva Bezier antar node.",
    Comp: GlobeOrbitRoutes,
    meta: ["6 node", "3 rute", "bezier"],
  },
];

export function GlobeVariants() {
  const [active, setActive] = useState(VARIANTS[0].id);
  const current = VARIANTS.find((v) => v.id === active);
  const { Comp } = current;

  return (
    <section className="shell py-16 sm:py-20">
      <p className="lab-title">06 / Globe</p>
      <h2 className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
        Tiga varian animasi globe dengan pesawat
      </h2>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        SVG murni, nol library, nol WebGL. Posisi pesawat dihitung per frame
        dengan trigonometri, jalur orbit cuma ellipse dan kurva Bezier.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {VARIANTS.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setActive(v.id)}
            aria-pressed={active === v.id}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition ${
              active === v.id
                ? "border-accent bg-accent text-canvas"
                : "border-line text-muted hover:border-accent/60 hover:text-white"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="relative overflow-hidden rounded-2xl border border-line bg-surface p-4 sm:p-6">
          <div className="mx-auto aspect-square w-full max-w-[440px]">
            <Comp />
          </div>
        </div>

        <aside className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted">Varian aktif</p>
            <p className="mt-1 text-lg font-medium">{current.label}</p>
            <p className="mt-2 text-xs leading-relaxed text-muted">{current.note}</p>
          </div>
          <ul className="flex flex-wrap gap-1.5 border-t border-line pt-4">
            {current.meta.map((m) => (
              <li
                key={m}
                className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-muted"
              >
                {m}
              </li>
            ))}
          </ul>
          <dl className="grid grid-cols-2 gap-3 border-t border-line pt-4 text-xs">
            <div>
              <dt className="text-muted">Bundle</dt>
              <dd className="mt-0.5 font-mono text-white">0 kB</dd>
            </div>
            <div>
              <dt className="text-muted">WebGL</dt>
              <dd className="mt-0.5 font-mono text-white">tidak</dd>
            </div>
          </dl>
          <p className="border-t border-line pt-4 text-xs leading-relaxed text-muted">
            Animasi berhenti total saat
            <code className="mx-1 rounded bg-canvas px-1 py-0.5 font-mono text-[11px]">prefers-reduced-motion</code>
            aktif - pesawat diam di posisi awal, bukan disembunyikan.
          </p>
        </aside>
      </div>
    </section>
  );
}
