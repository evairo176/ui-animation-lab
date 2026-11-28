import { useEffect } from "react";

/** Satu baris masalah hasil scan. */
function BarisMasalah({ item, i }) {
  return (
    <li className="rounded-lg border border-[var(--zy-bad-line,#5c2626)] bg-[var(--zy-bad-bg,#1e1113)] px-3 py-2">
      <p className="flex items-start gap-2 text-[11px] font-semibold leading-snug text-[var(--zy-bad-text)]">
        <span className="mt-px shrink-0 font-mono text-[9px] tabular-nums opacity-70">
          {String(i + 1).padStart(2, "0")}
        </span>
        <span className="min-w-0">{item.pesan}</span>
      </p>
      {item.contoh && (
        <pre className="mt-1.5 overflow-x-auto rounded border border-[var(--zy-hair-3)] bg-[var(--zy-panel-2)] px-2 py-1.5 font-mono text-[10px] leading-relaxed text-[var(--zy-mute)]">
          {item.contoh}
        </pre>
      )}
      <span className="mt-1 block font-mono text-[9px] uppercase tracking-wide text-[var(--zy-micro)]">
        {item.kode}
      </span>
    </li>
  );
}

/**
 * Modal hasil scan zip. Muncul sebelum proyek diterapkan.
 * `hasil` = {ok, masalah[], ringkas} dari POST /api/motion/scan.
 */
export default function ModalScanZip({ hasil, berkas, sibuk, onTutup, onTerapkan }) {
  useEffect(() => {
    if (!hasil) return;
    const esc = (e) => e.key === "Escape" && !sibuk && onTutup();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [hasil, sibuk, onTutup]);

  if (!hasil) return null;
  const ok = hasil.ok;
  const daftar = hasil.masalah || [];
  const r = hasil.ringkas || {};

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-scan"
      onClick={() => !sibuk && onTutup()}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[var(--zy-hair-2)] bg-[var(--zy-chrome)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--zy-hair-3)] px-4 py-2.5">
          <div className="min-w-0">
            <h2 id="judul-scan" className="text-[13px] font-bold text-[var(--zy-ink)]">
              {ok ? "zip lolos pemeriksaan" : "zip tidak bisa diterapkan"}
            </h2>
            <p className="mt-0.5 truncate font-mono text-[10px] text-[var(--zy-mute)]">
              {berkas || "-"}
            </p>
          </div>
          <button
            type="button"
            onClick={onTutup}
            disabled={sibuk}
            aria-label="tutup"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-[var(--zy-micro)] transition hover:bg-[var(--zy-btn)] hover:text-[var(--zy-ink)]"
          >
            ✕
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <div className="mb-3 grid grid-cols-4 gap-1.5">
            {[
              ["berkas", r.berkas ?? "-"],
              ["scene", r.scene ? "ada" : "-"],
              ["kata", r.kata ? "ada" : "-"],
              ["dur", r.dur ?? "-"],
            ].map(([label, nilai]) => (
              <div
                key={label}
                className="rounded-md border border-[var(--zy-hair-3)] bg-[var(--zy-panel-2)] px-2 py-1.5"
              >
                <span className="block font-mono text-[9px] uppercase tracking-wide text-[var(--zy-micro)]">
                  {label}
                </span>
                <span className="block truncate text-[11px] font-semibold tabular-nums text-[var(--zy-ink)]">
                  {nilai}
                </span>
              </div>
            ))}
          </div>

          {ok ? (
            <p className="rounded-lg border border-[var(--zy-ok-line,#2f5a3a)] bg-[var(--zy-ok-bg,#13251a)] px-3 py-2 text-[11px] leading-snug text-[var(--zy-ok-text,#7ddba0)]">
              semua syarat terpenuhi. proyek siap diterapkan.
            </p>
          ) : (
            <>
              <p className="mb-2 text-[11px] leading-snug text-[var(--zy-mute)]">
                {daftar.length} masalah ditemukan. perbaiki dulu di zip, lalu unggah ulang.
              </p>
              <ul className="flex flex-col gap-1.5">
                {daftar.map((item, i) => (
                  <BarisMasalah key={`${item.kode}-${i}`} item={item} i={i} />
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--zy-hair-3)] px-4 py-2.5">
          <button
            type="button"
            onClick={onTutup}
            disabled={sibuk}
            className="rounded-md border border-[var(--zy-hair-3)] bg-[var(--zy-btn)] px-3 py-1.5 text-[11px] font-semibold text-[var(--zy-ink)] transition hover:border-[var(--zy-blue)] disabled:opacity-50"
          >
            {ok ? "batal" : "tutup"}
          </button>
          {ok && (
            <button
              type="button"
              onClick={onTerapkan}
              disabled={sibuk}
              className="rounded-md bg-[var(--zy-blue)] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {sibuk ? "menerapkan…" : "terapkan"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
