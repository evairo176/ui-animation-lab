"""Scan isi zip proyek motion sebelum diekstrak.

Upload zip cuma divalidasi "ada scene.html". Akibatnya zip yang scene.html-nya
rusak/ kosong tetap masuk, lalu baru ketahuan saat diputar. Modul ini memeriksa
isi arsip lebih dulu dan mengembalikan daftar masalah supaya UI bisa menolak
sebelum apa pun ditulis ke disk.

Nol dependency baru: cuma zipfile + re dari stdlib.
"""

import re
import shutil
import tempfile
import time
from pathlib import Path
from urllib.parse import unquote

# scene.html wajib punya penanda ini supaya mesin (index.html) bisa memutar.
SYARAT_SCENE = [
    (r"\bvar\s+SCENE\s*=", "scene.html tidak punya `var SCENE = {` (mesin tidak bisa memuat scene)"),
    (r"\bframe\s*\(\s*t\s*\)\s*\{", "scene.html tidak punya fungsi `frame(t)` (frame tidak akan pernah digambar)"),
    (r"\bdur\s*:\s*[0-9.]+", "scene.html tidak punya `dur:` (durasi proyek tidak terbaca)"),
]

# nama terlarang: mendeklarasikan ulang variabel mesin = error saat load.
TERLARANG = ["W", "H", "RASIO", "TEGAK", "X", "E", "TF", "RUTE", "LOKASI"]


def scan(zf, akar=""):
    """Periksa arsip. `akar` = prefix folder proyek di dalam zip.

    Mengembalikan {"ok": bool, "masalah": [{"kode","pesan","contoh"}], "ringkas": {...}}
    """
    masalah = []
    anggota = [
        n for n in zf.namelist()
        if not n.endswith("/") and (not akar or n.startswith(akar))
    ]

    if not anggota:
        return _gagal(masalah, "KOSONG", "zip tidak berisi berkas apa pun", "(arsip kosong)")

    # ---------- 1. scene.html wajib ada ----------
    scene_nama = next((n for n in anggota if n.rsplit("/", 1)[-1] == "scene.html"), None)
    if not scene_nama:
        contoh = "\n".join(sorted(anggota)[:6]) or "(kosong)"
        return _gagal(masalah, "TANPA_SCENE", "zip harus berisi scene.html", contoh)

    try:
        scene = zf.read(scene_nama).decode("utf-8", errors="replace")
    except Exception as e:
        return _gagal(masalah, "SCENE_TAK_TERBACA", "scene.html tidak bisa dibaca", str(e)[:200])

    # ---------- 2. isi scene.html harus memenuhi kontrak mesin ----------
    for pola, pesan in SYARAT_SCENE:
        if not re.search(pola, scene):
            masalah.append({
                "kode": "SCENE_KONTRAK",
                "pesan": pesan,
                "contoh": _potong(scene),
            })

    # ---------- 3. deklarasi ulang variabel mesin ----------
    for nama in TERLARANG:
        m = re.search(rf"\b(?:var|let|const)\s+{nama}\s*=", scene)
        if m:
            masalah.append({
                "kode": "DEKLARASI_GANDA",
                "pesan": f"scene.html mendeklarasikan `{nama}` yang sudah dipakai mesin "
                         f"(error saat load: Identifier '{nama}' has already been declared)",
                "contoh": _baris(scene, m.start()),
            })

    # ---------- 4. audio.vo wajib menunjuk berkas yang benar-benar ada ----------
    daftar_anggota = set(anggota)
    for m in re.finditer(r"src\s*:\s*['\"]([^'\"]+\.mp3)['\"]", scene):
        rel = m.group(1)
        target = _normal(akar, rel)
        if target and target not in daftar_anggota:
            masalah.append({
                "kode": "AUDIO_HILANG",
                "pesan": f"scene.html menunjuk audio yang tidak ada di zip: {rel}",
                "contoh": _baris(scene, m.start()),
            })

    # ---------- 5. kata.js kalau ada, formatnya harus kebaca mesin ----------
    kata_nama = next((n for n in anggota if n.rsplit("/", 1)[-1] == "kata.js"), None)
    if kata_nama:
        try:
            kata = zf.read(kata_nama).decode("utf-8", errors="replace")
        except Exception:
            kata = ""
        if "window.KATA" not in kata:
            masalah.append({
                "kode": "KATA_RUSAK",
                "pesan": "kata.js tidak punya `window.KATA` (subtitle tidak akan muncul)",
                "contoh": _potong(kata),
            })
        elif not re.search(r"[\"']?(?:t0|t)[\"']?\s*:", kata):
            masalah.append({
                "kode": "KATA_TANPA_WAKTU",
                "pesan": "kata.js tidak punya timestamp `t0`/`t` (subtitle tidak bisa disinkronkan)",
                "contoh": _potong(kata),
            })

    # ---------- 6. naskah.md kalau ada, jangan kosong ----------
    naskah_nama = next((n for n in anggota if n.rsplit("/", 1)[-1] == "naskah.md"), None)
    if naskah_nama and len(zf.read(naskah_nama).decode("utf-8", errors="replace").strip()) < 20:
        masalah.append({"kode": "NASKAH_KOSONG", "pesan": "naskah.md kosong", "contoh": "(berkas kosong)"})

    return {
        "ok": not masalah,
        "masalah": masalah,
        "ringkas": {
            "berkas": len(anggota),
            "scene": scene_nama[len(akar):] if akar else scene_nama,
            "kata": bool(kata_nama),
            "naskah": bool(naskah_nama),
            "dur": (re.search(r"\bdur\s*:\s*([0-9.]+)", scene) or [None, None])[1],
        },
        "_anggota": anggota,
        "_akar": akar,
    }


def uji_rakit(zf, hasil, perakit, root):
    """Rakit proyek dari zip di direktori SEMENTARA, lalu pastikan hasilnya bisa diputar.

    Ini penutup celah "lolos scan tapi error saat apply". Pemeriksaan teks saja
    tidak cukup: `rakit()` punya dua jalur (scene ber-penanda <!--@...--> digabung
    dengan core.html, scene HTML-utuh disajikan apa adanya) dan salah jalur baru
    ketahuan saat proyek sudah masuk. Di sini perakitan dijalankan SUNGGUHAN
    sebelum satu byte pun menyentuh direktori proyek asli.

    `perakit` = callable(nama) -> path index.html; direktori sementara dirakit di
    dalam `root` supaya `rakit()` bisa menemukannya.
    """
    root = Path(root)
    anggota = hasil.pop("_anggota", [])
    akar = hasil.pop("_akar", "")
    if not hasil["ok"]:
        return hasil

    nama = f".scan-{int(time.time() * 1000) % 10**9}"
    sementara = None
    try:
        sementara = Path(tempfile.mkdtemp(prefix=nama + "-", dir=str(root)))
        for anggota_zip in anggota:
            if akar and not anggota_zip.startswith(akar):
                continue
            rel = anggota_zip[len(akar):]
            if not rel or rel.startswith("."):
                continue
            target = (sementara / rel).resolve()
            if sementara.resolve() not in target.parents:
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with zf.open(anggota_zip) as src, open(target, "wb") as dst:
                dst.write(src.read())

        index = perakit(sementara.name)
        if not index or not Path(index).is_file():
            hasil["masalah"].append({
                "kode": "RAKIT_GAGAL",
                "pesan": "proyek tidak bisa dirakit jadi index.html - tidak akan bisa diputar",
                "contoh": "(perakitan tidak menghasilkan berkas)",
            })
            hasil["ok"] = False
            return hasil

        html = Path(index).read_text(encoding="utf-8", errors="replace")

        # hasil rakitan harus memuat mesin + scene, bukan cuma potongan
        for pola, pesan in [
            (r"<!DOCTYPE html|<html", "hasil rakitan bukan HTML utuh"),
            (r"\bfunction\s+frame\s*\(|\bframe\s*:\s*function", "hasil rakitan tidak punya frame()"),
        ]:
            if not re.search(pola, html, re.I):
                hasil["masalah"].append({
                    "kode": "RAKIT_RUSAK",
                    "pesan": pesan,
                    "contoh": _potong(html),
                })

        # aset yang dirujuk hasil rakitan harus ada di hasil ekstraksi
        ada = {p.relative_to(sementara).as_posix() for p in sementara.rglob("*") if p.is_file()}
        for m in re.finditer(r'src=["\']([^"\']+\.(?:mp3|js|png|jpg|jpeg|webp|svg))["\']', html):
            rel = unquote(m.group(1))
            rel = re.sub(r"^/pratinjau/[^/]+/", "", rel).lstrip("./")
            if rel.startswith(("http:", "https:", "data:", "//")):
                continue
            if rel not in ada:
                hasil["masalah"].append({
                    "kode": "ASET_HILANG",
                    "pesan": f"hasil rakitan merujuk berkas yang tidak ada di zip: {rel}",
                    "contoh": m.group(0)[:200],
                })

        if hasil["masalah"]:
            hasil["ok"] = False
    except Exception as e:  # noqa: BLE001
        hasil["masalah"].append({
            "kode": "RAKIT_GAGAL",
            "pesan": f"perakitan gagal: {str(e)[:300]}",
            "contoh": "(lihat pesan)",
        })
        hasil["ok"] = False
    finally:
        if sementara and sementara.exists():
            shutil.rmtree(sementara, ignore_errors=True)

    return hasil


def _normal(akar, rel):
    """Gabung akar zip + src relatif, buang './' dan '/' di depan."""
    rel = rel.lstrip("./")
    return (akar + rel) if akar else rel


def _potong(teks, n=240):
    teks = (teks or "").strip()
    return teks[:n] if teks else "(berkas kosong)"


def _baris(teks, pos):
    """Ambil baris tempat masalah ditemukan - ini 'contoh error' untuk user."""
    mulai = teks.rfind("\n", 0, pos) + 1
    akhir = teks.find("\n", pos)
    baris = teks[mulai: akhir if akhir != -1 else len(teks)].strip()
    nomor = teks.count("\n", 0, pos) + 1
    return f"baris {nomor}: {baris[:220]}"


def _gagal(masalah, kode, pesan, contoh):
    masalah.append({"kode": kode, "pesan": pesan, "contoh": contoh})
    return {"ok": False, "masalah": masalah, "ringkas": {}}
