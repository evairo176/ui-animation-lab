import { useCallback, useEffect, useRef, useState } from "react";
import { ambilRender, mulaiRender, stopRender as apiStop } from "./api";

/**
 * Logic render lokal CPU dibatasi. Komponen cukup memanggil kembali nilai yang
 * dikembalikan; semua fetch, polling, dan timer tinggal di sini.
 *
 * Polling 1 dtk hanya saat render berjalan. Berhenti otomatis ketika selesai/galat
 * supaya tidak menembak API terus-menerus saat panel dibiarkan terbuka.
 */
export function useRender(nama) {
  const [status, setStatus] = useState(null);
  const [cpu, setCpu] = useState(60);
  const [sampai, setSampai] = useState("");   // kosong = render penuh
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const timer = useRef(null);

  const baca = useCallback(async () => {
    if (!nama) return null;
    try {
      const s = await ambilRender(nama);
      setStatus(s);
      return s;
    } catch {
      // proyek belum pernah render: API balas 404, bukan kesalahan yang perlu ditampilkan
      setStatus(null);
      return null;
    }
  }, [nama]);

  useEffect(() => {
    setStatus(null);
    setGalat("");
    baca();
  }, [baca]);

  // polling selama berjalan
  useEffect(() => {
    if (timer.current) {
      clearInterval(timer.current);
      timer.current = null;
    }
    if (!status?.berjalan) return;
    timer.current = setInterval(async () => {
      const s = await baca();
      if (!s?.berjalan) {
        clearInterval(timer.current);
        timer.current = null;
      }
    }, 1000);
    return () => {
      if (timer.current) {
        clearInterval(timer.current);
        timer.current = null;
      }
    };
  }, [status?.berjalan, baca]);

  const mulai = useCallback(async () => {
    if (!nama) return;
    setSibuk(true);
    setGalat("");
    try {
      const j = await mulaiRender(nama, {
        cpu_maks: cpu,
        sampai: sampai === "" ? null : Number(sampai),
        fps: 30,
      });
      setStatus((s) => ({ ...(s || {}), berjalan: true, persen: 0, ...j.hasil }));
      await baca();
    } catch (e) {
      setGalat(e.message || "gagal memulai render");
    } finally {
      setSibuk(false);
    }
  }, [nama, cpu, sampai, baca]);

  const hentikan = useCallback(async () => {
    if (!nama) return;
    setSibuk(true);
    try {
      await apiStop(nama);
      await baca();
    } catch (e) {
      setGalat(e.message || "gagal menghentikan render");
    } finally {
      setSibuk(false);
    }
  }, [nama, baca]);

  return { status, cpu, setCpu, sampai, setSampai, sibuk, galat, mulai, hentikan };
}
