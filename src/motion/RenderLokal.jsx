import { Kaca } from "./bagian";
import { useRender } from "./use-render";

/**
 * Panel render lokal. Semua logic di useRender; komponen ini hanya menggambar.
 * Loading memakai denyut (breathing), bukan spinner.
 */
export function RenderLokal({ nama }) {
  const { status, cpu, setCpu, sampai, setSampai, sibuk, galat, mulai, hentikan } = useRender(nama);
  if (!nama) return null;

  const jalan = !!status?.berjalan;
  const selesai = !!status?.selesai && !jalan;
  const persen = Math.max(0, Math.min(100, status?.persen || 0));

  return (
    <Kaca judul="render lokal" seed={5}>
      <div className="flex items-center gap-2 text-[11px]">
        <span
          className="grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[4px] text-[8px] font-bold"
          style={{
            background: jalan ? "rgba(59,130,246,0.18)" : selesai ? "rgba(16,185,129,0.16)" : "var(--zy-chip)",
            color: jalan ? "var(--zy-blue)" : selesai ? "var(--zy-ok-text)" : "var(--zy-micro-2)",
            boxShadow: `inset 0 0 0 1px ${jalan ? "var(--zy-blue-chip-line)" : selesai ? "rgba(16,185,129,0.34)" : "var(--zy-chip-line)"}`,
          }}
        >
          {jalan ? "•" : selesai ? "✓" : "–"}
        </span>
        <span className="min-w-0 flex-1 truncate text-[var(--zy-ink-2)]">
          {jalan ? "merender" : selesai ? "video siap" : "belum dirender"}
        </span>
        {status?.cpu_maks && (
          <span className="shrink-0 font-mono text-[9px] text-[var(--zy-micro)]">CPU ≤ {status.cpu_maks}%</span>
        )}
      </div>

      {/* batas CPU */}
      <div className="mt-2 flex items-center gap-2">
        <label htmlFor="mf-cpu" className="shrink-0 font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--zy-micro-2)]">
          cpu
        </label>
        <input
          id="mf-cpu"
          type="range"
          min={10}
          max={95}
          step={5}
          value={cpu}
          disabled={jalan || sibuk}
          onChange={(e) => setCpu(Number(e.target.value))}
          className="h-1 min-w-0 flex-1 cursor-pointer appearance-none rounded-full bg-[var(--zy-chip)] accent-[var(--zy-blue)] disabled:opacity-40"
        />
        <span className="w-9 shrink-0 text-right font-mono text-[9.5px] text-[var(--zy-ink-2)]">{cpu}%</span>
      </div>

      {/* durasi opsional */}
      <div className="mt-1.5 flex items-center gap-2">
        <label htmlFor="mf-sampai" className="shrink-0 font-mono text-[9px] uppercase tracking-[0.12em] text-[var(--zy-micro-2)]">
          sampai
        </label>
        <input
          id="mf-sampai"
          type="number"
          min={1}
          step={1}
          placeholder="penuh"
          value={sampai}
          disabled={jalan || sibuk}
          onChange={(e) => setSampai(e.target.value)}
          className="w-16 rounded-[5px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--zy-ink-2)] disabled:opacity-40"
        />
        <span className="font-mono text-[9px] text-[var(--zy-micro)]">detik · kosong = penuh</span>
      </div>

      {/* tombol */}
      <div className="mt-2.5 flex items-center gap-1.5">
        <button
          type="button"
          disabled={jalan || sibuk}
          onClick={mulai}
          className={[
            "rounded-[6px] border px-2.5 py-1 font-mono text-[10px] transition",
            jalan
              ? "border-[var(--zy-blue-chip-line)] bg-[var(--zy-badge-bg)] text-[var(--zy-badge-fg)]"
              : "border-[var(--zy-btn-line)] bg-[var(--zy-btn)] text-[var(--zy-ink-2)] hover:text-[var(--zy-ink)] disabled:opacity-40",
          ].join(" ")}
        >
          {jalan ? "berjalan…" : "render"}
        </button>
        <button
          type="button"
          disabled={!jalan || sibuk}
          onClick={hentikan}
          className="rounded-[6px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-2.5 py-1 font-mono text-[10px] text-[var(--zy-mute)] transition hover:text-[var(--zy-ink)] disabled:opacity-40"
        >
          stop
        </button>
        {status?.berkas && (
          <a
            href={`/pratinjau/${encodeURIComponent(nama)}/${encodeURIComponent(status.berkas.split("/").pop())}`}
            className="ml-auto rounded-[6px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-2 py-1 font-mono text-[9.5px] text-[var(--zy-mute)] transition hover:text-[var(--zy-ink)]"
            download
          >
            unduh mp4
          </a>
        )}
      </div>

      {/* progres: denyut + bar tipis */}
      {(jalan || persen > 0) && (
        <div className="mt-2.5">
          <div className="flex items-baseline justify-between font-mono text-[9px] text-[var(--zy-mute)]">
            <span className="flex items-center gap-1.5">
              {jalan && (
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--zy-blue)] opacity-70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--zy-blue)]" />
                </span>
              )}
              {status?.total_frame ? `${status.frame ?? 0}/${status.total_frame} frame` : "menyiapkan frame…"}
            </span>
            <span>{persen.toFixed(1)}%</span>
          </div>
          <div className="mt-1 h-[3px] w-full overflow-hidden rounded-full bg-[var(--zy-chip)]">
            <div
              className="h-full rounded-full bg-[var(--zy-blue)] transition-[width] duration-500 ease-out"
              style={{ width: `${persen}%` }}
            />
          </div>
          {status?.terakhir && (
            <p className="mt-1 truncate font-mono text-[9px] text-[var(--zy-micro)]" title={status.terakhir}>
              {status.terakhir}
            </p>
          )}
        </div>
      )}

      {(galat || status?.galat) && (
        <p
          className="mt-2 break-words rounded-[6px] px-2 py-1.5 text-[10px] leading-snug"
          style={{ border: "1px solid rgba(245,158,11,0.32)", background: "rgba(245,158,11,0.14)", color: "var(--zy-amber)" }}
        >
          {galat || status.galat}
        </p>
      )}

      {selesai && (
        <p className="mt-2 font-mono text-[9.5px] text-[var(--zy-ok-text)]">
          ✓ {status.berkas?.split("/").pop() || "video"} siap
        </p>
      )}
    </Kaca>
  );
}
