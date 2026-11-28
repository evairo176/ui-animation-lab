import { inspiration } from "./research.data.js";

export function InspirationGrid() {
  return (
    <section className="shell py-16 sm:py-20">
      <p className="lab-title">05 / Referensi</p>
      <h2 className="lab-h">Galeri desain yang layak di-bookmark</h2>
      <p className="lab-note">
        Hasil riset web: 18 dari 25 galeri yang paling sering disebut desainer. Tiap entri punya
        kekhususan, bukan cuma daftar link.
      </p>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {inspiration.map((site) => (
          <li key={site.name} className="sd-rise">
            <a
              href={site.url}
              target="_blank"
              rel="noreferrer"
              className="group flex h-full flex-col justify-between rounded-xl border border-line bg-surface p-4 transition hover:-translate-y-0.5 hover:border-accent/40 hover:bg-white/[0.03]"
            >
              <div>
                <p className="text-sm font-medium text-white/85 transition group-hover:text-accent">
                  {site.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/40">{site.note}</p>
              </div>
              <span className="mt-3 font-mono text-[10px] text-white/25 transition group-hover:text-accent/70">
                buka →
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
