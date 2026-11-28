import { useCallback, useEffect, useState } from "react";
import { ambilAksi, aturSpeed, cabutIntro, pasangIntro } from "./api.js";

/**
 * Logic modal aksi: intro reusable + speed ramp.
 * Nol JSX di sini - komponen cuma render.
 *
 * @param {string|null} nama nama proyek aktif. Ganti proyek -> ringkasan dimuat ulang.
 * @param {(pesan:string)=>void} [onSelesai] dipanggil setelah aksi sukses
 *        (dipakai halaman untuk refetch detail + reload pratinjau).
 */
export function useAksi(nama, onSelesai) {
  const [buka, setBuka] = useState(false);
  const [tab, setTab] = useState("intro");
  const [ringkas, setRingkas] = useState(null);
  const [muat, setMuat] = useState(false);
  const [proses, setProses] = useState(null); // 'intro' | 'speed' | null
  const [galat, setGalat] = useState(null);

  const segarkan = useCallback(async () => {
    if (!nama) return;
    setMuat(true);
    setGalat(null);
    try {
      const j = await ambilAksi(nama);
      setRingkas(j.hasil);
    } catch (e) {
      setGalat(e.message);
    } finally {
      setMuat(false);
    }
  }, [nama]);

  // ganti proyek -> buang ringkasan lama, jangan tampilkan data proyek sebelumnya
  useEffect(() => {
    setRingkas(null);
    setGalat(null);
    if (buka) segarkan();
  }, [nama, buka, segarkan]);

  const jalankan = useCallback(
    async (jenis, fn) => {
      setProses(jenis);
      setGalat(null);
      try {
        const j = await fn();
        setRingkas(j.ringkas || null);
        onSelesai?.(jenis, j);
        return j;
      } catch (e) {
        setGalat(e.message);
        throw e;
      } finally {
        setProses(null);
      }
    },
    [onSelesai]
  );

  const pasang = useCallback(
    (intro) => jalankan("intro", () => pasangIntro(nama, intro)),
    [jalankan, nama]
  );

  const cabut = useCallback(
    () => jalankan("intro", () => cabutIntro(nama)),
    [jalankan, nama]
  );

  const ubahSpeed = useCallback(
    (faktor) => jalankan("speed", () => aturSpeed(nama, faktor)),
    [jalankan, nama]
  );

  return {
    buka,
    bukaModal: () => setBuka(true),
    tutupModal: () => setBuka(false),
    tab,
    setTab,
    ringkas,
    muat,
    galat,
    proses,
    segarkan,
    pasang,
    cabut,
    ubahSpeed,
  };
}
