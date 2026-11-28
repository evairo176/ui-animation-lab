import { useEffect } from "react";

const SPEED = [1, 2, 4, 8, 12];

/** Satu baris pilihan intro. */
function BarisIntro({ item, aktif, sibuk, onPasang }) {
  return (
    <button
      type="button"
      onClick={() => onPasang(item.nama)}
      disabled={sibuk || aktif}
      className={`group flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition ${
        aktif
          ? "border-[var(--zy-ok-line,#2f5a3a)] bg-[var(--zy-ok-bg,#13251a)]"
          : "border-[var(--zy-hair-3)] bg-[var(--zy-btn)] hover:border-[var(--zy-blue)]"
      } ${sibuk ? "opacity-50" : ""}`}
    >
      <span
        className={`mt-0.5 grid h-7 w-9 shrink-0 place-items-center rounded-md text-[10px] font-bold tabular-nums ${
          aktif
            ? "bg-[var(--zy-ok-bg,#13251a)] text-[var(--zy-ok-text,#7ddba0)]"
            : "bg-[var(--zy-chip)] text-[var(--zy-blue-2)]"
        }`}
      >
        {aktif ? "ON" : `${item.dur}s`}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] font-semibold text-[var(--zy-ink)]">
          {item.judul}
        </span>
        <span className="mt-0.5 block text-[10px] leading-snug text-[var(--zy-mute)]">
          {item.ket}
        </span>
      </span>
      <span className="mt-0.5 shrink-0 text-[10px] font-medium text-[var(--zy-micro)] group-hover:text-[var(--zy-blue-2)]">
        {aktif ? "terpasang" : "pasang"}
      </span>
    </button>
  );
}

/** Tab kecepatan: tombol faktor + durasi hasil. */
function TabSpeed({ ringkas, sibuk, onUbah }) {
  const aktif = Number(ringkas?.speed || 1);
  const dur = Number(ringkas?.dur || 0);
  return (
    <div className="space-y-3">
      <p className="text-[10px] leading-snug text-[var(--zy-mute)]">
        timeline dipadatkan: frame dipanggil pada waktu yang lebih rapat, durasi total ikut turun.
      </p>
      <div className="grid grid-cols-5 gap-1.5">
        {SPEED.map((f) => {
          const on = aktif === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => onUbah(f)}
              disabled={sibuk}
              className={`flex flex-col items-center gap-0.5 rounded-md border px-1 py-2 transition ${
                on
                  ? "border-[var(--zy-blue)] bg-[var(--zy-chip)] text-[var(--zy-blue-2)]"
                  : "border-[var(--zy-hair-3)] bg-[var(--zy-btn)] text-[var(--zy-ink-2)] hover:border-[var(--zy-blue)]"
              } ${sibuk ? "opacity-50" : ""}`}
            >
              <span className="text-[12px] font-bold tabular-nums">{f}x</span>
              <span className="text-[9px] tabular-nums text-[var(--zy-micro)]">
                {dur ? `${(dur / f).toFixed(1)}s` : "-"}
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between rounded-md border border-[var(--zy-hair-3)] bg-[var(--zy-btn)] px-2.5 py-1.5">
        <span className="text-[10px] text-[var(--zy-mute)]">durasi sekarang</span>
        <span className="text-[11px] font-semibold tabular-nums text-[var(--zy-ink)]">
          {dur ? `${dur.toFixed(1)} detik` : "-"}
        </span>
      </div>
      {aktif !== 1 && (
        <button
          type="button"
          onClick={() => onUbah(1)}
          disabled={sibuk}
          className="w-full rounded-md border border-[var(--zy-hair-3)] px-3 py-1.5 text-[10px] font-medium text-[var(--zy-mute)] transition hover:border-[var(--zy-bad-line,#5a2a2a)] hover:text-[var(--zy-bad-text,#ff8b8b)]"
        >
          kembalikan ke kecepatan normal
        </button>
      )}
    </div>
  );
}

/**
 * Modal aksi editor: satu tombol di topbar buka dialog berisi dua tab.
 * Presentational murni - semua fetch ada di use-aksi.js.
 */
export function ModalAksi({ nama, aksi }) {
  const {
    buka, tutupModal, tab, setTab, ringkas, muat, galat, proses,
    pasang, cabut, ubahSpeed,
  } = aksi;

  const sibuk = Boolean(proses);
  const introAktif = ringkas?.intro || null;
  const daftarIntro = ringkas?.intro_tersedia || [];

  useEffect(() => {
    if (!buka) return;
    const esc = (e) => { if (e.key === "Escape" && !sibuk) tutupModal(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [buka, sibuk, tutupModal]);

  if (!buka) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-aksi"
      onClick={() => !sibuk && tutupModal()}
    >
      <div
        className="flex w-full max-w-md flex-col overflow-hidden rounded-xl border border-[var(--zy-hair-2)] bg-[var(--zy-chrome)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--zy-hair-3)] px-4 py-2.5">
          <div className="min-w-0">
            <h2 id="judul-aksi" className="text-[13px] font-bold text-[var(--zy-ink)]">
              aksi proyek
            </h2>
            <p className="mt-0.5 truncate font-mono text-[10px] text-[var(--zy-mute)]">
              {nama || "-"}
            </p>
          </div>
          <button
            type="button"
            onClick={tutupModal}
            disabled={sibuk}
            aria-label="tutup"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-[var(--zy-micro)] transition hover:bg-[var(--zy-btn)] hover:text-[var(--zy-ink)]"
          >
            ✕
          </button>
        </div>

        <div className="flex gap-1 border-b border-[var(--zy-hair-3)] px-3">
          {[["intro", "intro"], ["speed", "kecepatan"]].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`-mb-px border-b-2 px-3 py-2 text-[11px] font-semibold transition ${
                tab === id
                  ? "border-[var(--zy-blue)] text-[var(--zy-blue-2)]"
                  : "border-transparent text-[var(--zy-mute)] hover:text-[var(--zy-ink)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="max-h-[60vh] overflow-y-auto px-4 py-3">
          {galat && (
            <p className="mb-2.5 rounded-md border border-[var(--zy-bad-line,#5a2a2a)] bg-[var(--zy-bad-bg,#2a1414)] px-2.5 py-1.5 text-[10px] leading-snug text-[var(--zy-bad-text,#ff8b8b)]">
              {galat}
            </p>
          )}

          {muat && !ringkas && (
            <div className="space-y-1.5 py-1">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-lg bg-[var(--zy-btn)]"
                  style={{ animationDelay: `${i * 130}ms` }}
                />
              ))}
            </div>
          )}

          {ringkas && tab === "intro" && (
            <div className="space-y-1.5">
              {daftarIntro.length === 0 && (
                <p className="py-4 text-center text-[10px] text-[var(--zy-mute)]">
                  belum ada intro di katalog
                </p>
              )}
              {daftarIntro.map((it) => (
                <BarisIntro
                  key={it.nama}
                  item={it}
                  aktif={introAktif === it.nama}
                  sibuk={sibuk}
                  onPasang={pasang}
                />
              ))}
              {introAktif && (
                <button
                  type="button"
                  onClick={cabut}
                  disabled={sibuk}
                  className="w-full rounded-md border border-[var(--zy-hair-3)] px-3 py-1.5 text-[10px] font-medium text-[var(--zy-mute)] transition hover:border-[var(--zy-bad-line,#5a2a2a)] hover:text-[var(--zy-bad-text,#ff8b8b)] disabled:opacity-50"
                >
                  cabut intro dari proyek ini
                </button>
              )}
            </div>
          )}

          {ringkas && tab === "speed" && (
            <TabSpeed ringkas={ringkas} sibuk={sibuk} onUbah={ubahSpeed} />
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--zy-hair-3)] px-4 py-2">
          <span className="text-[9px] text-[var(--zy-micro)]">
            {sibuk ? "memproses, jangan tutup..." : "index.html dibangun ulang otomatis"}
          </span>
          <button
            type="button"
            onClick={tutupModal}
            disabled={sibuk}
            className="h-7 rounded-md border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-3 text-[10px] font-semibold text-[var(--zy-ink-2)] transition hover:text-[var(--zy-ink)] disabled:opacity-50"
          >
            tutup
          </button>
        </div>
      </div>
    </div>
  );
}
