import { useEffect, useRef, useState } from "react";
import { ZBubbles } from "../components/zy/ZBubbles.jsx";
import { ZIcon } from "../components/zy/ZIcon.jsx";

/* ---------- kerangka ---------- */

export function Bingkai({ children }) {
  return (
    <div className="flex h-screen overflow-hidden bg-[var(--zy-canvas)] text-[var(--zy-ink)]">
      {children}
    </div>
  );
}

export function Kolom({ children }) {
  return <div className="flex min-w-0 flex-1 flex-col">{children}</div>;
}

export function Topbar({ judul, sub, tema, onTema, onSegarkan, muat, onBukaDaftar, onAksi, aksiAda }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--zy-hair-2)] bg-[var(--zy-chrome)] px-3 lg:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onBukaDaftar}
          aria-label="Buka daftar proyek"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] text-[var(--zy-mute)] transition hover:text-[var(--zy-ink)] lg:hidden"
        >
          <ZIcon name="panel" size={15} />
        </button>
        <div
          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
          style={{
            background: "linear-gradient(135deg, var(--zy-blue), var(--zy-blue-deep))",
            boxShadow: "var(--zy-shadow)",
          }}
        >
          <ZIcon name="flask" size={15} />
        </div>
        <div className="min-w-0">
          <p className="truncate text-[11px] font-semibold leading-tight text-[var(--zy-ink-2)]">
            {judul}
          </p>
          <p className="truncate text-[10.5px] leading-tight text-[var(--zy-micro)]">{sub}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onAksi && (
          <button
            type="button"
            onClick={onAksi}
            disabled={!aksiAda}
            title="sisip intro / atur kecepatan"
            className="flex h-[30px] items-center gap-1.5 rounded-[7px] border border-[var(--zy-blue-chip-line)] bg-[var(--zy-chip)] px-2.5 text-[11px] font-semibold text-[var(--zy-blue-2)] transition hover:brightness-110 disabled:opacity-40"
          >
            <ZIcon name="sparkles" size={13} />
            aksi
          </button>
        )}
        <button
          type="button"
          onClick={onSegarkan}
          disabled={muat}
          className="flex h-[30px] items-center gap-1.5 rounded-[7px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-2.5 text-[11px] text-[var(--zy-mute)] transition hover:text-[var(--zy-ink)] disabled:opacity-50"
        >
          <ZIcon name="refresh" size={13} />
          {muat ? "memuat" : "muat ulang"}
        </button>
        <button
          type="button"
          onClick={onTema}
          aria-label="Ganti tema"
          className="grid h-[30px] w-[30px] place-items-center rounded-[7px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] text-[var(--zy-mute)] transition hover:text-[var(--zy-ink)]"
        >
          <ZIcon name={tema === "dark" ? "sun" : "moon"} size={14} />
        </button>
      </div>
    </header>
  );
}

/* ---------- sidebar proyek ---------- */

export function SideProyek({
  daftar, dipilih, onPick, cari, setCari, onUnggah, unggah,
  pilih = [], togglePilih, pilihSemua, kosongkanPilih, onHapusTerpilih, hapus,
  buka = false, onTutup, katalogMap = {},
}) {
  const inputRef = useRef(null);
  const [konfirmasi, setKonfirmasi] = useState(false);
  const semuaDipilih = daftar.length > 0 && pilih.length === daftar.length;

  useEffect(() => {
    if (!buka) return;
    const esc = (e) => { if (e.key === "Escape") onTutup?.(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [buka, onTutup]);

  async function pilihBerkas(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) await onUnggah(f);
  }

  function pilihDanTutup(nama) {
    onPick(nama);
    onTutup?.();
  }

  return (
    <>
      {buka && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onTutup}
          aria-hidden="true"
        />
      )}
      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 flex w-[85vw] max-w-[300px] shrink-0 flex-col border-r border-[var(--zy-hair-2)] bg-[var(--zy-chrome)] transition-transform duration-200",
          "lg:static lg:z-auto lg:w-[248px] lg:max-w-none lg:translate-x-0 lg:transition-none",
          buka ? "translate-x-0" : "-translate-x-full",
        ].join(" ")}
      >
        <div className="flex h-14 shrink-0 items-center gap-2 border-b border-[var(--zy-hair-3)] px-4">
          <ZIcon name="filetext" size={14} />
          <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--zy-ink-2)]">
            proyek
          </span>
          <span className="ml-auto rounded-md border border-[var(--zy-badge-line)] bg-[var(--zy-badge-bg)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--zy-badge-fg)]">
            {daftar.length}
          </span>
          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup daftar proyek"
            className="grid h-7 w-7 place-items-center rounded-md border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] text-[var(--zy-mute)] transition hover:text-[var(--zy-ink)] lg:hidden"
          >
            <ZIcon name="close" size={13} />
          </button>
        </div>

      <div className="shrink-0 px-3 py-2.5">
        <div className="flex items-center gap-2 rounded-[7px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-2.5">
          <ZIcon name="search" size={12} />
          <input
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="cari proyek"
            className="h-7 w-full bg-transparent text-[11.5px] text-[var(--zy-ink)] outline-none placeholder:text-[var(--zy-micro-2)]"
          />
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".zip,application/zip"
          onChange={pilihBerkas}
          className="hidden"
          aria-label="unggah zip proyek"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={unggah?.aktif}
          className="mt-2 flex h-8 w-full items-center justify-center gap-1.5 rounded-[7px] border border-dashed border-[var(--zy-btn-line)] bg-[var(--zy-btn)] text-[11px] font-semibold text-[var(--zy-ink-2)] transition-colors hover:border-[var(--zy-blue-2)] hover:text-[var(--zy-ink)] disabled:opacity-60"
        >
          {unggah?.aktif ? (
            <>
              <span className="zy-ping h-1.5 w-1.5 rounded-full bg-[var(--zy-blue-2)]" />
              mengunggah…
            </>
          ) : (
            <>
              <ZIcon name="uplink" size={12} />
              unggah zip
            </>
          )}
        </button>
        {unggah?.galat && (
          <p className="mt-1.5 text-[10px] leading-snug text-[var(--zy-bad-text)]">{unggah.galat}</p>
        )}
      </div>

      <nav className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
        {daftar.length > 0 && (
          <div className="mb-1 flex items-center gap-2 px-1.5 py-1">
            <button
              type="button"
              onClick={pilihSemua}
              aria-label={semuaDipilih ? "batalkan pilih semua" : "pilih semua proyek"}
              title={semuaDipilih ? "batalkan pilih semua" : "pilih semua"}
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors"
              style={{
                borderColor: semuaDipilih ? "var(--zy-blue-2)" : "var(--zy-btn-line)",
                background: semuaDipilih ? "var(--zy-blue-2)" : "transparent",
              }}
            >
              {semuaDipilih && (
                <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" aria-hidden="true">
                  <path d="M2 6.2 4.6 8.8 10 3.4" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
            </button>
            <span className="text-[10px] font-semibold uppercase tracking-[0.05em] text-[var(--zy-micro)]">
              {pilih.length > 0 ? `${pilih.length} dipilih` : "pilih semua"}
            </span>
            {pilih.length > 0 && (
              <button
                type="button"
                onClick={kosongkanPilih}
                className="ml-auto text-[10px] text-[var(--zy-micro)] transition-colors hover:text-[var(--zy-ink-2)]"
              >
                batal
              </button>
            )}
          </div>
        )}

        {daftar.length === 0 && (
          <p className="px-3 py-6 text-[11px] leading-relaxed text-[var(--zy-micro)]">
            belum ada proyek di <code className="font-mono text-[var(--zy-mute)]">~/mf-proyek</code>
          </p>
        )}
        {daftar.map((p) => {
          const aktif = p.nama === dipilih;
          const dicentang = pilih.includes(p.nama);
          const db = katalogMap?.[p.nama];
          return (
            <div
              key={p.nama}
              className={[
                "group mb-0.5 flex w-full items-start gap-2 rounded-[7px] px-1.5 py-2 transition",
                aktif
                  ? "text-[var(--zy-ink)]"
                  : "text-[var(--zy-nav-idle)] hover:bg-[var(--zy-hover)] hover:text-[var(--zy-ink-2)]",
              ].join(" ")}
              style={aktif ? { background: "var(--zy-active-bg)", boxShadow: "inset 0 0 0 1px var(--zy-active-line)" } : undefined}
            >
              <input
                type="checkbox"
                checked={dicentang}
                onChange={() => togglePilih(p.nama)}
                aria-label={`pilih ${p.nama}`}
                className="mt-[3px] h-3.5 w-3.5 shrink-0 cursor-pointer accent-[var(--zy-blue-2)]"
              />
              <button
                type="button"
                onClick={() => pilihDanTutup(p.nama)}
                className="flex min-w-0 flex-1 items-start gap-2 text-left"
              >
                <span
                  className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ background: aktif ? "var(--zy-blue-2)" : "var(--zy-hair-hi)" }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11.5px] leading-snug">
                    {db?.judul || p.nama}
                  </span>
                  {db?.judul && (
                    <span className="mt-0.5 block truncate font-mono text-[9px] text-[var(--zy-micro-2)]">
                      {p.nama}
                    </span>
                  )}
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 font-mono text-[9.5px] text-[var(--zy-micro-2)]">
                    {db?.durasi != null ? (
                      <span>{Math.round(db.durasi)}s</span>
                    ) : (
                      <span>{(p.ukuran / 1024).toFixed(1)} kb</span>
                    )}
                    {db?.jumlah_adegan > 0 && <span>· {db.jumlah_adegan} adegan</span>}
                    {db?.jumlah_frame > 0 && <span>· {db.jumlah_frame} f</span>}
                    {db?.jumlah_kata > 0 && <span className="text-[var(--zy-ok-text)]">· {db.jumlah_kata} kata</span>}
                    {db?.ada_vo && <span className="text-[var(--zy-cyan)]">· vo</span>}
                    {db?.ada_video && <span className="text-[var(--zy-cyan)]">· mp4</span>}
                  </span>
                </span>
              </button>
            </div>
          );
        })}
      </nav>

      {(pilih.length > 0 || hapus?.galat || hapus?.sukses) && (
        <div className="shrink-0 border-t border-[var(--zy-hair-3)] px-3 py-2.5">
          {hapus?.galat && (
            <p className="mb-1.5 text-[10px] leading-snug text-[var(--zy-bad-text)]">{hapus.galat}</p>
          )}
          {hapus?.sukses && (
            <p className="mb-1.5 text-[10px] leading-snug text-[var(--zy-ok-text)]">{hapus.sukses}</p>
          )}
          {pilih.length > 0 && (
            <button
              type="button"
              onClick={() => setKonfirmasi(true)}
              disabled={hapus?.aktif}
              className="flex h-8 w-full items-center justify-center gap-1.5 rounded-[7px] border text-[11px] font-semibold transition-colors disabled:opacity-60"
              style={{ borderColor: "var(--zy-bad-line, #5a2a2a)", background: "var(--zy-bad-bg, #2a1414)", color: "var(--zy-bad-text, #ff8b8b)" }}
            >
              {hapus?.aktif ? (
                <>
                  <span className="zy-ping h-1.5 w-1.5 rounded-full bg-current" />
                  menghapus…
                </>
              ) : (
                <>hapus {pilih.length} proyek</>
              )}
            </button>
          )}
        </div>
      )}

      <DialogKonfirmasi
        buka={konfirmasi}
        jumlah={pilih.length}
        nama={pilih}
        onBatal={() => setKonfirmasi(false)}
        onYa={async () => { setKonfirmasi(false); await onHapusTerpilih(); }}
      />
      </aside>
    </>
  );
}

/* ---------- dialog konfirmasi hapus ---------- */

function DialogKonfirmasi({ buka, jumlah, nama, onBatal, onYa }) {
  useEffect(() => {
    if (!buka) return;
    const esc = (e) => { if (e.key === "Escape") onBatal(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [buka, onBatal]);

  if (!buka) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="judul-hapus"
      onClick={onBatal}
    >
      <div
        className="w-full max-w-sm rounded-xl border border-[var(--zy-hair-2)] bg-[var(--zy-chrome)] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="judul-hapus" className="text-[13px] font-bold text-[var(--zy-ink)]">
          hapus {jumlah} proyek?
        </h2>
        <p className="mt-1 text-[11px] leading-relaxed text-[var(--zy-ink-2)]">
          Folder proyek dihapus permanen dari <code className="font-mono">~/mf-proyek</code>. Tidak bisa dibatalkan.
        </p>
        <ul className="mt-2 max-h-32 overflow-y-auto rounded-md border border-[var(--zy-hair-3)] bg-[var(--zy-panel-2,var(--zy-btn))] px-2 py-1.5 font-mono text-[10px] leading-relaxed text-[var(--zy-mute)]">
          {nama.map((n) => <li key={n} className="truncate">· {n}</li>)}
        </ul>
        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={onBatal}
            autoFocus
            className="h-8 rounded-[7px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-3 text-[11px] font-semibold text-[var(--zy-ink-2)] hover:text-[var(--zy-ink)]"
          >
            batal
          </button>
          <button
            type="button"
            onClick={onYa}
            className="h-8 rounded-[7px] border px-3 text-[11px] font-semibold"
            style={{ borderColor: "var(--zy-bad-line, #5a2a2a)", background: "var(--zy-bad-bg, #2a1414)", color: "var(--zy-bad-text, #ff8b8b)" }}
          >
            ya, hapus
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- panel kaca ---------- */

export function Kaca({ judul, aksi, seed = 0, className = "", children, padat }) {
  return (
    <section
      className={[
        "zy-glass relative min-w-0 overflow-hidden rounded-xl border border-[var(--zy-hair)]",
        className,
      ].join(" ")}
    >
      <ZBubbles seed={seed} count={4} sizeScale={1.5} />
      <div className="relative z-10 flex h-full min-h-0 flex-col">
        {judul && (
          <header className="flex h-9 shrink-0 items-center gap-2 border-b border-[var(--zy-hair-3)] px-3">
            <span className="font-mono text-[9.5px] uppercase tracking-[0.22em] text-[var(--zy-micro)]">
              {judul}
            </span>
            <div className="ml-auto flex items-center gap-1.5">{aksi}</div>
          </header>
        )}
        <div className={padat ? "min-h-0 flex-1" : "min-h-0 flex-1 overflow-auto p-3"}>
          {children}
        </div>
      </div>
    </section>
  );
}

/* ---------- preview ---------- */

const FPS = 30;

export function Preview({ src, detik, main, onMain, persen, onScrub, durasi, segmen, segmenAktif, rasio }) {
  const refIframe = useRef(null);
  const refBungkus = useRef(null);
  const [putar, setPutar] = useState(false);

  // rasio video ikut proyek (16:9 landscape, 9:16 portrait). Default 9:16 kalau tidak ada.
  const rasioCss = (rasio || "9:16").replace(":", " / ");
  const [rasioAngka] = useState(() => {
    const [a, b] = (rasio || "9:16").split(":").map(Number);
    return b > 0 ? a / b : 9 / 16;
  });

  // iframe adalah replaced element: aspect-ratio + width:100% + height:auto tetap memakai
  // ukuran intrinsik canvas (1080x1920) dan meluber keluar wadah, jadi yang terlihat cuma
  // potongan atas (frame seolah hilang). CSS tak bisa menyelesaikan ini karena wadah flex
  // bertinggi tetap. Jadi ukur wadah lalu hitung lebar maksimum yang muat dua-duanya.
  const [kotak, setKotak] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = refBungkus.current;
    if (!el) return;
    const ukur = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setKotak({ w: r.width, h: r.height });
    };
    ukur();
    // getBoundingClientRect sekali di mount sering masih 0 (flex-1 belum terukur),
    // jadi ukur lagi di frame berikutnya + tiap resize.
    const raf = requestAnimationFrame(ukur);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(ukur) : null;
    ro?.observe(el);
    window.addEventListener("resize", ukur);
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("resize", ukur);
    };
  }, []);
  const ukuran = (() => {
    if (!kotak.w || !kotak.h) return null;
    const w = Math.min(kotak.w, kotak.h * rasioAngka);
    return { width: w, height: w / rasioAngka };
  })();

  // scene.html mengekspos window.MF = {play, seek, tl}. Kirim perintah ke iframe.
  const mf = () => {
    try { return refIframe.current?.contentWindow?.MF || null; } catch { return null; }
  };
  const alih = () => {
    const m = mf();
    if (!m) return;
    if (putar) { m.tl.pause(); setPutar(false); }
    else { m.play(); setPutar(true); }
  };
  const awal = () => {
    const m = mf();
    if (!m) return;
    m.seek(0); setPutar(false);
  };
  // layar penuh: di HP video 16:9 cuma dapat ~200px, fullscreen satu-satunya cara lihat jelas
  const layarPenuh = () => {
    const el = refBungkus.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.().catch(() => {});
  };
  const total = durasi || 0;
  const frame = Math.floor(detik * FPS);
  const totalFrame = Math.floor(total * FPS);
  const idx = segmen?.length ? segmen.findIndex((s) => s.mulai === segmenAktif?.mulai) + 1 : 0;
  const sisaFrame = Math.max(0, totalFrame - frame);

  return (
    <Kaca
      judul="pratinjau · scene.html"
      seed={1}
      padat
      className="shrink-0"
      aksi={
        <>
          <span className="font-mono text-[10px] tabular-nums text-[var(--zy-mute)]">
            {detik.toFixed(2)} / {total ? total.toFixed(0) : "?"} s
          </span>
          <span className="rounded border border-[var(--zy-chip-line)] bg-[var(--zy-chip)] px-1.5 py-0.5 font-mono text-[9.5px] tabular-nums text-[var(--zy-micro)]">
            f{frame}
          </span>
          <button
            type="button"
            onClick={layarPenuh}
            title="layar penuh"
            className="flex h-6 items-center gap-1 rounded-[6px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-2 text-[10px] text-[var(--zy-ink-2)] transition hover:text-[var(--zy-ink)]"
          >
            <ZIcon name="expand" size={11} />
            penuh
          </button>
          <button
            type="button"
            onClick={alih}
            title={putar ? "pause" : "putar dengan audio"}
            className="flex h-6 items-center gap-1 rounded-[6px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-2 text-[10px] text-[var(--zy-ink-2)] transition hover:text-[var(--zy-ink)]"
          >
            <span className="font-mono text-[9px]">{putar ? "❚❚" : "▶"}</span>
            {putar ? "pause" : "putar"}
          </button>
          <button
            type="button"
            onClick={awal}
            title="mulai dari detik 0"
            className="flex h-6 items-center rounded-[6px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-2 text-[10px] text-[var(--zy-ink-2)] transition hover:text-[var(--zy-ink)]"
          >
            ↺
          </button>
          <button
            type="button"
            onClick={onMain}
            className="flex h-6 items-center gap-1 rounded-[6px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-2 text-[10px] text-[var(--zy-ink-2)] transition hover:text-[var(--zy-ink)]"
          >
            <ZIcon name={main ? "close" : "sparkles"} size={11} />
            {main ? "stop" : "main"}
          </button>
        </>
      }
    >
      <div className="flex h-full min-h-0 flex-col">
        <div
          ref={refBungkus}
          className="relative flex min-h-0 flex-1 items-center justify-center bg-[var(--zy-canvas)] [&:fullscreen]:bg-black"
          /* flex-1 pada kolom bertinggi sisa bisa runtuh ke 0 saat panel lain menghabiskan
             tinggi, lalu iframe hidden -> wadah 0 -> observer ukur 0 -> tetap hidden
             (deadlock). Patok tinggi minimum supaya lingkaran setan itu tak terjadi. */
          style={{ minHeight: 420 }}
        >
          {src && (
            <div
              className="relative"
              style={ukuran ? { width: ukuran.width, height: ukuran.height } : { display: "none" }}
            >
              <iframe
                key={src.split("?")[0]}
                ref={refIframe}
                src={src}
                title="pratinjau adegan"
                className="mf-pratinjau absolute inset-0 h-full w-full border-0"
                sandbox="allow-scripts allow-same-origin"
              />
            </div>
          )}
          {/* penanda frame: garis tiap 1 detik, tebal tiap 5 detik, plus playhead */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-[var(--zy-canvas)]/70 backdrop-blur-[2px]">
            {total > 0 &&
              Array.from({ length: Math.floor(total) + 1 }, (_, d) => (
                <span
                  key={d}
                  className="absolute bottom-0 w-px"
                  style={{
                    left: `${(d / total) * 100}%`,
                    height: d % 5 === 0 ? "10px" : "5px",
                    background: d % 5 === 0 ? "var(--zy-hair-hi)" : "var(--zy-hair-2)",
                  }}
                />
              ))}
            {total > 0 && (
              <span
                className="absolute bottom-0 w-[2px]"
                style={{
                  left: `${Math.min(100, (detik / total) * 100)}%`,
                  height: "12px",
                  background: "var(--zy-blue-2)",
                  boxShadow: "0 0 6px var(--zy-blue-2)",
                }}
              />
            )}
          </div>
        </div>

        {/* detail frame */}
        <div className="grid shrink-0 grid-cols-2 gap-x-3 gap-y-1 border-t border-[var(--zy-hair-3)] px-3 py-2 sm:grid-cols-4">
          {[
            ["frame", `${frame} / ${totalFrame || "?"}`],
            ["fps", String(FPS)],
            ["segmen", segmen?.length ? `${idx > 0 ? idx : "-"} / ${segmen.length}` : "-"],
            ["sisa", `${(sisaFrame / FPS).toFixed(2)} s`],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0">
              <p className="font-mono text-[8.5px] uppercase tracking-[0.08em] text-[var(--zy-micro-2)]">{k}</p>
              <p className="truncate font-mono text-[10.5px] tabular-nums text-[var(--zy-ink-2)]">{v}</p>
            </div>
          ))}
        </div>

        {segmenAktif && (
          <div className="flex shrink-0 items-center gap-2 border-t border-[var(--zy-hair-3)] px-3 py-1.5">
            <span className="shrink-0 rounded border border-[var(--zy-badge-line)] bg-[var(--zy-badge-bg)] px-1.5 py-0.5 font-mono text-[9.5px] text-[var(--zy-badge-fg)]">
              {segmenAktif.label}
            </span>
            <span className="min-w-0 flex-1 truncate text-[10.5px] text-[var(--zy-ink-2)]">
              {segmenAktif.ket || "tanpa keterangan"}
            </span>
            <span className="shrink-0 font-mono text-[9.5px] tabular-nums text-[var(--zy-micro-2)]">
              {segmenAktif.mulai}–{segmenAktif.selesai}s
            </span>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-2 border-t border-[var(--zy-hair-3)] px-3 py-2">
          <input
            type="range"
            min={0}
            max={durasi || 1}
            step={0.05}
            value={detik}
            onChange={(e) => onScrub(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[var(--zy-hair-hi)] accent-[var(--zy-blue-2)]"
            style={{
              background: `linear-gradient(to right, var(--zy-blue-2) ${persen}%, var(--zy-hair-2) ${persen}%)`,
            }}
          />
        </div>
      </div>
    </Kaca>
  );
}

/* ---------- timeline ---------- */

export function Timeline({ segmen, detik, durasi, onLompat, aktif }) {
  return (
    <Kaca
      judul="timeline adegan"
      seed={2}
      aksi={
        <span className="font-mono text-[10px] text-[var(--zy-micro)]">
          {segmen.length} segmen terdeteksi
        </span>
      }
    >
      {segmen.length === 0 ? (
        <p className="text-[11px] leading-relaxed text-[var(--zy-micro)]">
          belum ada segmen. timeline diparse dari komentar
          <code className="mx-1 font-mono text-[var(--zy-mute)]">/* S4 (35-48): judul */</code>
          + pemanggilan <code className="font-mono text-[var(--zy-mute)]">seg(t, X)</code> di
          <code className="mx-1 font-mono text-[var(--zy-mute)]">scene.html</code>
        </p>
      ) : (
        <>
          <div className="relative mb-2.5 h-1.5 overflow-hidden rounded-full bg-[var(--zy-hair-2)]">
            <div
              className="absolute inset-y-0 left-0 rounded-full"
              style={{ width: `${durasi ? (detik / durasi) * 100 : 0}%`, background: "linear-gradient(90deg, var(--zy-blue-deep), var(--zy-cyan))" }}
            />
          </div>
          <ul className="space-y-0.5">
            {segmen.map((s) => {
              const ini = aktif && aktif.label === s.label && aktif.mulai === s.mulai;
              return (
                <li key={`${s.label}-${s.mulai}`}>
                  <button
                    type="button"
                    onClick={() => onLompat(s.mulai)}
                    className={[
                      "flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-left transition",
                      ini ? "bg-[var(--zy-blue-soft)]" : "hover:bg-[var(--zy-hover)]",
                    ].join(" ")}
                  >
                    <span
                      className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[9.5px]"
                      style={{
                        borderColor: ini ? "var(--zy-blue-chip-line)" : "var(--zy-chip-line)",
                        background: ini ? "var(--zy-badge-bg)" : "var(--zy-chip)",
                        color: ini ? "var(--zy-badge-fg)" : "var(--zy-micro)",
                      }}
                    >
                      {s.label}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[11px] text-[var(--zy-ink-2)]">
                      {s.ket || "tanpa keterangan"}
                    </span>
                    <span className="shrink-0 font-mono text-[9.5px] tabular-nums text-[var(--zy-micro-2)]">
                      {s.mulai.toFixed(0)}–{s.selesai.toFixed(0)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Kaca>
  );
}

/* ---------- naskah ---------- */

export function Naskah({ naskah, detik, onLompat, adeganAktif }) {
  if (!naskah || !naskah.adegan.length) {
    return (
      <Kaca judul="naskah" seed={21}>
        <p className="py-4 text-center text-[11px] text-[var(--zy-ink-3)]">
          naskah.md belum ada
        </p>
      </Kaca>
    );
  }

  return (
    <Kaca
      judul="naskah"
      seed={21}
      aksi={
        <span className="font-mono text-[9.5px] tabular-nums text-[var(--zy-micro)]">
          {naskah.jumlah_adegan} adegan · {naskah.total_kata} kata
        </span>
      }
      className="min-h-0"
    >
      <ol className="flex flex-col gap-1.5">
        {naskah.adegan.map((a) => {
          const aktif = adeganAktif?.no === a.no;
          return (
            <li key={a.no}>
              <button
                type="button"
                onClick={() => onLompat(a.mulai)}
                aria-current={aktif ? "true" : undefined}
                className={[
                  "w-full rounded-lg border px-2.5 py-2 text-left transition-colors",
                  aktif
                    ? "border-[var(--zy-aksen)] bg-[var(--zy-aktif)]"
                    : "border-[var(--zy-hair-3)] hover:border-[var(--zy-hair-2)] hover:bg-[var(--zy-hover)]",
                ].join(" ")}
              >
                <span className="flex items-baseline gap-2">
                  <span className="font-mono text-[9px] tabular-nums text-[var(--zy-micro)]">
                    S{String(a.no).padStart(2, "0")}
                  </span>
                  <span className="font-mono text-[9px] tabular-nums text-[var(--zy-ink-3)]">
                    {a.mulai.toFixed(1)}–{a.selesai.toFixed(1)}s
                  </span>
                </span>
                <span className="mt-1 block text-[11.5px] leading-snug text-[var(--zy-ink-2)]">
                  {a.teks}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </Kaca>
  );
}

/* ---------- status pipeline ---------- */

const CEK = [
  ["scene", "scene.html"],
  ["kata", "kata.js (sync kata)", "kata-buat"],
  ["naskah", "naskah.md"],
  ["proyek_json", "proyek.json", "proyek-json"],
  ["vo_terdaftar", "VO terdaftar di scene", "vo"],
  ["peristiwa", "peristiwa (timeline event)", "peristiwa"],
  ["puncak", "puncak (klimaks sinkron)", "puncak"],
];

export function StatusPipeline({ status, vo, kata, berkas, gaya, onBuat, buat }) {
  if (!status) return null;
  const audioOk = status.audio_mp3 > 0;

  return (
    <Kaca judul="status langkah" seed={3}>
      <ul className="space-y-1">
        <li className="flex items-center gap-2 text-[11px]">
          <span
            className="grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[4px] text-[8px] font-bold"
            style={{
              background: audioOk ? "rgba(16,185,129,0.16)" : "rgba(245,158,11,0.14)",
              color: audioOk ? "var(--zy-ok-text)" : "var(--zy-amber)",
              boxShadow: `inset 0 0 0 1px ${audioOk ? "rgba(16,185,129,0.34)" : "rgba(245,158,11,0.32)"}`,
            }}
          >
            {audioOk ? "✓" : "!"}
          </span>
          <span className={audioOk ? "text-[var(--zy-ink-2)]" : "text-[var(--zy-amber)]"}>
            audio VO ({status.audio_mp3} mp3)
          </span>
          <span className="ml-auto flex shrink-0 items-center gap-1">
            <button
              type="button"
              disabled={!!(buat?.aktif)}
              onClick={() => onBuat("vo-buat")}
              title="generate VO lewat Edge TTS (gratis, 0 kredit)"
              className={[
                "rounded-[5px] border px-1.5 py-0.5 font-mono text-[9px] transition",
                buat?.aktif === "vo-buat"
                  ? "border-[var(--zy-blue-chip-line)] bg-[var(--zy-badge-bg)] text-[var(--zy-badge-fg)]"
                  : "border-[var(--zy-btn-line)] bg-[var(--zy-btn)] text-[var(--zy-mute)] hover:text-[var(--zy-ink)] disabled:opacity-40",
              ].join(" ")}
            >
              {buat?.aktif === "vo-buat" ? "bikin VO…" : "bikin VO · edge"}
            </button>
            <button
              type="button"
              disabled={!!(buat?.aktif)}
              onClick={() => onBuat("vo-kredit")}
              title="estimasi kredit TTS, tidak memotong saldo"
              className="rounded-[5px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--zy-micro)] transition hover:text-[var(--zy-ink)] disabled:opacity-40"
            >
              {buat?.aktif === "vo-kredit" ? "hitung…" : "kredit"}
            </button>
            <button
              type="button"
              disabled={!!(buat?.aktif)}
              onClick={() => onBuat("vo")}
              title="daftarkan mp3 yang sudah ada ke SCENE.audio.vo"
              className="rounded-[5px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--zy-micro)] transition hover:text-[var(--zy-ink)] disabled:opacity-40"
            >
              {buat?.aktif === "vo" ? "daftar…" : "daftar"}
            </button>
          </span>
        </li>
        {CEK.map(([kunci, label, langkah]) => {
          const ada = status[kunci];
          const jalan = buat?.aktif === langkah;
          return (
            <li key={kunci} className="flex items-center gap-2 text-[11px]">
              <span
                className="grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[4px] text-[8px] font-bold"
                style={{
                  background: ada ? "rgba(16,185,129,0.16)" : "var(--zy-chip)",
                  color: ada ? "var(--zy-ok-text)" : "var(--zy-micro-2)",
                  boxShadow: `inset 0 0 0 1px ${ada ? "rgba(16,185,129,0.34)" : "var(--zy-chip-line)"}`,
                }}
              >
                {ada ? "✓" : "–"}
              </span>
              <span className={`min-w-0 flex-1 truncate ${ada ? "text-[var(--zy-ink-2)]" : "text-[var(--zy-micro)]"}`}>
                {label}
              </span>
              {langkah && (
                <button
                  type="button"
                  disabled={jalan || (buat?.aktif && buat.aktif !== "")}
                  onClick={() => onBuat(langkah)}
                  title={ada ? "buat ulang" : "generate sekarang"}
                  className={[
                    "shrink-0 rounded-[5px] border px-1.5 py-0.5 font-mono text-[9px] transition",
                    jalan
                      ? "border-[var(--zy-blue-chip-line)] bg-[var(--zy-badge-bg)] text-[var(--zy-badge-fg)]"
                      : "border-[var(--zy-btn-line)] bg-[var(--zy-btn)] text-[var(--zy-mute)] hover:text-[var(--zy-ink)] disabled:opacity-40",
                  ].join(" ")}
                >
                  {jalan ? "…" : ada ? "ulang" : "buat"}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {buat?.aktif && (
        <div className="mt-2 flex items-center gap-2 rounded-[6px] border border-[var(--zy-blue-chip-line)] bg-[var(--zy-badge-bg)] px-2.5 py-2">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--zy-blue)] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--zy-blue)]" />
          </span>
          <span className="font-mono text-[9.5px] text-[var(--zy-ink-2)]">
            {buat.aktif === "vo-buat"
              ? buat.progres
                ? `${buat.progres.mp3_total}${buat.progres.target_vo ? `/${buat.progres.target_vo}` : ""} VO` +
                  (buat.progres.berjalan ? " · jalan di latar belakang" : " · rampung") +
                  (buat.progres.terakhir ? ` · ${buat.progres.terakhir.slice(0, 80)}` : "")
                : "menyiapkan generate VO…"
              : buat.aktif === "kata-buat"
                ? buat.progres
                  ? `${buat.progres.kata ?? 0} kata` +
                    (buat.progres.berjalan ? " · transkripsi jalan di latar belakang" : " · rampung") +
                    (buat.progres.terakhir ? ` · ${buat.progres.terakhir.slice(0, 80)}` : "")
                  : "menyiapkan transkripsi kata…"
                : buat.aktif === "vo-kredit"
                ? "menghitung estimasi kredit…"
                : buat.aktif === "vo"
                  ? "mendaftarkan mp3 ke SCENE.audio.vo…"
                  : buat.aktif === "peristiwa"
                    ? "menandai peristiwa…"
                    : "memproses…"}
          </span>
        </div>
      )}

      {buat?.aktif === "vo-buat" && buat.progres?.mp3?.length > 0 && (
        <ul className="mt-1.5 max-h-28 space-y-0.5 overflow-auto rounded-[6px] border border-[var(--zy-hair-3)] bg-[var(--zy-chip)] p-2 font-mono text-[9px] leading-snug text-[var(--zy-mute)]">
          {buat.progres.mp3.map((b, i) => (
            <li key={i} className="break-words">{b}</li>
          ))}
        </ul>
      )}

      {buat?.rinci?.length > 0 && (
        <ul className="mt-2 max-h-40 space-y-0.5 overflow-auto rounded-[6px] border border-[var(--zy-hair-3)] bg-[var(--zy-chip)] p-2 font-mono text-[9.5px] leading-snug text-[var(--zy-ink-2)]">
          {buat.rinci.map((b, i) => (
            <li key={i} className="break-words">{b}</li>
          ))}
        </ul>
      )}

      {vo?.total > 0 && (
        <div className="mt-2 rounded-[6px] border border-[var(--zy-hair-3)] bg-[var(--zy-chip)] p-2">
          <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[9px] text-[var(--zy-mute)]">
            <span className="text-[var(--zy-ink)]">VO PER ADEGAN</span>
            <span>ada {vo.ada}/{vo.total}</span>
            {vo.belum > 0 ? (
              <span className="text-[var(--zy-warn,#F9A826)]">belum: {vo.belum} adegan · {vo.kredit_belum} kredit</span>
            ) : (
              <span className="text-[var(--zy-ok,#3FBF7F)]">lengkap</span>
            )}
          </div>
          <ul className="max-h-44 space-y-0.5 overflow-auto font-mono text-[9px] leading-snug">
            {vo.judul && (
              <li className="flex gap-1.5 text-[var(--zy-mute)]">
                <span className="w-8 shrink-0 text-right">00</span>
                <span className="w-3 shrink-0 text-[var(--zy-ok,#3FBF7F)]">✓</span>
                <span className="truncate">judul pembuka</span>
              </li>
            )}
            {vo.adegan.map((a) => (
              <li key={a.no} className="flex gap-1.5">
                <span className="w-8 shrink-0 text-right text-[var(--zy-micro)]">{String(a.no).padStart(2, "0")}</span>
                <span className={`w-3 shrink-0 ${a.ada ? "text-[var(--zy-ok,#3FBF7F)]" : "text-[var(--zy-warn,#F9A826)]"}`}>
                  {a.ada ? "✓" : "×"}
                </span>
                <span className={`w-12 shrink-0 ${a.ada ? "text-[var(--zy-mute)]" : "text-[var(--zy-warn,#F9A826)]"}`}>
                  {a.status === "cocok" ? "ok" : a.status === "teks berubah" ? "berubah" : a.ada ? "ada" : "kosong"}
                </span>
                <span className="truncate text-[var(--zy-ink-2)]" title={a.teks}>{a.teks}</span>
              </li>
            ))}
          </ul>
          {vo.belum > 0 && (
            <div className="mt-1.5 font-mono text-[9px] text-[var(--zy-mute)]">
              belum ada VO: adegan {vo.belum_nomor.join(", ")}
            </div>
          )}
        </div>
      )}
      {buat?.galat && (
        <p
          className="mt-2 rounded-[6px] px-2 py-1.5 text-[10px] leading-snug"
          style={{
            border: "1px solid rgba(245,158,11,0.32)",
            background: "rgba(245,158,11,0.14)",
            color: "var(--zy-amber)",
          }}
        >
          {buat.galat}
        </p>
      )}
      {buat?.sukses && !buat.galat && (
        <p className="mt-2 font-mono text-[9.5px] text-[var(--zy-ok-text)]">✓ {buat.sukses} dibuat</p>
      )}

      <div className="mt-3 space-y-1.5 border-t border-[var(--zy-hair-3)] pt-2.5">
        <Baris k="durasi" v={status.video ? "sudah render" : "belum render"} />
        {kata && (
          <Baris
            k="sync kata"
            v={`${kata.jumlah} kata · ${
              typeof kata.awal === "number" && typeof kata.akhir === "number"
                ? `${kata.awal.toFixed(1)}–${kata.akhir.toFixed(1)} s`
                : "timestamp tidak terbaca"
            }`}
          />
        )}
        {gaya && <Baris k="gaya tersedia" v={`${gaya.length} resep`} />}
        {berkas?.length > 0 && <Baris k="berkas" v={`${berkas.length} file`} />}
      </div>
    </Kaca>
  );
}

function Baris({ k, v }) {
  return (
    <div className="flex items-baseline gap-2 text-[10.5px]">
      <span className="shrink-0 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[var(--zy-micro-2)]">{k}</span>
      <span className="min-w-0 flex-1 truncate text-right text-[var(--zy-mute)]">{v}</span>
    </div>
  );
}

/* ---------- meta proyek ---------- */

export function MetaProyek({ detail }) {
  if (!detail) return null;
  const { meta, berkas } = detail;
  return (
    <Kaca judul="berkas proyek" seed={4}>
      <dl className="space-y-1.5">
        <Baris k="judul" v={meta.judul} />
        <Baris k="rasio" v={meta.rasio} />
        <Baris k="durasi" v={meta.durasi ? `${meta.durasi} detik` : "?"} />
        <Baris k="baris" v={`${meta.baris} baris scene`} />
      </dl>
      <ul className="mt-2.5 space-y-0.5 border-t border-[var(--zy-hair-3)] pt-2.5">
        {berkas?.map((b) => (
          <li key={b.nama} className="flex items-baseline gap-2 text-[10.5px]">
            <ZIcon name="filetext" size={10} />
            <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-[var(--zy-mute)]">{b.nama}</span>
            <span className="shrink-0 font-mono text-[9.5px] tabular-nums text-[var(--zy-micro-2)]">
              {(b.ukuran / 1024).toFixed(1)} kb
            </span>
          </li>
        ))}
      </ul>
    </Kaca>
  );
}

/* ---------- keadaan kosong / galat ---------- */

export function Napas({ teks = "memuat proyek" }) {
  return (
    <div className="flex items-center gap-2.5 px-1 py-2">
      <span className="relative flex h-2 w-2">
        <span className="zy-ping absolute inline-flex h-full w-full rounded-full bg-[var(--zy-blue-2)]" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--zy-blue)]" />
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--zy-micro)]">{teks}</span>
    </div>
  );
}

export function Galat({ pesan }) {
  return (
    <div className="rounded-lg border border-[var(--zy-amber)]/40 bg-[var(--zy-amber)]/10 px-3 py-2 text-[11px] text-[var(--zy-amber)]">
      {pesan}
    </div>
  );
}
