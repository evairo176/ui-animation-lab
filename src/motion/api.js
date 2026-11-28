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

/**
 * Periksa isi zip TANPA menerapkan apa pun. Server tidak menulis satu byte pun.
 * Mengembalikan {ok, masalah[], ringkas} walau ok=false (422 tetap di-parse).
 */
export async function pindaiZip(file, nama) {
  const r = await fetch(BASE + "/scan", {
    method: "POST",
    headers: { "Content-Type": "application/zip", "X-Nama-Proyek": nama || "" },
    body: file,
  });
  const j = await r.json().catch(() => ({ galat: "respons bukan JSON" }));
  if (j.masalah) return j;
  throw new Error(j.galat || `HTTP ${r.status}`);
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

/** Ringkasan aksi lanjutan: intro terpasang, daftar intro, speed aktif. */
export const ambilAksi = (nama) => minta(`/aksi/${encodeURIComponent(nama)}`);

async function kirimAksi(nama, jenis, isi) {
  const r = await fetch(`${BASE}/aksi/${encodeURIComponent(nama)}/${jenis}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(isi || {}),
  });
  const j = await r.json().catch(() => ({ galat: "respons bukan JSON" }));
  if (!r.ok) throw new Error(j.galat || `HTTP ${r.status}`);
  return j;
}

/** Sisip intro di awal proyek lalu geser seluruh waktu. */
export const pasangIntro = (nama, intro) => kirimAksi(nama, "intro", { nama: intro });

/** Cabut intro yang terpasang (tanpa argumen = cabut). */
export const cabutIntro = (nama) => kirimAksi(nama, "intro", {});

/** Atur laju pemutaran: 1, 2, 4, 8, 12. */
export const aturSpeed = (nama, faktor) => kirimAksi(nama, "speed", { faktor });
