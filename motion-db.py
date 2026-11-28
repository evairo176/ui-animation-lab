"""Metadata proyek motion-format di SQLite. stdlib doang, nol dep.

Satu file DB di MF_PROYEK_ROOT/motion.db. Tabel proyek + adegan.
Sumber kebenaran tetap file proyek; DB cuma indeks untuk daftar & detail.
Kalau DB hilang, `sinkron_semua()` bangun ulang dari disk.
"""
import json
import re
import sqlite3
import time

SKEMA = """
CREATE TABLE IF NOT EXISTS proyek (
  nama        TEXT PRIMARY KEY,
  judul       TEXT,
  durasi      REAL,
  rasio       TEXT,
  jumlah_adegan INTEGER DEFAULT 0,
  jumlah_kata INTEGER DEFAULT 0,
  jumlah_frame INTEGER DEFAULT 0,
  fps         INTEGER DEFAULT 30,
  ukuran_scene INTEGER DEFAULT 0,
  baris_scene INTEGER DEFAULT 0,
  ada_kata    INTEGER DEFAULT 0,
  ada_vo      INTEGER DEFAULT 0,
  ada_video   INTEGER DEFAULT 0,
  status_json TEXT,
  berkas_json TEXT,
  dibuat      INTEGER,
  diperbarui  INTEGER
);
CREATE TABLE IF NOT EXISTS adegan (
  proyek   TEXT NOT NULL,
  urut     INTEGER NOT NULL,
  id       INTEGER,
  judul    TEXT,
  mulai    REAL,
  selesai  REAL,
  kata     INTEGER DEFAULT 0,
  PRIMARY KEY (proyek, urut),
  FOREIGN KEY (proyek) REFERENCES proyek(nama) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_adegan_proyek ON adegan(proyek, urut);
"""


def sambung(db_path):
    db = sqlite3.connect(str(db_path))
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    db.executescript(SKEMA)
    return db


def _adegan_dari(timeline, naskah):
    """Gabung timeline + naskah jadi baris adegan. Naskah menang untuk judul.

    Bentuk naskah() nyata: {no, mulai, selesai, teks}. Tidak ada field judul
    atau kata, jadi judul diambil dari kalimat pertama teks dan kata dihitung.
    """
    naskah_per_mulai = {}
    for a in (naskah or {}).get("adegan", []):
        naskah_per_mulai[round(float(a.get("mulai") or 0), 2)] = a

    out = []
    for i, s in enumerate(timeline or []):
        mulai = float(s.get("mulai") or 0)
        n = naskah_per_mulai.get(round(mulai, 2), {})
        teks = re.sub(r"\s+", " ", (n.get("teks") or "")).strip()
        judul = (n.get("judul") or "").strip()
        if not judul and teks:
            kalimat = re.split(r"(?<=[.!?])\s", teks, maxsplit=1)[0]
            judul = kalimat[:120]
        if not judul:
            judul = (s.get("ket") or s.get("label") or "").strip()[:200]
        out.append({
            "urut": i,
            "id": s.get("id"),
            "judul": judul,
            "mulai": mulai,
            "selesai": float(s.get("selesai") or 0),
            "kata": int(n.get("kata") or (len(teks.split()) if teks else 0)),
        })
    return out


def simpan_proyek(db_path, nama, detail, fps=30):
    """Tulis/refresh satu proyek + adegannya dari hasil detail()."""
    meta = detail.get("meta") or {}
    status = detail.get("status") or {}
    berkas = detail.get("berkas") or []
    naskah = detail.get("naskah") or {}
    timeline = detail.get("timeline") or []
    adegan = _adegan_dari(timeline, naskah)

    durasi = meta.get("durasi")
    # Sebagian scene gaya Gemini tidak punya naskah -> meta.durasi kosong.
    # Ambil dari adegan terakhir supaya daftar tetap menampilkan durasi nyata.
    if not durasi and adegan:
        durasi = max(a.get("selesai") or 0 for a in adegan)
    jumlah_kata = sum(a["kata"] for a in adegan) or int(naskah.get("jumlah_kata") or 0)
    ukuran_scene = next(
        (b["ukuran"] for b in berkas if b["nama"] == "scene.html"), 0
    )
    skrg = int(time.time())

    baris = (
        nama,
        meta.get("judul") or nama,
        float(durasi) if durasi else None,
        meta.get("rasio"),
        len(adegan),
        jumlah_kata,
        int(round((float(durasi) if durasi else 0) * fps)),
        fps,
        int(ukuran_scene),
        int(meta.get("baris") or 0),
        1 if any(b["nama"].endswith(".js") for b in berkas) else 0,
        1 if any(b["nama"].endswith(".mp3") for b in berkas) else 0,
        1 if any(b["nama"].endswith(".mp4") for b in berkas) else 0,
        json.dumps(status, ensure_ascii=False),
        json.dumps(berkas, ensure_ascii=False),
        skrg,
        skrg,
    )

    with sambung(db_path) as db:
        db.execute("""
            INSERT INTO proyek (nama, judul, durasi, rasio, jumlah_adegan, jumlah_kata,
                                jumlah_frame, fps, ukuran_scene, baris_scene,
                                ada_kata, ada_vo, ada_video, status_json, berkas_json,
                                dibuat, diperbarui)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
            ON CONFLICT(nama) DO UPDATE SET
              judul=excluded.judul, durasi=excluded.durasi, rasio=excluded.rasio,
              jumlah_adegan=excluded.jumlah_adegan, jumlah_kata=excluded.jumlah_kata,
              jumlah_frame=excluded.jumlah_frame, fps=excluded.fps,
              ukuran_scene=excluded.ukuran_scene, baris_scene=excluded.baris_scene,
              ada_kata=excluded.ada_kata, ada_vo=excluded.ada_vo,
              ada_video=excluded.ada_video, status_json=excluded.status_json,
              berkas_json=excluded.berkas_json, diperbarui=excluded.diperbarui
        """, baris)
        db.execute("DELETE FROM adegan WHERE proyek = ?", (nama,))
        db.executemany(
            "INSERT INTO adegan (proyek, urut, id, judul, mulai, selesai, kata) "
            "VALUES (?,?,?,?,?,?,?)",
            [(nama, a["urut"], a["id"], a["judul"], a["mulai"], a["selesai"], a["kata"])
             for a in adegan],
        )
    return len(adegan)


def ambil(db_path, nama):
    """Satu proyek + adegannya, atau None."""
    with sambung(db_path) as db:
        p = db.execute("SELECT * FROM proyek WHERE nama = ?", (nama,)).fetchone()
        if not p:
            return None
        a = db.execute(
            "SELECT urut, id, judul, mulai, selesai, kata FROM adegan "
            "WHERE proyek = ? ORDER BY urut", (nama,)
        ).fetchall()
    d = dict(p)
    for k in ("status_json", "berkas_json"):
        d[k] = json.loads(d[k] or "null")
    d["adegan"] = [dict(x) for x in a]
    return d


def semua(db_path, q=None):
    """Daftar proyek ringkas, terbaru dulu. q = cari di nama/judul."""
    sql = ("SELECT nama, judul, durasi, rasio, jumlah_adegan, jumlah_kata, "
           "jumlah_frame, fps, ada_kata, ada_vo, ada_video, ukuran_scene, diperbarui "
           "FROM proyek")
    args = []
    if q:
        sql += " WHERE lower(nama) LIKE ? OR lower(judul) LIKE ?"
        args = [f"%{q.lower()}%"] * 2
    sql += " ORDER BY diperbarui DESC"
    with sambung(db_path) as db:
        return [dict(r) for r in db.execute(sql, args).fetchall()]


def hapus(db_path, nama):
    with sambung(db_path) as db:
        db.execute("DELETE FROM proyek WHERE nama = ?", (nama,))
