const BASE = "/api/motion";

async function minta(path) {
  const r = await fetch(BASE + path, { headers: { Accept: "application/json" } });
  const j = await r.json().catch(() => ({ galat: "respons bukan JSON" }));
  if (!r.ok) throw new Error(j.galat || `HTTP ${r.status}`);
  return j;
}

export const ambilProyek = () => minta("/proyek");
export const ambilDetail = (nama) => minta(`/proyek/${encodeURIComponent(nama)}`);
export const ambilSkill = () => minta("/skill");
export const urlPratinjau = (nama) => `/pratinjau/${encodeURIComponent(nama)}`;

/** Picu satu langkah pipeline (proyek-json / vo / peristiwa / puncak). */
export async function buatItem(nama, langkah) {
  const r = await fetch(`${BASE}/buat/${encodeURIComponent(nama)}/${langkah}`, { method: "POST" });
  const j = await r.json().catch(() => ({ galat: "respons bukan JSON" }));
  if (!r.ok) throw new Error(j.galat || `HTTP ${r.status}`);
  return j;
}

/** Hapus satu atau banyak proyek sekaligus. Mengembalikan daftar proyek terbaru. */
export async function hapusProyek(nama) {
  const daftar = Array.isArray(nama) ? nama : [nama];
  const r = await fetch(`${BASE}/proyek`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nama: daftar }),
  });
  const j = await r.json().catch(() => ({ galat: "respons bukan JSON" }));
  if (!r.ok) throw new Error(j.galat || `HTTP ${r.status}`);
  return j;
}

/** Upload zip proyek. Nama diambil dari header kalau zip tidak punya folder induk. */
export async function unggahZip(file, nama) {
  const r = await fetch(BASE + "/upload", {
    method: "POST",
    headers: { "Content-Type": "application/zip", "X-Nama-Proyek": nama || "" },
    body: file,
  });
  const j = await r.json().catch(() => ({ galat: "respons bukan JSON" }));
  if (!r.ok) throw new Error(j.galat || `HTTP ${r.status}`);
  return j;
}

/** Katalog proyek dari DB: judul, durasi, frame, adegan. */
export const ambilKatalog = (q = "") =>
  minta(`/katalog${q ? `?q=${encodeURIComponent(q)}` : ""}`);

/** Detail satu proyek dari DB (+ daftar adegannya). */
export const ambilKatalogSatu = (nama) => minta(`/katalog/${encodeURIComponent(nama)}`);

/** Bangun ulang DB dari berkas proyek di disk. */
export async function sinkronKatalog() {
  const r = await fetch(`${BASE}/sinkron`, { method: "POST" });
  const j = await r.json().catch(() => ({ galat: "respons bukan JSON" }));
  if (!r.ok) throw new Error(j.galat || `HTTP ${r.status}`);
  return j;
}

/** Status render lokal (dipolling tiap detik). */
export const ambilRender = (nama) => minta(`/render/${encodeURIComponent(nama)}`);

/** Mulai render lokal di latar belakang dengan CPU dibatasi. */
export async function mulaiRender(nama, { cpu_maks = 60, sampai = null, fps = 30 } = {}) {
  const r = await fetch(`${BASE}/render/${encodeURIComponent(nama)}/mulai`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cpu_maks, sampai, fps }),
  });
  const j = await r.json().catch(() => ({ galat: "respons bukan JSON" }));
  if (!r.ok) throw new Error(j.galat || `HTTP ${r.status}`);
  return j;
}

/** Hentikan render lokal yang sedang berjalan. */
export async function stopRender(nama) {
  const r = await fetch(`${BASE}/render/${encodeURIComponent(nama)}/stop`, { method: "POST" });
  const j = await r.json().catch(() => ({ galat: "respons bukan JSON" }));
  if (!r.ok) throw new Error(j.galat || `HTTP ${r.status}`);
  return j;
}
