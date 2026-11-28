import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ambilDetail, ambilKatalog, ambilProyek, ambilSkill, buatItem, hapusProyek, pindaiZip, sinkronKatalog, unggahZip, urlPratinjau } from "./api.js";

/** Nama proyek dari URL /motion/<nama>. null kalau tidak ada. */
function namaDariUrl() {
  const m = window.location.pathname.match(/^\/motion\/([^/]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

/**
 * State + logic editor visual motion-format.
 * Nol presentasi: semua fetch, pilihan, dan hitungan ada di sini.
 */
export function useEditor() {
  const [daftar, setDaftar] = useState([]);
  const [dipilih, setDipilih] = useState(namaDariUrl);
  const [detail, setDetail] = useState(null);
  const [katalog, setKatalog] = useState(null);
  const [skill, setSkill] = useState(null);
  const [muat, setMuat] = useState(true);
  const [galat, setGalat] = useState("");
  const [detik, setDetik] = useState(0);
  const [main, setMain] = useState(false);
  const [cari, setCari] = useState("");
  const [tema, setTema] = useState(
    () => (typeof localStorage !== "undefined" && localStorage.getItem("zy-theme")) || "dark"
  );
  const frameRef = useRef(null);

  // tema sama dengan /dashboard
  useEffect(() => {
    document.documentElement.dataset.theme = tema;
    document.documentElement.style.colorScheme = tema;
    localStorage.setItem("zy-theme", tema);
  }, [tema]);

  const segarkan = useCallback(async () => {
    setMuat(true);
    setGalat("");
    try {
      const [p, s, k] = await Promise.all([ambilProyek(), ambilSkill(), ambilKatalog()]);
      setDaftar(p.proyek || []);
      setSkill(s);
      setKatalog(k);
      setDipilih((lama) => lama ?? p.proyek?.[0]?.nama ?? null);
    } catch (e) {
      setGalat(String(e.message || e));
    } finally {
      setMuat(false);
    }
  }, []);

  const sinkron = useCallback(async () => {
    try {
      const h = await sinkronKatalog();
      setKatalog(await ambilKatalog());
      return h;
    } catch (e) {
      setGalat(String(e.message || e));
      return null;
    }
  }, []);

  useEffect(() => { segarkan(); }, [segarkan]);

  // URL = sumber kebenaran pilihan proyek. /motion/<nama> bisa dibuka langsung.
  useEffect(() => {
    if (!dipilih) return;
    const url = `/motion/${encodeURIComponent(dipilih)}`;
    if (window.location.pathname !== url) {
      window.history.pushState({}, "", url);
    }
  }, [dipilih]);

  // tombol back/forward browser ikut ganti proyek
  useEffect(() => {
    const onPop = () => setDipilih(namaDariUrl());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (!dipilih) return;
    let batal = false;
    setDetail(null);
    ambilDetail(dipilih)
      .then((d) => { if (!batal) setDetail(d); })
      .catch((e) => { if (!batal) setGalat(String(e.message || e)); });
    return () => { batal = true; };
  }, [dipilih]);

  // playback: naikkan detik kalau main
  useEffect(() => {
    if (!main) return;
    const akhir = detail?.meta?.durasi ?? 0;
    const mulai = performance.now() - detik * 1000;
    let raf;
    const tick = () => {
      const t = (performance.now() - mulai) / 1000;
      if (t >= akhir) { setDetik(akhir); setMain(false); return; }
      setDetik(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [main, detail?.meta?.durasi]);

  const lompat = useCallback((t) => {
    const akhir = detail?.meta?.durasi ?? 0;
    setDetik(Math.max(0, Math.min(akhir, t)));
    setMain(false);
  }, [detail?.meta?.durasi]);

  const toggleMain = useCallback(() => setMain((m) => !m), []);

  // pratinjau ikut waktu, tapi iframe cuma reload tiap 250ms biar gak badai request
  const [detikIframe, setDetikIframe] = useState(0);
  // penanda rakit ulang: aksi (intro/speed) membangun ulang index.html, iframe
  // harus ambil versi baru. Tanpa ini iframe memutar index.html lama yang bisa
  // setengah jadi -> "T_INTRO is not defined".
  const [versiRakit, setVersiRakit] = useState(0);
  useEffect(() => {
    const id = setTimeout(() => setDetikIframe(detik), 250);
    return () => clearTimeout(id);
  }, [detik]);

  const srcPratinjau = useMemo(() => {
    if (!dipilih) return null;
    return `${urlPratinjau(dipilih)}?t=${detikIframe.toFixed(2)}&r=${versiRakit}`;
  }, [dipilih, detikIframe, versiRakit]);

  const saring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    if (!q) return daftar;
    return daftar.filter((p) => p.nama.toLowerCase().includes(q));
  }, [daftar, cari]);

  const persen = useMemo(() => {
    const akhir = detail?.meta?.durasi ?? 0;
    return akhir > 0 ? (detik / akhir) * 100 : 0;
  }, [detik, detail?.meta?.durasi]);

  const segmenAktif = useMemo(() => {
    const tl = detail?.timeline || [];
    return tl.find((s) => detik >= s.mulai && detik < s.selesai) || null;
  }, [detail?.timeline, detik]);

  const naskah = detail?.naskah || null;

  // ---------- unggah zip ----------
  // Dua tahap. Tahap 1: scan isi zip di server, TIDAK menulis apa pun. Hasilnya
  // ditampilkan di modal; kalau ada masalah, proyek tidak pernah diterapkan.
  // Tahap 2: user klik "terapkan" -> baru upload sungguhan.
  const [unggah, setUnggah] = useState({ aktif: false, galat: "", sukses: "" });
  const [pindai, setPindai] = useState(null); // {hasil, berkas, file}

  const kirimZip = useCallback(async (file) => {
    if (!file) return;
    const nama = file.name.replace(/\.zip$/i, "");
    setUnggah({ aktif: true, galat: "", sukses: "" });
    try {
      const hasil = await pindaiZip(file, nama);
      setPindai({ hasil, berkas: file.name, file });
      setUnggah({ aktif: false, galat: "", sukses: "" });
    } catch (e) {
      setUnggah({ aktif: false, galat: String(e.message || e), sukses: "" });
    }
  }, []);

  /** Terapkan zip yang sudah lolos scan. */
  const terapkanZip = useCallback(async () => {
    const tertunda = pindai;
    if (!tertunda) return;
    const nama = tertunda.file.name.replace(/\.zip$/i, "");
    setUnggah({ aktif: true, galat: "", sukses: "" });
    try {
      const j = await unggahZip(tertunda.file, nama);
      const p = await ambilProyek();
      setDaftar(p.proyek || []);
      // upload sudah mencatat ke DB: ambil katalog terbaru biar judul/durasi/frame muncul
      setKatalog(await ambilKatalog());
      setDipilih(j.nama);
      setDetik(0);
      setPindai(null);
      setUnggah({ aktif: false, galat: "", sukses: j.nama });
    } catch (e) {
      setUnggah({ aktif: false, galat: String(e.message || e), sukses: "" });
      setPindai(null);
    }
  }, [pindai]);

  const tutupPindai = useCallback(() => setPindai(null), []);

  const [buat, setBuat] = useState({ aktif: "", galat: "", sukses: "", rinci: [], progres: null });

  const buatLangkah = useCallback(async (langkah) => {
    if (!dipilih) return;
    setBuat({ aktif: langkah, galat: "", sukses: "", rinci: [], progres: null });

    // Generate VO jalan di LATAR BELAKANG di server. Request balas <1s, jadi UI harus
    // polling status sampai proses benar-benar selesai. Dulu request menggantung 170s+
    // dan tunnel cloudflared putus di tengah -> UI mati padahal mp3 tetap jadi.
    if (langkah === "vo-buat") {
      let pid;
      try {
        const j = await buatItem(dipilih, langkah);
        pid = j.hasil?.pid;
      } catch (e) {
        setBuat({ aktif: "", galat: String(e.message || e), sukses: "", rinci: [], progres: null });
        return;
      }
      let p = null;
      for (let i = 0; i < 900; i++) {           // batas ±30 menit, sama seperti server
        await new Promise((r) => setTimeout(r, 2000));
        try {
          const r = await fetch(`/api/motion/vo/${encodeURIComponent(dipilih)}`);
          if (!r.ok) continue;
          p = await r.json();
          setBuat((b) => (b.aktif === "vo-buat" ? { ...b, progres: p } : b));
          if (!p.berjalan) break;
        } catch { /* jaringan putus sesaat: coba lagi di putaran berikut */ }
      }
      await setDetail(await ambilDetail(dipilih));
      if (p?.galat) {
        setBuat({ aktif: "", galat: p.galat, sukses: "", rinci: [], progres: p });
      } else if (p?.semua_sudah_ada) {
        setBuat({ aktif: "", galat: "", sukses: "vo-buat",
                  rinci: [`${p.mp3_total} VO sudah ada semua dan teksnya masih sama - 0 kredit terpakai`],
                  progres: p });
      } else if (p?.selesai) {
        setBuat({ aktif: "", galat: "", sukses: "vo-buat",
                  rinci: [`${p.mp3_total} VO siap di assets/audio${pid ? ` (pid ${pid})` : ""}`],
                  progres: p });
      } else {
        setBuat({ aktif: "", galat: "generate VO tidak selesai - cek log server", sukses: "",
                  rinci: [], progres: p });
      }
      return;
    }

    // Sinkron kata.js (Whisper) juga lama: 7 mp3 = 3-6 menit. Pola sama: Popen + polling.
    if (langkah === "kata-buat") {
      let pid;
      try {
        const j = await buatItem(dipilih, langkah);
        pid = j.hasil?.pid;
      } catch (e) {
        setBuat({ aktif: "", galat: String(e.message || e), sukses: "", rinci: [], progres: null });
        return;
      }
      let p = null;
      for (let i = 0; i < 900; i++) {
        await new Promise((r) => setTimeout(r, 2000));
        try {
          const r = await fetch(`/api/motion/kata/${encodeURIComponent(dipilih)}`);
          if (!r.ok) continue;
          p = await r.json();
          setBuat((b) => (b.aktif === "kata-buat" ? { ...b, progres: p } : b));
          if (!p.berjalan) break;
        } catch { /* jaringan putus sesaat: coba lagi di putaran berikut */ }
      }
      await setDetail(await ambilDetail(dipilih));
      if (p?.galat) {
        setBuat({ aktif: "", galat: p.galat, sukses: "", rinci: [], progres: p });
      } else if (p?.selesai) {
        setBuat({ aktif: "", galat: "", sukses: "kata-buat",
                  rinci: [`${p.kata} kata tersinkron ke kata.js${pid ? ` (pid ${pid})` : ""}`],
                  progres: p });
      } else {
        setBuat({ aktif: "", galat: "sinkron kata.js tidak selesai - cek log server", sukses: "",
                  rinci: [], progres: p });
      }
      return;
    }

    try {
      const j = await buatItem(dipilih, langkah);
      setDetail(await ambilDetail(dipilih));
      setBuat({ aktif: "", galat: "", sukses: j.langkah, rinci: j.hasil?.estimasi || [], progres: null });
    } catch (e) {
      setBuat({ aktif: "", galat: String(e.message || e), sukses: "", rinci: [], progres: null });
    }
  }, [dipilih]);

  const adeganAktif = useMemo(() => {
    const a = naskah?.adegan || [];
    return a.find((x) => detik >= x.mulai && detik < x.selesai) || null;
  }, [naskah, detik]);

  // ---------- pilih banyak + hapus massal ----------
  const [pilih, setPilih] = useState([]);       // nama proyek yang dicentang
  const [hapus, setHapus] = useState({ aktif: false, galat: "", sukses: "" });

  const togglePilih = useCallback((nama) => {
    setPilih((lama) => (lama.includes(nama) ? lama.filter((n) => n !== nama) : [...lama, nama]));
  }, []);

  const pilihSemua = useCallback(() => {
    setPilih((lama) => (lama.length === saring.length ? [] : saring.map((p) => p.nama)));
  }, [saring]);

  const kosongkanPilih = useCallback(() => setPilih([]), []);

  // buang centang untuk proyek yang sudah tidak ada di daftar
  useEffect(() => {
    const ada = new Set(daftar.map((p) => p.nama));
    setPilih((lama) => (lama.some((n) => !ada.has(n)) ? lama.filter((n) => ada.has(n)) : lama));
  }, [daftar]);

  const hapusTerpilih = useCallback(async () => {
    if (!pilih.length) return;
    setHapus({ aktif: true, galat: "", sukses: "" });
    try {
      const j = await hapusProyek(pilih);
      const sisa = j.proyek || [];
      setDaftar(sisa);
      setPilih([]);
      // kalau proyek yang sedang dibuka ikut terhapus, pindah ke yang tersisa
      setDipilih((lama) => (lama && sisa.some((p) => p.nama === lama) ? lama : sisa[0]?.nama ?? null));
      const gagal = j.gagal?.length ? ` (gagal: ${j.gagal.map((g) => g.nama).join(", ")})` : "";
      setKatalog(await ambilKatalog());
      setHapus({ aktif: false, galat: "", sukses: `${j.terhapus.length} proyek dihapus${gagal}` });
    } catch (e) {
      setHapus({ aktif: false, galat: String(e.message || e), sukses: "" });
    }
  }, [pilih]);

  return {
    daftar, saring, dipilih, setDipilih, detail, skill, muat, galat,
    katalog, sinkron,
    detik, setDetik: lompat, main, toggleMain, persen, segmenAktif,
    naskah, adeganAktif,
    unggah, kirimZip, pindai, terapkanZip, tutupPindai, buat, buatLangkah,
    pilih, togglePilih, pilihSemua, kosongkanPilih, hapusTerpilih, hapus,
    cari, setCari, segarkan, srcPratinjau, frameRef,
    naikkanRakit: () => setVersiRakit((v) => v + 1),
    tema, toggleTema: () => setTema((t) => (t === "dark" ? "light" : "dark")),
  };
}
