import { useState } from "react";
import {
  Bingkai, Galat, Kaca, Kolom, MetaProyek, Naskah, Napas, Preview,
  SideProyek, StatusPipeline, Timeline, Topbar,
} from "./bagian.jsx";
import { RenderLokal } from "./RenderLokal.jsx";
import { ModalAksi } from "./ModalAksi.jsx";
import ModalScanZip from "./ModalScanZip.jsx";
import { useAksi } from "./use-aksi.js";

/** Editor visual: preview scene.html + timeline + naskah + status langkah. Render doang. */
export function Halaman(props) {
  const {
    saring, dipilih, setDipilih, detail, skill, muat, galat,
    detik, setDetik, main, toggleMain, persen, segmenAktif,
    naskah, adeganAktif, buat, buatLangkah,
    unggah, kirimZip, pindai, terapkanZip, tutupPindai,
    pilih, togglePilih, pilihSemua, kosongkanPilih, hapusTerpilih, hapus,
    cari, setCari, segarkan, srcPratinjau, katalog,
    tema, toggleTema, naikkanRakit,
  } = props;

  // peta nama -> baris DB, biar sidebar bisa tampilkan judul/durasi/frame tanpa fetch per item
  const katalogMap = Object.fromEntries(
    (katalog?.proyek || []).map((p) => [p.nama, p])
  );

  const durasi = detail?.meta?.durasi;
  const [daftarBuka, setDaftarBuka] = useState(false);

  // aksi lanjutan (intro reusable + speed). Setelah sukses, detail & preview
  // dimuat ulang supaya durasi/timeline yang tampil ikut berubah.
  const aksi = useAksi(dipilih, () => {
    naikkanRakit?.();   // paksa iframe ambil index.html hasil rakit baru
    segarkan?.();
  });

  return (
    <Bingkai>
      <SideProyek
        daftar={saring}
        dipilih={dipilih}
        onPick={setDipilih}
        cari={cari}
        setCari={setCari}
        onUnggah={kirimZip}
        unggah={unggah}
        pilih={pilih}
        togglePilih={togglePilih}
        pilihSemua={pilihSemua}
        kosongkanPilih={kosongkanPilih}
        onHapusTerpilih={hapusTerpilih}
        hapus={hapus}
        buka={daftarBuka}
        onTutup={() => setDaftarBuka(false)}
        katalogMap={katalogMap}
      />

      <Kolom>
        <Topbar
          judul={detail?.meta?.judul || dipilih || "editor motion"}
          sub={`motion-format ${skill?.versi?.replace("# Motion Format ", "") || ""} · ${detail?.meta?.rasio || "9:16"}`}
          tema={tema}
          onTema={toggleTema}
          onSegarkan={segarkan}
          muat={muat}
          onBukaDaftar={() => setDaftarBuka(true)}
          onAksi={aksi.bukaModal}
          aksiAda={Boolean(dipilih)}
        />

        <main className="relative min-h-0 flex-1 overflow-y-auto bg-[var(--zy-canvas)] px-3 py-3 lg:px-5">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: "var(--zy-canvas-glow)" }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex min-h-0 flex-col gap-3 lg:h-full">
            {galat && <Galat pesan={galat} />}
            {muat && !detail && <Napas teks="memuat proyek" />}
            {!muat && !dipilih && !galat && (
              <Napas teks="belum ada proyek di ~/mf-proyek" />
            )}

            {detail && (
              <>
                <Preview
                  src={srcPratinjau}
                  detik={detik}
                  main={main}
                  onMain={toggleMain}
                  persen={persen}
                  onScrub={setDetik}
                  durasi={durasi}
                  segmen={detail.timeline}
                  segmenAktif={segmenAktif}
                  rasio={detail.meta?.rasio}
                />

                <div className="grid shrink-0 grid-cols-1 gap-3 pb-4 xl:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
                  <div className="flex min-h-0 min-w-0 flex-col gap-3">
                    <Timeline
                      segmen={detail.timeline}
                      detik={detik}
                      durasi={durasi}
                      onLompat={setDetik}
                      aktif={segmenAktif}
                    />
                    <Naskah
                      naskah={naskah}
                      detik={detik}
                      onLompat={setDetik}
                      adeganAktif={adeganAktif}
                    />
                  </div>
                  <div className="flex min-w-0 flex-col gap-3">
                    <StatusPipeline
                      status={detail.status}
                      vo={detail.vo}
                      kata={detail.kata}
                      berkas={detail.berkas}
                      gaya={skill?.gaya}
                      buat={buat}
                      onBuat={buatLangkah}
                    />
                    <RenderLokal nama={dipilih} />
                    <MetaProyek detail={detail} />
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </Kolom>

      <ModalAksi nama={dipilih} aksi={aksi} />
      <ModalScanZip
        hasil={pindai?.hasil}
        berkas={pindai?.berkas}
        sibuk={unggah?.aktif}
        onTutup={tutupPindai}
        onTerapkan={terapkanZip}
      />
    </Bingkai>
  );
}

export { Kaca };
