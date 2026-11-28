import { useState, useEffect } from "react";

/**
 * Router minimal: History API + popstate.
 * Cukup buat 2 rute statis. Kalau nanti nambah rute,
 * ganti ke TanStack Router.
 */
export function usePath() {
  const [path, setPath] = useState(() => window.location.pathname.replace(/\/+$/, "") || "/");

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname.replace(/\/+$/, "") || "/");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = (to, { ganti = false } = {}) => {
    const tujuan = to.replace(/\/+$/, "") || "/";
    if (tujuan === path) return;
    // ganti: jangan tambah riwayat (dipakai saat auto-pilih proyek pertama)
    if (ganti) window.history.replaceState({}, "", to);
    else window.history.pushState({}, "", to);
    setPath(tujuan);
    if (!ganti) window.scrollTo(0, 0);
  };

  return { path, navigate };
}
