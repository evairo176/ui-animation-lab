import { libraries } from "./research.data.js";

export function LibraryTable() {
  return (
    <section className="shell py-16 sm:py-20">
      <p className="lab-title">01 / Library</p>
      <h2 className="lab-h">Pilih engine animasi</h2>
      <p className="lab-note">
        Angka ukuran bundle dan lisensi diambil dari dokumentasi resmi Motion dan perbandingan
        LogRocket 2026.
      </p>

      <div className="mt-8 overflow-x-auto rounded-2xl border border-line">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line bg-surface/70">
              <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-wider text-white/40">
                Library
              </th>
              <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-wider text-white/40">
                Size
              </th>
              <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-wider text-white/40">
                Lisensi
              </th>
              <th className="px-4 py-3 font-mono text-[10px] uppercase tracking-wider text-white/40">
                Paling cocok
              </th>
            </tr>
          </thead>
          <tbody>
            {libraries.map((lib) => (
              <tr key={lib.name} className="border-b border-line/60 last:border-0 hover:bg-white/[0.02]">
                <td className="px-4 py-3">
                  <span className="font-medium text-white/90">{lib.name}</span>
                  {lib.pick && (
                    <span className="ml-2 rounded bg-accent/15 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-accent">
                      dipakai
                    </span>
                  )}
                  <p className="mt-1 text-xs leading-relaxed text-white/35">{lib.note}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-accent2">
                  {lib.size}
                </td>
                <td className="px-4 py-3 text-xs text-white/50">{lib.license}</td>
                <td className="px-4 py-3 text-xs text-white/50">{lib.best}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
