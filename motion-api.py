#!/usr/bin/env python3
"""API editor visual motion-format. stdlib doang, port 4190.

Baca proyek dari MF_PROYEK_ROOT / motion-format. Nol generate, nol hapus.
- scene.html dirakit on-the-fly (HEAD+BODY+SCRIPT + mesin core) lalu diserve.
- Timeline diparse dari seg(t, X) + komentar /* S.. (a-b) */.
"""
import io
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import time
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

HOME = Path("/home/evairo176")
SKILL = HOME / ".hermes/profiles/project/skills/motion-format"
ROOT = Path(os.environ.get("MF_PROYEK_ROOT") or HOME / "mf-proyek")
PORT = int(os.environ.get("MF_PORT_API") or 4190)
FPS = int(os.environ.get("MF_FPS") or 30)
DB_PATH = ROOT / "motion.db"

sys.path.insert(0, str(Path(__file__).resolve().parent))
import importlib.util as _ilu

_spec = _ilu.spec_from_file_location("motion_db", Path(__file__).resolve().parent / "motion-db.py")
mdb = _ilu.module_from_spec(_spec)
_spec.loader.exec_module(mdb)

# aksi lanjutan (sisip intro / speed ramp). Namanya pakai strip di disk?
# Tidak - file-nya `motion_aksi.py`, import biasa karena sudah di sys.path.
import motion_aksi as aksi
import motion_scan_zip as scan_zip


def db_simpan(nama):
    """Refresh satu proyek ke DB dari keadaan disk. Diam kalau proyek tidak ada."""
    d = detail(nama)
    if not d:
        return None
    try:
        return mdb.simpan_proyek(DB_PATH, nama, d, fps=FPS)
    except Exception as e:  # DB rusak jangan sampai bikin upload gagal
        print(f"[db] gagal simpan {nama}: {type(e).__name__}: {e}", flush=True)
        return None


def db_sinkron_semua():
    """Bangun ulang DB dari disk. Dipakai saat start + tombol segarkan."""
    hasil = {"proyek": 0, "adegan": 0, "gagal": []}
    for p in daftar_proyek():
        try:
            n = db_simpan(p["nama"])
            if n is not None:
                hasil["proyek"] += 1
                hasil["adegan"] += n
        except Exception as e:
            hasil["gagal"].append({"nama": p["nama"], "galat": str(e)})
    return hasil


MESIN = SKILL / "assets/mesin"

# Pustaka yang dulu cuma disisipkan CLI `mf.py rakit`, tidak oleh API.
# Tanpa ini scene yang pakai TF/LOKASI/SKALA mati total saat pratinjau:
# ReferenceError di baris pertama blok SCRIPT -> SCENE undefined -> MF undefined.
_PAKAI_TF = re.compile(
    r"\bTF\.(buat|gerak|EKS|KOSTUM|tokohTopik|pilihPeran|panel|lapisan|mulut|"
    r"tweenEks|gambar|skalaHero|tinggiTokoh|rim|pasangFilter)\b"
)
_PAKAI_LOK = re.compile(r"\bLOKASI\.(gambar|adegan|transisi|rute|info|peta|PR|DAFTAR|SET)\b")
_PAKAI_SKALA = re.compile(r"\bSKALA\.(alt|info|gambar|bumi|bintang|iss)\b")


def _parse_js_literal(teks):
    """Parse object/array literal JavaScript ({src:'x', at: .4}) jadi dict Python.

    Scene Gemini menulis `vo: [{src:'...', at: .4, teks:''}]` - itu JS, bukan JSON:
    key tanpa kutip, angka `.4`, kutip tunggal. json.loads gagal, VO jadi kosong,
    dan pratinjau main tanpa suara. Di sini dijinakkan dulu sebelum json.loads.
    """
    s = teks.strip()
    # kutip tunggal -> kutip ganda (hanya yang belum di-escape)
    s = re.sub(r"'((?:\\.|[^'\\])*)'", lambda m: json.dumps(m.group(1)), s)
    # key tanpa kutip -> key ber-kutip
    s = re.sub(r"([{,]\s*)([A-Za-z_$][\w$]*)\s*:", r'\1"\2":', s)
    # angka .4 / -.4 -> 0.4
    s = re.sub(r"(?<![\w.])(-?)\.(\d)", r"\g<1>0.\2", s)
    # trailing comma sebelum } atau ]
    s = re.sub(r",(\s*[}\]])", r"\1", s)
    # literal JS lain yang bukan JSON
    s = re.sub(r"\bundefined\b|\bNaN\b", "null", s)
    return json.loads(s)


def _sisip_pustaka(script):
    """Tempel pustaka mesin yang dipakai scene di depan blok SCRIPT-nya.

    Idempoten: kalau blok sudah membawa pustaka (mis. scene lama hasil rakit CLI),
    jangan sisip lagi - deklarasi ganda bikin SyntaxError dan seluruh scene mati.
    """
    def baca(nama):
        f = MESIN / nama
        return f.read_text(encoding="utf-8", errors="replace") if f.is_file() else None

    if "thumbnailPembuka(" in script and "const TP_HENTI" not in script:
        t = baca("thumbnail-pembuka.js")
        if t:
            script = t + "\n" + script

    if _PAKAI_TF.search(script) and "window.TF_BAGIAN=" not in script:
        t = baca("tokoh-flat.js")
        if t:
            kostum = MESIN / "kostum-bagian.json"
            data = "null"
            if kostum.is_file():
                data = json.dumps(json.loads(kostum.read_text(encoding="utf-8")),
                                  ensure_ascii=False, separators=(",", ":"))
            script = "window.TF_BAGIAN=" + data.replace("</", "<\\/") + ";\n" + t + "\n" + script

    pakai_lok = bool(_PAKAI_LOK.search(script))
    if pakai_lok and "const LOKASI =" not in script and "LOKASI = {" not in script:
        t = baca("lokasi-flat.js")
        if t:
            script = t + "\n" + script

    if (pakai_lok or _PAKAI_SKALA.search(script)) and "const SKALA =" not in script and "SKALA = {" not in script:
        t = baca("kamera-skala.js")
        if t:
            script = t + "\n" + script

    return script


# ---------- proyek ----------

def aman(nama):
    """Tolak path traversal. Hanya nama folder polos."""
    if not nama or "/" in nama or "\\" in nama or nama.startswith("."):
        return None
    d = ROOT / nama
    return d if d.is_dir() else None


def daftar_proyek():
    if not ROOT.is_dir():
        return []
    out = []
    for d in ROOT.iterdir():
        if not d.is_dir() or d.name.startswith("."):
            continue
        scene = d / "scene.html"
        if not scene.is_file():
            continue
        out.append({
            "nama": d.name,
            "diubah": int(scene.stat().st_mtime),
            "ukuran": scene.stat().st_size,
            "kata": (d / "kata.js").is_file(),
            "video": next((f.name for f in d.glob("*.mp4")), None),
        })
    return sorted(out, key=lambda x: -x["diubah"])


def naskah(d):
    """naskah.md -> per adegan. Gemini sering gonta-ganti format heading:
    "### Scene 01 (00:00 – 00:10) — Judul", "### Segmen 01 (...)", tanda hubung "-" bukan "–".
    Timestamp boleh mm:ss (00:00) atau detik polos (0-10).
    """
    f = d / "naskah.md"
    if not f.is_file():
        return None
    s = f.read_text(encoding="utf-8", errors="replace")

    def detik(t):
        """'00:10' -> 10.0, '1:02:03' -> 3723.0, '12' -> 12.0"""
        t = t.strip().strip("`")
        if ":" in t:
            angka = [float(x) for x in t.split(":")]
            total = 0.0
            for a in angka:
                total = total * 60 + a
            return total
        return float(t)

    adegan = []
    # gaya A: "## SCENE 01 · 00:00 – 00:10 · Judul" (pemisah titik tengah, tanpa kurung)
    for m in re.finditer(
        r"^#{2,4}\s*(?:Scene|Segmen|Adegan|Bagian)\s*[#]?\s*(\d+)\s*(?:[·|:—–-]\s*)"
        r"`?([\d:.]+)\s*s?`?\s*[–—\-~]\s*`?([\d:.]+)\s*s?`?\s*(?:[·|]\s*([^\n]*))?\n"
        r"(.+?)(?=\n#{2,4}\s|\n---|\Z)",
        s,
        re.S | re.M | re.I,
    ):
        no, a, b, judul, teks = m.groups()
        try:
            mulai, selesai = detik(a), detik(b)
        except ValueError:
            continue
        judul = (judul or "").strip(" -–—:")
        isi = re.sub(r"\s+", " ", teks).strip()
        adegan.append({
            "no": int(no),
            "mulai": mulai,
            "selesai": selesai,
            "teks": (f"{judul}. {isi}" if judul else isi).strip(),
        })

    # gaya B: "### Scene 01 (00:00 – 00:10) — Judul" (timestamp dalam kurung)
    if not adegan:
        for m in re.finditer(
            r"^#{2,4}\s*(?:Scene|Segmen|Adegan|Bagian)\s*[#]?\s*(\d+)[^\n(]*"
            r"\(\s*`?([\d:.]+)\s*s?`?\s*[–—\-~]\s*`?([\d:.]+)\s*s?`?\s*\)[^\n]*\n"
            r"(.+?)(?=\n#{2,4}\s|\n---|\Z)",
            s,
            re.S | re.M | re.I,
        ):
            no, a, b, teks = m.groups()
            try:
                mulai, selesai = detik(a), detik(b)
            except ValueError:
                continue
            adegan.append({
                "no": int(no),
                "mulai": mulai,
                "selesai": selesai,
                "teks": re.sub(r"\s+", " ", teks).strip(),
            })

    # gaya C: "## [00:00 - 00:35] JUDUL" (tanpa kata Scene/Segmen, nomor urut)
    if not adegan:
        for i, m in enumerate(re.finditer(
            r"^#{2,4}\s*\[\s*`?([\d:.]+)\s*s?`?\s*[–—\-~]\s*`?([\d:.]+)\s*s?`?\s*\]\s*([^\n]*)\n"
            r"(.+?)(?=\n#{2,4}\s|\n---|\Z)",
            s,
            re.S | re.M,
        ), start=1):
            a, b, judul, teks = m.groups()
            try:
                mulai, selesai = detik(a), detik(b)
            except ValueError:
                continue
            judul = judul.strip(" -–—:")
            isi = re.sub(r"\s+", " ", teks).strip()
            adegan.append({
                "no": i,
                "mulai": mulai,
                "selesai": selesai,
                # judul di depan supaya panel naskah tetap terbaca, isi menyusul
                "teks": (f"{judul}. {isi}" if judul else isi).strip(),
            })
    total = re.search(r"\*\*Total Kata:\*\*\s*([\d.]+)", s, re.I)
    durasi = re.search(r"\*\*Total Durasi:\*\*\s*([\d:]+)", s, re.I)
    return {
        "adegan": adegan,
        "jumlah_adegan": len(adegan),
        "total_kata": int(float(total.group(1))) if total else None,
        "durasi": int(detik(durasi.group(1))) if durasi else None,
    }


def _durasi_dari_vo(scene_path, s):
    """Durasi proyek berbasis VO: `at` terakhir + durasi mp3 terakhir.

    scene.html menyimpan `audio.vo: [{src, at, teks}]`. mp3-nya diukur lewat
    durasi_mp3 (ffprobe). Gagal baca -> None, jangan lempar.
    """
    try:
        pasangan = re.findall(r'src:\s*"([^"]+\.mp3)"\s*,\s*at:\s*([0-9.]+)', s)
        if not pasangan:
            return None
        src_akhir, at_akhir = max(pasangan, key=lambda p: float(p[1]))
        d = durasi_mp3(scene_path.parent / src_akhir)
        return round(float(at_akhir) + (d or 0), 2) if d else None
    except Exception:
        return None


def meta_scene(scene_path):
    """Ambil judul, rasio, durasi dari scene.html.

    Dua gaya nyata:
    - motion-format: penanda `<!--@TITLE ...-->` + `dur: 182` di objek SCENE
    - Gemini/umum:   `<title>...</title>` + array `SCENES_N` berisi {start, end}
    """
    s = scene_path.read_text(encoding="utf-8", errors="replace")
    judul = re.search(r"<!--@TITLE (.*?)-->", s)
    judul_html = re.search(r"<title>\s*(.*?)\s*</title>", s, re.S | re.I)
    rasio = re.search(r"<!--@RASIO (.*?)-->", s)
    dur = re.search(r"^\s*dur:\s*([0-9.]+)", s, re.M)

    durasi = float(dur.group(1)) if dur else None
    if durasi is None:
        # ambil akhir terbesar dari daftar adegan {start: x, end: y}
        akhir = [float(v) for v in re.findall(r"\bend:\s*([0-9]+(?:\.[0-9]+)?)", s)]
        if akhir:
            durasi = max(akhir)
    if durasi is None:
        # proyek berbasis VO tak punya `dur:` maupun `end:`: durasi = at terakhir +
        # durasi mp3 terakhir. Tanpa ini katalog melaporkan durasi None dan panel
        # pratinjau menampilkan "0 / ?".
        durasi = _durasi_dari_vo(scene_path, s)

    if judul:
        teks = judul.group(1).strip()
    elif judul_html:
        teks = re.sub(r"\s+", " ", judul_html.group(1))
    else:
        teks = scene_path.parent.name

    # scene tanpa penanda rasio: proyek.json dulu, lalu tebak dari viewport CSS
    nilai_rasio = rasio.group(1).strip() if rasio else None
    if not nilai_rasio:
        try:
            nilai_rasio = (json.loads((scene_path.parent / "proyek.json").read_text(encoding="utf-8")).get("rasio") or "").strip() or None
        except Exception:
            nilai_rasio = None
    if not nilai_rasio:
        mv = re.search(r"width:\s*(\d+)px;[\s\S]{0,80}?height:\s*(\d+)px", s)
        nilai_rasio = "16:9" if mv and int(mv.group(1)) > int(mv.group(2)) else "9:16"

    return {
        "judul": teks,
        "rasio": nilai_rasio,
        "durasi": durasi,
        "baris": s.count("\n") + 1,
    }


def timeline(scene_path):
    """Segmen waktu scene. Tiga varian nyata:
    1. komentar   /* S4 (35-48): judul */  /* Scene 2 (10 - 22s): judul */
    2. objek SCENE.timeline = [{mulai, selesai, judul}]
    3. array adegan {id, start, end, title} (gaya Gemini)
    """
    s = scene_path.read_text(encoding="utf-8", errors="replace")
    seg = []
    for m in re.finditer(
        r"/\*\s*((?:(?:Scene|Segmen|S)\s*\d+\s*[,&]?\s*)+)"
        r"\(\s*(\d+(?:\.\d+)?)\s*(?:s)?\s*[-–]\s*(\d+(?:\.\d+)?)\s*(?:s)?\s*\)"
        r"\s*:?\s*(.*?)\*/",
        s,
        re.I,
    ):
        label, a, b, ket = m.groups()
        label = re.sub(r"^\s*Scene\s*", "S", label, flags=re.I)
        seg.append({
            "label": re.sub(r"[\s,]+", " ", label).strip(),
            "mulai": float(a),
            "selesai": float(b),
            "ket": re.sub(r"\s+", " ", ket).strip(),
        })
    if seg:
        return seg

    # gaya Gemini: array objek adegan { id, start, end, title }
    pola = re.finditer(
        r"\{[^{}]*?\bid:\s*(\d+)[^{}]*?\bstart:\s*([0-9.]+)[^{}]*?\bend:\s*([0-9.]+)"
        r"[^{}]*?\btitle:\s*[\"']([^\"']*)[\"']",
        s,
    )
    for m in pola:
        no, a, b, judul = m.groups()
        seg.append({
            "label": f"S{no}",
            "mulai": float(a),
            "selesai": float(b),
            "ket": re.sub(r"\s+", " ", judul).strip(),
        })
    if seg:
        return seg

    # gaya keempat: scene dari Gemini tidak menyimpan segmen sama sekali.
    # fallback terakhir: bangun dari naskah.md supaya panel timeline tidak kosong.
    from_naskah = naskah(scene_path.parent) or {}
    for a in from_naskah.get("adegan") or []:
        seg.append({
            "label": f"S{a['no']}",
            "mulai": float(a["mulai"]),
            "selesai": float(a["selesai"]),
            "ket": a["teks"].split(".")[0][:60],
        })
    return seg


def sync_kata(kata_path):
    """Ringkas kata.js: jumlah kata, awal, akhir.

    Toleran dua gaya penamaan yang dipakai generator naskah:
    - motion-format:  {"t0": 0.12, "t1": 0.798}
    - Gemini/umum:    {"word": "Pernahkah", "start": 0.12, "end": 0.798}
    """
    if not kata_path.is_file():
        return None
    s = kata_path.read_text(encoding="utf-8", errors="replace")
    m = re.search(r"window\.KATA\s*=\s*(\[.*?\])\s*;?", s, re.S)
    if not m:
        return None
    try:
        arr = json.loads(m.group(1))
    except json.JSONDecodeError:
        return None
    if not isinstance(arr, list) or not arr:
        return None

    def ambil(k, *nama):
        for n in nama:
            if isinstance(k, dict) and isinstance(k.get(n), (int, float)):
                return float(k[n])
        return None

    # Dua format kata.js hidup berdampingan: {w,t0,t1} (mf.py kata) dan
    # {i,w,t,e,s} (format Gemini / proyek lama). Keduanya harus terbaca, kalau
    # tidak `awal`/`akhir` jadi null dan UI meledak di `toFixed`.
    awal = next((v for v in (ambil(k, "t0", "t", "start") for k in arr) if v is not None), None)
    akhir = next((v for v in (ambil(k, "t1", "e", "end") for k in reversed(arr)) if v is not None), None)
    if awal is None:
        return {"jumlah": len(arr), "awal": None, "akhir": akhir}
    return {"jumlah": len(arr), "awal": awal, "akhir": akhir if akhir is not None else awal}


def status_proyek(d):
    """Apa yang sudah ada dan apa yang belum. Tanpa jalan mf.py."""
    s = (d / "scene.html")
    txt = s.read_text(encoding="utf-8", errors="replace") if s.is_file() else ""
    vo = re.search(r"audio:\s*\{\s*vo:\s*\[([^\]]*)\]", txt)
    vo_isi = bool(vo and vo.group(1).strip())
    audio_dir = d / "assets" / "audio"
    mp3 = sorted(p.name for p in audio_dir.glob("*.mp3")) if audio_dir.is_dir() else []

    return {
        "naskah": (d / "naskah.md").is_file(),
        "proyek_json": (d / "proyek.json").is_file(),
        "scene": s.is_file(),
        "kata": (d / "kata.js").is_file(),
        "vo_terdaftar": vo_isi,
        "audio_mp3": len(mp3),
        "audio_contoh": mp3[:5],
        "peristiwa": "peristiwa:" in txt,
        "puncak": "puncak:" in txt,
        "video": next((f.name for f in d.glob("*.mp4")), None),
    }


def detail(nama):
    d = aman(nama)
    if not d:
        return None
    scene = d / "scene.html"
    return {
        "nama": d.name,
        "meta": meta_scene(scene),
        "timeline": timeline(scene),
        "kata": sync_kata(d / "kata.js"),
        "naskah": naskah(d),
        "status": status_proyek(d),
        "vo": vo_per_adegan(d),
        "berkas": sorted(
            [{"nama": f.name, "ukuran": f.stat().st_size}
             for f in d.iterdir() if f.is_file()],
            key=lambda x: x["nama"],
        ),
    }


def _tulis_index(nama):
    """Tulis index.html ke disk lewat `mf.py rakit` (bukan rakit() on-the-fly).

    Penting: route /pratinjau/<nama> merakit on-the-fly, tapi URL live
    (riset.evairo.fun/motion/<nama>) menyajikan FILE index.html statis. Tanpa
    langkah ini, tombol pasang/cabut mengubah scene.html tapi halaman yang
    dilihat user tidak berubah - frame & voice tetap pakai versi lama.
    """
    from pathlib import Path as _P

    skrip = _P("/home/evairo176/.hermes/profiles/project/skills/motion-format/scripts/mf.py")
    if not skrip.is_file():
        return None
    env = {
        "HOME": "/home/evairo176",
        "PATH": "/home/evairo176/tools/bin:/usr/local/bin:/usr/bin:/bin",
        "MF_PROYEK_ROOT": str(ROOT),
    }
    try:
        r = subprocess.run(
            [sys.executable, str(skrip), "rakit", nama],
            capture_output=True, text=True, timeout=300, env=env,
        )
    except Exception as e:  # noqa: BLE001
        raise RuntimeError(f"gagal rakit: {e}") from e

    # Exit code WAJIB diperiksa. Dulu return-nya cuma stdout, jadi kegagalan
    # rakit dianggap sukses dan user dapat proyek tanpa index.html (preview 404).
    if r.returncode != 0:
        raise RuntimeError((r.stderr or r.stdout or "rakit gagal").strip()[-400:])

    tujuan = ROOT / nama / "index.html"
    if not tujuan.is_file():
        raise RuntimeError(f"rakit selesai tapi {tujuan} tidak ada")
    return tujuan


def rakit(nama):
    """Gabung scene.html (HEAD+BODY+SCRIPT) + mesin core.html jadi HTML utuh."""
    d = aman(nama)
    if not d:
        return None
    scene = d / "scene.html"
    if not scene.is_file():
        return None

    raw = scene.read_text(encoding="utf-8", errors="replace")

    # Scene HTML utuh (gaya Gemini: <!DOCTYPE html> + <svg id="stage"> + script sendiri)
    # tidak punya penanda <!--@HEAD/BODY/SCRIPT-->. Jangan dirakit dengan core.html,
    # cukup sajikan apa adanya - kalau dirakit, script scene jalan tanpa SCENE/elemennya.
    if "<!--@" not in raw:
        html = raw
        kata_file = d / "kata.js"
        if kata_file.is_file() and "window.KATA" not in html:
            html = html.replace(
                "</body>",
                f"<script>\n{kata_file.read_text(encoding='utf-8', errors='replace')}\n</script>\n</body>",
                1,
            )
        return re.sub(
            r'(src=["\'])(?!https?:|/|data:)([^"\']+)',
            lambda m: m.group(1) + f"/pratinjau/{nama}/" + m.group(2),
            html,
        )

    def bagian(tag):
        m = re.search(rf"<!--@{tag}-->\s*(.*?)(?=<!--@|$)", raw, re.S)
        if not m:
            return ""
        isi = m.group(1)
        # scene boleh bawa <script> sendiri; core sudah menyediakan tag, jangan dobel
        if tag == "SCRIPT":
            isi = re.sub(r"^\s*<script[^>]*>", "", isi)
            isi = re.sub(r"</script>\s*$", "", isi)
            # Gemini kadang nulis easing gaya GSAP (E.inOut) padahal core cuma punya E.io.
            # Alias ditaruh di depan supaya scene lama tetap jalan tanpa nambal per proyek.
            if re.search(r"\bE\.inOut\b", isi):
                isi = "if(typeof E!=='undefined'&&!E.inOut)E.inOut=E.io;\n" + isi
            isi = _sisip_pustaka(isi)
        return isi

    core = (SKILL / "assets/mesin/core.html").read_text(encoding="utf-8", errors="replace")

    def core_bagian(tag):
        m = re.search(rf"<!--@{tag}-->\s*(.*?)(?=<!--@|$)", core, re.S)
        return m.group(1) if m else ""

    judul = re.search(r"<!--@TITLE (.*?)-->", raw)
    judul = judul.group(1).strip() if judul else d.name
    rasio = re.search(r"<!--@RASIO (.*?)-->", raw)
    rasio = rasio.group(1).strip() if rasio else None
    # scene gaya Gemini tidak punya penanda <!--@RASIO-->: ambil dari proyek.json
    # supaya preview tidak dipaksa 9:16 padahal isinya 16:9.
    if not rasio:
        try:
            rasio = (json.loads((d / "proyek.json").read_text(encoding="utf-8")).get("rasio") or "").strip() or None
        except Exception:
            rasio = None
    if not rasio:
        # tebak dari viewport di CSS scene (width:1920px / height:1080px)
        mv = re.search(r"width:\s*(\d+)px;[\s\S]{0,80}?height:\s*(\d+)px", raw)
        rasio = "16:9" if mv and int(mv.group(1)) > int(mv.group(2)) else "9:16"
    w, h = (1080, 1920) if rasio == "9:16" else (1920, 1080) if rasio == "16:9" else (1080, 1080)

    html = core

    for kunci, isi in (
        ("{{TITLE}}", judul),
        ("{{RASIO}}", rasio),
        ("{{W}}", str(w)),
        ("{{H}}", str(h)),
        ("{{HEAD}}", bagian("HEAD")),
        ("{{BODY}}", bagian("BODY")),
        ("{{SCRIPT}}", bagian("SCRIPT")),
    ):
        html = html.replace(kunci, isi)

    # kata.js inline kalau ada, HARUS sebelum subSiapkan() jalan (core.html memanggilnya
    # di body script). Sisip tepat setelah <script src="...kata.js"> — kalau ditaruh di
    # </body>, window.KATA belum ada saat subSiapkan() → 0 subtitle.
    kata_file = d / "kata.js"
    if kata_file.is_file():
        isi_kata = kata_file.read_text(encoding="utf-8", errors="replace")
        tag = f"<script>\n{isi_kata}\n</script>"
        pola = re.compile(r"<script[^>]*kata\.js[^>]*>\s*</script>")
        if pola.search(html):
            html = pola.sub(lambda m: m.group(0) + "\n" + tag, html, count=1)
        else:
            html = html.replace("</body>", tag + "\n</body>", 1)

    # Path aset relatif ('assets/audio/x.mp3', 'kata.js') harus resolve ke /pratinjau/<nama>/.
    # Atribut src= ditulis ulang; path di dalam JS ditangani <base>, jadi cukup sisipkan <base>.
    html = re.sub(
        r'(src=["\'])(?!https?:|/|data:)([^"\']+)',
        lambda m: m.group(1) + f"/pratinjau/{nama}/" + m.group(2),
        html,
    )
    if "<base " not in html:
        html = re.sub(
            r"(<head[^>]*>)",
            lambda m: m.group(1) + f'\n<base href="/pratinjau/{nama}/">',
            html,
            count=1,
        )

    # Audio preview: shell index.html sudah punya pemutar (AUDIO_PLAN + GSAP timeline + tombol play),
    # tinggal diisi dari SCENE.audio.vo. Disuntik di preview saja, file proyek tidak berubah.
    vo = []
    try:
        m_vo = re.search(r"audio:\s*\{\s*vo:\s*(\[[\s\S]*?\]),\s*sfx:", html)
        if m_vo:
            vo = _parse_js_literal(m_vo.group(1)) or []
    except Exception:
        vo = []
    if vo:
        # Shell membangun window.AUDIO_PLAN di baris 'window.AUDIO_PLAN=Object.assign(...)'.
        # Sisipkan override tepat setelahnya supaya VO terbaca pemutar preview.
        # Preview saja - scene.html/index.html proyek tidak diubah.
        rencana = json.dumps(vo, ensure_ascii=False)
        anchor = "window.AUDIO_PLAN.peristiwa=Object.assign({},SCENE_.peristiwa||{});"
        if anchor in html:
            html = html.replace(anchor, f"window.AUDIO_PLAN.vo={rencana};\n" + anchor, 1)

    return html


# ---------- generator per-item (tombol di panel status) ----------


def gen_proyek_json(d):
    """Tulis proyek.json dari metadata scene. Tidak menimpa kalau sudah ada kecuali dipaksa."""
    scene = d / "scene.html"
    if not scene.is_file():
        raise ValueError("scene.html tidak ada")
    m = meta_scene(scene)
    isi = {
        "judul": m["judul"],
        "gaya": "polos",
        "rasio": m["rasio"],
        "durasi": f"{int(m['durasi'])} detik" if m["durasi"] else "60 detik",
    }
    (d / "proyek.json").write_text(json.dumps(isi, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return isi


def _mf(proyek, *arg, batas=900, log=None):
    """Jalankan mf.py untuk <proyek>. Return (stdout, exit). Batas waktu detik.
    log: path file; kalau diisi, stdout ditulis mengalir ke situ supaya UI bisa baca progres."""
    mf = Path(__file__).resolve().parent / ".hermes" / "mf.py"
    if not mf.is_file():
        mf = (Path.home() / ".hermes/profiles/project/skills/motion-format/scripts/mf.py")
    if not mf.is_file():
        raise ValueError("mf.py tidak ditemukan")
    env = dict(os.environ, HOME=str(Path.home()),
               MF_PROYEK_ROOT=str(Path(ROOT)),
               PATH=f"{Path.home()}/tools/bin:" + os.environ.get("PATH", ""))
    perintah = [sys.executable, str(mf), *arg[:1], proyek, *arg[1:]]
    if log:
        Path(log).write_text("", encoding="utf-8")
        with open(log, "wb") as fh:
            try:
                h = subprocess.run(perintah, stdout=fh, stderr=subprocess.STDOUT,
                                   timeout=batas, env=env, cwd=str(ROOT))
            except subprocess.TimeoutExpired:
                stdout = Path(log).read_text(encoding="utf-8", errors="replace")
                raise ValueError(f"mf.py {arg[0]} timeout {batas}s | {stdout[-200:]}")
        return Path(log).read_text(encoding="utf-8", errors="replace"), h.returncode
    try:
        h = subprocess.run(perintah, capture_output=True, text=True, timeout=batas, env=env, cwd=str(ROOT))
    except subprocess.TimeoutExpired:
        raise ValueError(f"mf.py {arg[0]} timeout {batas}s")
    return (h.stdout or "") + (h.stderr or ""), h.returncode


def gen_vo(d):
    """Daftarkan VO ke SCENE.audio.vo dari mp3 di assets/audio.

    `at` dihitung KUMULATIF dari durasi mp3, bukan default .4 untuk semua. Dulu semua
    VO dapat at: .4 -> 7 suara mulai bersamaan (bertumpuk/double). Nilai `at` lama hanya
    dipakai ulang kalau wajar (unik dan menaik); kalau tidak, dihitung ulang.
    """
    scene = d / "scene.html"
    audio_dir = d / "assets" / "audio"
    mp3 = sorted(p.name for p in audio_dir.glob("*.mp3")) if audio_dir.is_dir() else []
    if not mp3:
        raise ValueError("belum ada mp3 di assets/audio - pakai tombol 'bikin VO' dulu")
    txt = scene.read_text(encoding="utf-8", errors="replace")
    # Isi lama dipakai ulang supaya teks tidak hilang saat didaftarkan ulang.
    at_lama = dict(
        (m.group(1), m.group(0))
        for m in re.finditer(r"\{\s*src\s*:\s*['\"]([^'\"]+)['\"][^{}]*\}", txt)
    )
    # `at` lama cuma dipercaya kalau unik dan menaik. Semua .4 (gejala tumpuk) ditolak.
    at_lama_angka = {}
    for kunci, isi in at_lama.items():
        m = re.search(r"\bat\s*:\s*([0-9.]+)", isi)
        if m:
            at_lama_angka[kunci] = float(m.group(1))
    pakai_lama = False
    if at_lama_angka:
        nilai = list(at_lama_angka.values())
        pakai_lama = len(set(nilai)) == len(nilai) and all(b > a for a, b in zip(nilai, nilai[1:]))

    butir = []
    kursor = 0.4
    for n in mp3:
        kunci = f"assets/audio/{n}"
        if n.startswith("vo-00-judul") or kunci in at_lama and "judul" in at_lama.get(kunci, ""):
            continue  # VO judul sudah ditangani suaraJudul
        durasi = durasi_mp3(audio_dir / n)
        if pakai_lama and kunci in at_lama_angka:
            at = at_lama_angka[kunci]
        else:
            at = round(kursor, 2)
        lama = at_lama.get(kunci, "")
        teks = re.search(r"teks\s*:\s*'([^']*)'", lama)
        isi_teks = teks.group(1) if teks else ""
        # buang tanda kutip/backslash yang bisa merusak literal JS
        isi_teks = isi_teks.replace("\\", " ").replace("'", " ").strip()
        butir.append(f"{{src:'{kunci}', at: {at}, teks:'{isi_teks}'}}")
        kursor = max(kursor, at) + (durasi or 0)
    daftar = "[" + ", ".join(butir) + "]"
    baru, n = re.subn(
        r"(audio:\s*\{\s*vo:\s*)\[[^\]]*\]",
        lambda m: m.group(1) + daftar,
        txt,
        count=1,
    )
    if not n:
        raise ValueError("pola audio.vo tidak ketemu di scene.html")
    scene.write_text(baru, encoding="utf-8")
    return {"vo": mp3, "jumlah": len(mp3),
            "at": [round(float(re.search(r"at:\s*([0-9.]+)", b).group(1)), 2) for b in butir]}


def durasi_mp3(f):
    """Durasi mp3 dalam detik via ffprobe. 0 kalau gagal - `at` berikutnya tetap jalan."""
    ff = shutil.which("ffprobe") or "/home/evairo176/tools/bin/ffprobe"
    if not Path(ff).is_file():
        return 0.0
    try:
        r = subprocess.run([ff, "-v", "error", "-show_entries", "format=duration",
                            "-of", "csv=p=0", str(f)],
                           capture_output=True, text=True, timeout=20)
        return float(r.stdout.strip() or 0)
    except (ValueError, subprocess.SubprocessError):
        return 0.0


def vo_per_adegan(d):
    """Daftar VO per adegan + status ada/belum. Baca langsung dari naskah + assets/audio, tanpa mf.py."""
    adegan = (naskah(d) or {}).get("adegan") or []
    audio = d / "assets" / "audio"
    cat = {}
    cat_f = audio / ".suara.json"
    if cat_f.is_file():
        try:
            cat = json.loads(cat_f.read_text(encoding="utf-8", errors="replace"))
        except ValueError:
            cat = {}

    def cari(no, judul):
        # judul -> vo-00-judul.mp3; adegan N -> vo-NN.mp3 atau vo-NN-*.mp3
        if judul:
            return sorted(audio.glob("vo-00-*.mp3")) if audio.is_dir() else []
        if not audio.is_dir():
            return []
        return (sorted(audio.glob(f"vo-{no:02d}.mp3")) + sorted(audio.glob(f"vo-{no:02d}-*.mp3"))
                + sorted(audio.glob(f"vo-{no}.mp3")))

    baris = []
    for a in adegan:
        f = cari(a["no"], False)
        src = f"assets/audio/{f[0].name}" if f else None
        ada = bool(f)
        catatan = cat.get(src) if src else None
        baris.append({
            "no": a["no"], "mulai": round(a["mulai"], 2), "selesai": round(a["selesai"], 2),
            "teks": a["teks"], "karakter": len(a["teks"]),
            "src": src, "ada": ada,
            "status": ("cocok" if catatan and catatan.get("teks") == a["teks"]
                       else "teks berubah" if catatan
                       else "ada" if ada else "belum ada"),
        })

    judul_f = cari(0, True)
    judul = None
    if judul_f:
        judul = {"src": f"assets/audio/{judul_f[0].name}", "ada": True,
                 "ukuran": judul_f[0].stat().st_size}

    belum = [b for b in baris if not b["ada"]]
    return {
        "adegan": baris, "judul": judul,
        "total": len(baris), "ada": len(baris) - len(belum), "belum": len(belum),
        "belum_nomor": [b["no"] for b in belum],
        "kredit_belum": sum(b["karakter"] for b in belum),
        "kredit_semua": sum(b["karakter"] for b in baris),
    }


def gen_vo_kredit(d):
    """Estimasi kredit TTS untuk proyek ini. Tidak memotong kredit."""
    out, kode = _mf(d.name, "kredit", "--semua", "--pengisi", "edge", batas=180)
    if kode != 0:
        raise ValueError(out.strip().splitlines()[-1][:300] if out.strip() else "gagal hitung kredit")
    baris = [b.strip() for b in out.splitlines() if b.strip() and set(b.strip()) != {"="}]
    return {"estimasi": baris[:24], "adegan": vo_per_adegan(d)}


def gen_vo_buat(d):
    """Generate VO di LATAR BELAKANG. Request balas <1s, UI polling /api/motion/vo/<nama>.
    Sinkron dulu: request menggantung 170s+, tunnel cloudflared putus di tengah, UI mati
    padahal proses anak tetap jalan - user lihat 'gagal di tengah' padahal mp3 lengkap."""
    nama = d.name
    proses = _vo_aktif.get(nama)
    if proses and proses.poll() is None:
        raise ValueError("generate VO proyek ini masih berjalan - tunggu atau tekan stop dulu")

    mf = Path.home() / ".hermes/profiles/project/skills/motion-format/scripts/mf.py"
    if not mf.is_file():
        mf = Path(__file__).resolve().parent / ".hermes" / "mf.py"
    if not mf.is_file():
        raise ValueError("mf.py tidak ditemukan")

    log = path_progres(nama)
    log.write_text("", encoding="utf-8")
    arg = [sys.executable, str(mf), "suara", nama, "--semua", "--pengisi", "edge", "--setuju-kredit"]
    env = dict(os.environ, HOME=str(Path.home()),
               MF_PROYEK_ROOT=str(Path(ROOT)),
               PATH=f"{Path.home()}/tools/bin:" + os.environ.get("PATH", ""))
    with open(log, "wb") as fh:
        proses = subprocess.Popen(arg, stdout=fh, stderr=subprocess.STDOUT,
                                  env=env, cwd=str(ROOT), start_new_session=True)
    _vo_aktif[nama] = proses
    path_vo_pid(nama).write_text(str(proses.pid), encoding="utf-8")
    return {"mulai": True, "pid": proses.pid,
            "pesan": "generate VO jalan di latar belakang - pantau lewat /api/motion/vo/<nama>"}


def path_vo_pid(nama):
    return Path(tempfile.gettempdir()) / f"mf-vo-{nama}.pid"


# ---------------------------------------------------------------- kata.js (subtitle) latar belakang
# Transkripsi Whisper 7 mp3 bisa 3-6 menit. Sinkron = request menggantung, tunnel putus,
# UI mati padahal proses jalan. Pola sama dengan vo-buat: Popen + polling.
_kata_aktif = {}


def _mf_python():
    """Interpreter yang punya Whisper (venv terpisah dari API)."""
    for p in (Path.home() / ".venvs/whisper/bin/python", Path(sys.executable)):
        if p.is_file():
            return str(p)
    return sys.executable


def gen_kata_buat(d):
    """Sinkron kata.js dari mp3 (mf.py kata) di LATAR BELAKANG."""
    nama = d.name
    proses = _kata_aktif.get(nama)
    if proses and proses.poll() is None:
        raise ValueError("sinkron kata.js proyek ini masih berjalan - tunggu atau tekan stop dulu")

    mf = Path.home() / ".hermes/profiles/project/skills/motion-format/scripts/mf.py"
    if not mf.is_file():
        raise ValueError("mf.py tidak ditemukan")

    log = path_kata_log(nama)
    log.write_text("", encoding="utf-8")
    arg = [_mf_python(), str(mf), "kata", nama]
    env = dict(os.environ, HOME=str(Path.home()),
               MF_PROYEK_ROOT=str(Path(ROOT)),
               PATH=f"{Path.home()}/tools/bin:" + os.environ.get("PATH", ""))
    with open(log, "wb") as fh:
        proses = subprocess.Popen(arg, stdout=fh, stderr=subprocess.STDOUT,
                                  env=env, cwd=str(ROOT), start_new_session=True)
    _kata_aktif[nama] = proses
    return {"mulai": True, "pid": proses.pid,
            "pesan": "sinkron kata.js jalan di latar belakang - pantau lewat /api/motion/kata/<nama>"}


def path_kata_log(nama):
    return Path(tempfile.gettempdir()) / f"mf-kata-{nama}.log"


def kata_info(nama):
    """Jumlah kata di kata.js (tanpa menjalankan Whisper)."""
    f = Path(ROOT) / nama / "kata.js"
    if not f.is_file():
        return {"ada": False, "kata": 0, "byte": 0}
    isi = f.read_text(encoding="utf-8", errors="replace")
    return {"ada": True, "kata": len(re.findall(r'"w"\s*:', isi)),
            "byte": len(isi.encode())}


def kata_status(nama):
    """Status sinkron kata.js: berjalan, jumlah kata, ekor log, galat."""
    log = path_kata_log(nama)
    isi = log.read_text(encoding="utf-8", errors="replace") if log.is_file() else ""
    baris = [b.strip() for b in isi.splitlines() if b.strip()]
    proses = _kata_aktif.get(nama)
    berjalan = bool(proses and proses.poll() is None)
    kode = proses.returncode if (proses and not berjalan) else None
    info = kata_info(nama)
    bermakna = [b for b in baris if b.strip("= ").strip()]
    # mf.py mencetak "N kata -> <path>"; ambil angka final dari log kalau ada
    for b in reversed(bermakna):
        m = re.match(r"(\d+)\s+kata\s*->", b)
        if m:
            info["kata"] = int(m.group(1))
            break
    galat = " | ".join(b for b in bermakna if b.startswith("!"))[:300] if kode not in (None, 0) else ""
    if not galat:
        galat = " | ".join(b for b in bermakna[-2:] if b.startswith("!"))[:300]
    return {
        "berjalan": berjalan,
        "selesai": (kode == 0) or (not berjalan and bool(info.get("kata"))),
        "kode": kode,
        "kata": info.get("kata", 0),
        "byte": info.get("byte", 0),
        "terakhir": (bermakna or [""])[-1][:200],
        "galat": galat,
    }


def kata_stop(nama):
    proses = _kata_aktif.get(nama)
    if not proses or proses.poll() is not None:
        return {"berhenti": False, "pesan": "tidak ada proses sinkron kata.js yang berjalan"}
    try:
        os.killpg(os.getpgid(proses.pid), signal.SIGTERM)
    except ProcessLookupError:
        pass
    return {"berhenti": True, "pesan": "sinkron kata.js dihentikan"}


def vo_status(nama):
    """Status generate VO: berjalan, progres per mp3, ekor log, galat."""
    d = Path(ROOT) / nama
    audio = d / "assets" / "audio"
    mp3 = sorted(p.name for p in audio.glob("*.mp3")) if audio.is_dir() else []
    log = path_progres(nama)
    isi = log.read_text(encoding="utf-8", errors="replace") if log.is_file() else ""
    baris = [b.strip() for b in isi.splitlines() if b.strip()]

    proses = _vo_aktif.get(nama)
    berjalan = bool(proses and proses.poll() is None)
    kode = proses.returncode if (proses and not berjalan) else None
    if proses is None and path_vo_pid(nama).is_file():
        # proses dari sesi API sebelumnya - tidak bisa di-poll, anggap selesai
        kode = 0
    # target VO dari naskah (mf.py melaporkan "N VO" di header estimasi)
    target = 0
    for m in re.finditer(r"(\d+) VO", isi):
        target = max(target, int(m.group(1)))
    # Log hanya menyebut jumlah yang DIBUAT ("1 VO"), bukan total naskah. Kalau angkanya
    # lebih kecil dari mp3 yang sudah ada, pakai mp3_total supaya progres tidak 7/1.
    mp3_jumlah = len(mp3)
    target = max(target, mp3_jumlah)
    # mf.py menandai VO yang dilewati / dibuat
    dibuat = len([b for b in baris if b.startswith("VO ") and ("jadi" in b or "selesai" in b)])
    semua_ada = "tidak ada VO yang perlu dibuat" in isi
    galat = ""
    if kode not in (None, 0):
        galat = " | ".join(baris[-3:])[:300]
    # baris bermakna terakhir: buang garis pemisah "=====" yang cuma hiasan log
    bermakna = [b for b in baris if b.strip("= ").strip()]
    return {
        "berjalan": berjalan,
        "selesai": semua_ada or (kode == 0),
        "kode": kode,
        "mp3_total": len(mp3),
        "mp3": mp3[-6:],
        "target_vo": target,
        "dibuat": dibuat,
        "semua_sudah_ada": semua_ada,
        "terakhir": (bermakna or [""])[-1][:200],
        "galat": galat,
    }


def vo_stop(nama):
    """Hentikan generate VO. Kill seluruh grup proses."""
    proses = _vo_aktif.get(nama)
    pid = proses.pid if proses else None
    if pid is None and path_vo_pid(nama).is_file():
        try:
            pid = int(path_vo_pid(nama).read_text().strip())
        except ValueError:
            pid = None
    if not pid:
        raise ValueError("tidak ada generate VO berjalan untuk proyek ini")
    mati = 0
    for sig in (signal.SIGTERM, signal.SIGKILL):
        try:
            os.killpg(os.getpgid(pid), sig)
            mati += 1
        except ProcessLookupError:
            break
        except PermissionError:
            raise ValueError(f"tidak berhak menghentikan pid {pid}")
        time.sleep(0.4)
        if proses and proses.poll() is not None:
            break
    _vo_aktif.pop(nama, None)
    path_vo_pid(nama).unlink(missing_ok=True)
    return {"dihentikan": bool(mati), "pid": pid}


# Satu generate VO per proyek pada satu waktu, jalan di latar belakang.
_vo_aktif = {}


def path_progres(nama):
    return Path(tempfile.gettempdir()) / f"mf-progres-{nama}.log"


# ---------------------------------------------------------------- render lokal (CPU dibatasi)
# Satu render per proyek pada satu waktu. Dijalankan di latar belakang supaya UI
# bisa polling progres tanpa koneksi HTTP menggantung berjam-jam.
_render_aktif = {}          # nama proyek -> subprocess.Popen


def path_render_log(nama):
    return Path(tempfile.gettempdir()) / f"mf-render-{nama}.log"


def path_render_pid(nama):
    return Path(tempfile.gettempdir()) / f"mf-render-{nama}.pid"


def path_render_out(nama):
    return Path(tempfile.gettempdir()) / f"mf-render-{nama}.out"


def path_render_cpu(nama):
    return Path(tempfile.gettempdir()) / f"mf-render-{nama}.cpu"


def render_status(nama):
    """Status render lokal: berjalan/tidak, progres frame, ekor log, nama berkas hasil."""
    log = path_render_log(nama)
    out = path_render_out(nama)
    isi = log.read_text(encoding="utf-8", errors="replace") if log.is_file() else ""
    baris = [b.rstrip() for b in isi.splitlines()]
    # frame terakhir yang dilaporkan mf.py: "   120/5580 frame · sisa ± 300 detik"
    frame = total = None
    for b in reversed(baris):
        m = re.search(r"(\d+)/(\d+)\s+frame", b)
        if m:
            frame, total = int(m.group(1)), int(m.group(2))
            break
    proses = _render_aktif.get(nama)
    berjalan = bool(proses and proses.poll() is None)
    kode = proses.returncode if (proses and not berjalan) else None
    if proses is None and path_render_pid(nama).is_file():
        kode = 0 if out.is_file() else None
    persen = round(frame / total * 100, 1) if frame and total else 0.0
    galat = ""
    if kode not in (None, 0):
        galat = " | ".join([b for b in baris if b.strip()][-3:])[:300]
    # cari mp4 hasil: nama pasti <proyek>.mp4, atau <proyek>-cek.mp4 saat mode --sampai
    mp4 = Path(ROOT) / nama / f"{nama}.mp4"
    if not mp4.is_file():
        kandidat = [f for f in (Path(ROOT) / nama).glob("*.mp4") if not f.name.startswith(".")]
        if kandidat:
            mp4 = max(kandidat, key=lambda f: f.stat().st_mtime)
    return {
        "berjalan": berjalan,
        "selesai": (kode == 0) or (not berjalan and mp4.is_file()),
        "kode": kode,
        "frame": frame, "total_frame": total, "persen": persen,
        "terakhir": ([b for b in baris if b.strip()] or [""])[-1][:200],
        "galat": galat,
        "berkas": str(mp4) if mp4.is_file() else None,
        "cpu_maks": (path_render_cpu(nama).read_text().strip()
                     if path_render_cpu(nama).is_file() else os.environ.get("MF_CPU_MAKS") or None),
    }


def render_mulai(d, cpu_maks=60, sampai=None, fps=30):
    """Jalankan `mf.py render` di latar belakang dengan CPU dibatasi. Return status awal."""
    nama = d.name
    if nama in _render_aktif and _render_aktif[nama].poll() is None:
        raise ValueError("render proyek ini masih berjalan - tunggu atau tekan stop dulu")
    inti = os.cpu_count() or 1
    try:
        pct = max(1, min(99, int(cpu_maks)))
    except (TypeError, ValueError):
        raise ValueError("cpu_maks harus angka 1-99")
    mf = Path.home() / ".hermes/profiles/project/skills/motion-format/scripts/mf.py"
    if not mf.is_file():
        mf = Path(__file__).resolve().parent / ".hermes" / "mf.py"
    if not mf.is_file():
        raise ValueError("mf.py tidak ditemukan")
    log = path_render_log(nama)
    log.write_text("", encoding="utf-8")
    arg = [sys.executable, str(mf), "render", nama, "--fps", str(int(fps))]
    if sampai:
        arg += ["--sampai", str(float(sampai))]
    env = dict(os.environ, HOME=str(Path.home()),
               MF_PROYEK_ROOT=str(Path(ROOT)),
               MF_CPU_MAKS=str(pct),
               PATH=f"{Path.home()}/tools/bin:" + os.environ.get("PATH", ""))
    with open(log, "wb") as fh:
        proses = subprocess.Popen(arg, stdout=fh, stderr=subprocess.STDOUT,
                                  env=env, cwd=str(ROOT), start_new_session=True)
    _render_aktif[nama] = proses
    path_render_pid(nama).write_text(str(proses.pid), encoding="utf-8")
    path_render_cpu(nama).write_text(str(pct), encoding="utf-8")
    inti_pakai = max(1, int(inti * pct / 100))
    return {"mulai": True, "pid": proses.pid, "cpu_maks": pct,
            "inti_dipakai": f"0-{inti_pakai - 1}", "inti_total": inti,
            "perkiraan": f"{pct}% dari {inti} core = {inti_pakai} core"}


def render_stop(nama):
    """Hentikan render lokal. Kill seluruh grup proses (chrome + ffmpeg ikut)."""
    proses = _render_aktif.get(nama)
    pid = proses.pid if proses else None
    if pid is None and path_render_pid(nama).is_file():
        try:
            pid = int(path_render_pid(nama).read_text().strip())
        except ValueError:
            pid = None
    if not pid:
        raise ValueError("tidak ada render berjalan untuk proyek ini")
    mati = 0
    for sig in (signal.SIGTERM, signal.SIGKILL):
        try:
            os.killpg(os.getpgid(pid), sig)
            mati += 1
        except ProcessLookupError:
            break
        except PermissionError:
            raise ValueError(f"tidak berhak menghentikan pid {pid}")
        time.sleep(0.4)
        if proses and proses.poll() is not None:
            break
    _render_aktif.pop(nama, None)
    path_render_pid(nama).unlink(missing_ok=True)
    return {"dihentikan": bool(mati), "pid": pid}


def baca_progres(nama):
    """Ambil baris progres VO terakhir + status 200/404 supaya ramah curl -f."""
    f = path_progres(nama)
    d = Path(ROOT) / nama
    mp3 = len(list((d / "assets/audio").glob("*.mp3"))) if (d / "assets/audio").is_dir() else 0
    if not f.is_file():
        return None
    isi = f.read_text(encoding="utf-8", errors="replace")
    baris = [b.strip() for b in isi.splitlines() if b.strip()]
    vo = [b for b in baris if b.startswith("VO ") or "assets/audio/" in b]
    target = 0
    mt = re.search(r"otomatis sebelum generate suara \((\d+) VO\)", isi)
    if mt:
        target = int(mt.group(1))
    selesai = "KREDIT VIBI.PRO TERPAKAI" in isi or (mp3 >= target > 0)
    return {"baris": len(baris), "terakhir": baris[-1][:200], "target_vo": target,
            "vo": vo[-6:], "jumlah_vo": len(vo), "mp3_total": mp3, "selesai": bool(selesai and target and len(vo) >= target)}


def gen_peristiwa(d):
    """Bangun SCENE.peristiwa dari naskah.md (tiap adegan = satu peristiwa)."""
    n = naskah(d)
    if not n or not n["adegan"]:
        raise ValueError("naskah.md tidak terbaca atau kosong")
    items = [
        {
            "ev": a["no"],
            "t": round(a["mulai"], 2),
            "kata": (a["teks"].split() or [""])[0].lower().strip(".,?!"),
            "ket": a["teks"][:70],
        }
        for a in n["adegan"]
    ]
    _tulis_scene_item(d, "peristiwa", items)
    return {"jumlah": len(items), "peristiwa": items}


def gen_puncak(d):
    """Pilih klimaks: adegan yang paling dekat 70% durasi (belokan cerita)."""
    n = naskah(d)
    if not n or not n["adegan"]:
        raise ValueError("naskah.md tidak terbaca atau kosong")
    total = n.get("durasi") or (n["adegan"][-1]["selesai"] if n["adegan"] else 0)
    target = total * 0.7
    best = min(n["adegan"], key=lambda a: abs(a["mulai"] - target))
    isi = {
        "ev": best["no"],
        "t": round(best["mulai"], 2),
        "kata": (best["teks"].split() or [""])[0].lower().strip(".,?!"),
        "ket": best["teks"][:70],
    }
    _tulis_scene_item(d, "puncak", isi)
    return isi


def _tulis_scene_item(d, kunci, nilai):
    """Sisip/replace satu field di objek SCENE tanpa menyentuh sisanya."""
    scene = d / "scene.html"
    txt = scene.read_text(encoding="utf-8", errors="replace")
    literal = json.dumps(nilai, ensure_ascii=False)
    # ganti kalau sudah ada (satu baris penuh)
    pola = rf"^(\s*){kunci}:\s*.*?(?=,\s*\n\s*\w+:|\s*\n\s*\}})"
    if re.search(pola, txt, re.M | re.S):
        baru = re.sub(pola, lambda m: f"{m.group(1)}{kunci}: {literal}", txt, count=1, flags=re.M | re.S)
    else:
        # sisip setelah SCENE.dur / sebelum "audio:" kalau ada
        jangkar = re.search(r"^(const SCENE = \{\s*\n)", txt, re.M)
        if not jangkar:
            raise ValueError("objek SCENE tidak ketemu")
        sisip = f"  {kunci}: {literal},\n"
        dasar = jangkar.group(1)
        baru = txt.replace(dasar, dasar + sisip, 1)
    scene.write_text(baru, encoding="utf-8")


GEN = {
    "proyek-json": gen_proyek_json,
    "vo": gen_vo,
    "vo-kredit": gen_vo_kredit,
    "vo-buat": gen_vo_buat,
    "kata-buat": gen_kata_buat,
    "peristiwa": gen_peristiwa,
    "puncak": gen_puncak,
}


# ---------- HTTP ----------

class H(BaseHTTPRequestHandler):
    def log_message(self, fmt, *a):
        pass

    def _json(self, obj, kode=200):
        b = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(kode)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Nama-Proyek")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.end_headers()
        self.wfile.write(b)

    def _html(self, teks, kode=200):
        b = teks.encode()
        self.send_response(kode)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        try:
            return self._get()
        except Exception as e:
            # jangan pernah biarkan handler mati diam-diam: browser akan
            # menerima HTML kosong dan UI cuma bisa bilang "respons bukan JSON"
            return self._json({"galat": f"{type(e).__name__}: {e}"}, 500)

    def _get(self):
        p = urlparse(self.path)
        bagian = [x for x in unquote(p.path).split("/") if x]

        # /api/motion/katalog  -> daftar dari DB (judul, durasi, frame, adegan)
        if bagian == ["api", "motion", "katalog"]:
            q = (parse_qs(p.query).get("q") or [""])[0]
            return self._json({"proyek": mdb.semua(DB_PATH, q or None), "db": str(DB_PATH)})

        # /api/motion/katalog/<nama>  -> satu proyek + adegannya dari DB
        if len(bagian) == 4 and bagian[:3] == ["api", "motion", "katalog"]:
            r = mdb.ambil(DB_PATH, bagian[3])
            return self._json(r) if r else self._json({"galat": "proyek tidak ada di db"}, 404)

        # /api/motion/sinkron  -> bangun ulang DB dari disk
        if bagian == ["api", "motion", "sinkron"]:
            return self._json(db_sinkron_semua())

        if bagian == ["api", "motion", "proyek"]:
            return self._json({"proyek": daftar_proyek()})

        if len(bagian) == 4 and bagian[:3] == ["api", "motion", "proyek"]:
            d = detail(bagian[3])
            return self._json(d) if d else self._json({"galat": "proyek tidak ada"}, 404)

        # /api/motion/progres/<nama>  -> progres VO berjalan (dibaca UI sambil polling)
        if len(bagian) == 4 and bagian[:3] == ["api", "motion", "progres"]:
            p = baca_progres(bagian[3])
            return self._json(p) if p else self._json({"galat": "belum ada proses"}, 404)

        # /api/motion/render/<nama>  -> status render lokal (dipolling UI tiap detik)
        if len(bagian) == 4 and bagian[:3] == ["api", "motion", "render"]:
            d = aman(bagian[3])
            if not d:
                return self._json({"galat": "proyek tidak ada"}, 404)
            return self._json(render_status(d.name))

        # /api/motion/vo/<nama>  -> status generate VO latar belakang (dipolling UI tiap 2s)
        if len(bagian) == 4 and bagian[:3] == ["api", "motion", "vo"]:
            d = aman(bagian[3])
            if not d:
                return self._json({"galat": "proyek tidak ada"}, 404)
            return self._json(vo_status(d.name))

        # /api/motion/kata/<nama>  -> status sinkron kata.js (dipolling UI)
        if len(bagian) == 4 and bagian[:3] == ["api", "motion", "kata"]:
            d = aman(bagian[3])
            if not d:
                return self._json({"galat": "proyek tidak ada"}, 404)
            return self._json(kata_status(d.name))

        # /pratinjau/<nama>  -> HTML hasil rakit
        if len(bagian) == 2 and bagian[0] == "pratinjau":
            html = rakit(bagian[1])
            return self._html(html) if html else self._html("<h1>proyek tidak ada</h1>", 404)

        # /pratinjau/<nama>/<file...>  -> aset proyek (kata.js, audio, gambar)
        if len(bagian) >= 3 and bagian[0] == "pratinjau":
            d = aman(bagian[1])
            f = (d.joinpath(*bagian[2:])).resolve() if d else None
            if not f or not f.is_file() or d.resolve() not in f.parents:
                return self._json({"galat": "berkas tidak ada"}, 404)
            data = f.read_bytes()
            tipe = {
                ".html": "text/html; charset=utf-8", ".htm": "text/html; charset=utf-8",
                ".js": "text/javascript", ".mjs": "text/javascript",
                ".mp3": "audio/mpeg", ".wav": "audio/wav", ".ogg": "audio/ogg",
                ".json": "application/json", ".css": "text/css",
                ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
                ".webp": "image/webp", ".svg": "image/svg+xml",
            }.get(f.suffix.lower(), "application/octet-stream")
            self.send_response(200)
            self.send_header("Content-Type", tipe)
            self.send_header("Content-Length", str(len(data)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            return self.wfile.write(data)

        if bagian == ["api", "motion", "skill"]:
            return self._json({
                "versi": next(
                    (l.strip() for l in (SKILL / "SKILL.md").read_text(encoding="utf-8").split("\n")
                     if l.startswith("# Motion Format")), ""
                ),
                "gaya": sorted(x.name for x in (SKILL / "assets/gaya").iterdir() if x.is_dir()),
                "root": str(ROOT),
            })

        # /api/motion/aksi/<nama> -> ringkasan intro & speed terpasang
        if len(bagian) == 4 and bagian[:3] == ["api", "motion", "aksi"]:
            d = aman(bagian[3])
            if not d:
                return self._json({"galat": "proyek tidak ada"}, 404)
            return self._json({"ok": True, "hasil": aksi.ringkas(d, ROOT)})

        return self._json({"galat": "rute tidak ada"}, 404)

    # ---------- hapus proyek ----------

    def do_DELETE(self):
        p = urlparse(self.path)
        bagian = [x for x in unquote(p.path).split("/") if x]

        # /api/motion/proyek/<nama>  atau  /api/motion/proyek  (body {"nama": [...]})
        if bagian == ["api", "motion", "proyek"]:
            panjang = int(self.headers.get("Content-Length") or 0)
            try:
                isi = json.loads(self.rfile.read(panjang) or b"{}")
            except json.JSONDecodeError:
                return self._json({"galat": "body bukan JSON"}, 400)
            nama = isi.get("nama")
            if isinstance(nama, str):
                nama = [nama]
            if not isinstance(nama, list) or not nama:
                return self._json({"galat": "kirim daftar nama proyek"}, 400)
        elif len(bagian) == 4 and bagian[:3] == ["api", "motion", "proyek"]:
            nama = [bagian[3]]
        else:
            return self._json({"galat": "rute tidak ada"}, 404)

        terhapus, gagal = [], []
        for n in nama:
            d = aman(str(n))
            if not d:
                gagal.append({"nama": n, "galat": "proyek tidak ada"})
                continue
            if d.resolve().parent != ROOT.resolve():
                gagal.append({"nama": n, "galat": "path di luar root"})
                continue
            try:
                shutil.rmtree(d)
                mdb.hapus(DB_PATH, d.name)
                terhapus.append(d.name)
            except OSError as e:
                gagal.append({"nama": n, "galat": str(e)})

        kode = 200 if terhapus else 404
        return self._json({"terhapus": terhapus, "gagal": gagal,
                           "proyek": daftar_proyek()}, kode)

    # ---------- upload zip ----------

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Nama-Proyek")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_POST(self):
        try:
            return self._post()
        except Exception as e:
            return self._json({"galat": f"{type(e).__name__}: {e}"}, 500)

    def _post(self):
        p = urlparse(self.path)
        bagian = [x for x in unquote(p.path).split("/") if x]

        def _body():
            n = int(self.headers.get("Content-Length") or 0)
            if n <= 0:
                return {}
            try:
                return json.loads(self.rfile.read(n) or b"{}")
            except (ValueError, TypeError):
                return {}

        # /api/motion/sinkron -> bangun ulang tabel DB dari berkas proyek di disk
        if bagian == ["api", "motion", "sinkron"]:
            return self._json(db_sinkron_semua())

        # /api/motion/render/<nama>/mulai   {cpu_maks, sampai, fps}  -> render lokal di latar belakang
        if len(bagian) == 5 and bagian[:3] == ["api", "motion", "render"] and bagian[4] == "mulai":
            d = aman(bagian[3])
            if not d:
                return self._json({"galat": "proyek tidak ada"}, 404)
            b = _body()
            try:
                hasil = render_mulai(d, cpu_maks=b.get("cpu_maks", 60),
                                     sampai=b.get("sampai"), fps=b.get("fps", 30))
            except ValueError as e:
                return self._json({"galat": str(e)}, 400)
            return self._json({"ok": True, "hasil": hasil})

        # /api/motion/render/<nama>/stop
        if len(bagian) == 5 and bagian[:3] == ["api", "motion", "render"] and bagian[4] == "stop":
            d = aman(bagian[3])
            if not d:
                return self._json({"galat": "proyek tidak ada"}, 404)
            try:
                hasil = render_stop(d.name)
            except ValueError as e:
                return self._json({"galat": str(e)}, 400)
            return self._json({"ok": True, "hasil": hasil})

        # /api/motion/vo/<nama>/stop
        if len(bagian) == 5 and bagian[:3] == ["api", "motion", "vo"] and bagian[4] == "stop":
            d = aman(bagian[3])
            if not d:
                return self._json({"galat": "proyek tidak ada"}, 404)
            try:
                hasil = vo_stop(d.name)
            except ValueError as e:
                return self._json({"galat": str(e)}, 400)
            return self._json({"ok": True, "hasil": hasil})

        # /api/motion/kata/<nama>/stop
        if len(bagian) == 5 and bagian[:3] == ["api", "motion", "kata"] and bagian[4] == "stop":
            d = aman(bagian[3])
            if not d:
                return self._json({"galat": "proyek tidak ada"}, 404)
            return self._json({"ok": True, "hasil": kata_stop(d.name)})

        # /api/motion/aksi/<nama>            -> ringkasan intro & speed terpasang
        # /api/motion/aksi/<nama>/intro      {nama}  -> sisip / cabut intro
        # /api/motion/aksi/<nama>/speed      {faktor} -> atur laju
        if len(bagian) >= 4 and bagian[:3] == ["api", "motion", "aksi"]:
            d = aman(bagian[3])
            if not d:
                return self._json({"galat": "proyek tidak ada"}, 404)

            if len(bagian) == 4:
                return self._json({"ok": True, "hasil": aksi.ringkas(d, ROOT)})

            jenis = bagian[4]
            b = _body()

            if jenis == "intro":
                try:
                    if b.get("nama"):
                        hasil = aksi.pasang_intro(d, b["nama"], ROOT)
                    else:
                        hasil = aksi.cabut_intro(d)
                except ValueError as e:
                    return self._json({"galat": str(e)}, 400)
                rakit(d.name)
                try:
                    _tulis_index(d.name)
                except Exception as e:  # noqa: BLE001
                    return self._json(
                        {"galat": f"scene tersimpan tapi index.html gagal dirakit: {e}"}, 500
                    )
                return self._json({"ok": True, "hasil": hasil,
                                   "ringkas": aksi.ringkas(d, ROOT)})

            if jenis == "speed":
                try:
                    hasil = aksi.pasang_speed(d, b.get("faktor", 1))
                except ValueError as e:
                    return self._json({"galat": str(e)}, 400)
                rakit(d.name)
                try:
                    _tulis_index(d.name)
                except Exception as e:  # noqa: BLE001
                    return self._json(
                        {"galat": f"scene tersimpan tapi index.html gagal dirakit: {e}"}, 500
                    )
                return self._json({"ok": True, "hasil": hasil,
                                   "ringkas": aksi.ringkas(d, ROOT)})

            return self._json({"galat": f"aksi tidak dikenal: {jenis}"}, 404)

        # /api/motion/buat/<nama>/<langkah>
        if len(bagian) == 5 and bagian[:3] == ["api", "motion", "buat"]:
            d = aman(bagian[3])
            if not d:
                return self._json({"galat": "proyek tidak ada"}, 404)
            fn = GEN.get(bagian[4])
            if not fn:
                return self._json({"galat": f"langkah tidak dikenal: {bagian[4]}"}, 404)
            try:
                hasil = fn(d)
            except ValueError as e:
                return self._json({"galat": str(e)}, 400)
            return self._json({"ok": True, "langkah": bagian[4], "hasil": hasil,
                               "status": status_proyek(d)})

        jalur = p.path.rstrip("/")
        if jalur not in ("/api/motion/upload", "/api/motion/scan"):
            return self._json({"galat": "rute tidak ada"}, 404)
        hanya_scan = jalur.endswith("/scan")

        panjang = int(self.headers.get("Content-Length") or 0)
        if panjang <= 0:
            return self._json({"galat": "body kosong"}, 400)
        if panjang > 40 * 1024 * 1024:
            return self._json({"galat": "zip terlalu besar (maks 40MB)"}, 413)

        data = self.rfile.read(panjang)
        try:
            zf = zipfile.ZipFile(io.BytesIO(data))
        except zipfile.BadZipFile:
            return self._json({"galat": "bukan file zip"}, 400)

        nama_isi = [n for n in zf.namelist() if not n.endswith("/")]
        if not nama_isi:
            return self._json({"galat": "zip kosong"}, 400)

        # wajib ada scene.html; kalau di dalam subfolder, ambil folder itu sebagai akar
        scene_anggota = next((n for n in nama_isi if n.rsplit("/", 1)[-1] == "scene.html"), None)
        if not scene_anggota:
            return self._json({"galat": "zip harus berisi scene.html"}, 400)
        akar = scene_anggota.rsplit("/", 1)[0] + "/" if "/" in scene_anggota else ""

        # ---------- SCAN DULU ----------
        # Isi zip diperiksa sebelum satu byte pun ditulis ke disk. Zip yang tidak
        # memenuhi kontrak mesin ditolak di sini dengan contoh error per masalah,
        # supaya user tahu apa yang salah dan tidak perlu lihat proyek rusak.
        hasil_scan = scan_zip.scan(zf, akar)
        # Rakit SUNGGUHAN di direktori sementara: pemeriksaan teks tidak cukup,
        # proyek yang lolos scan tapi gagal dirakit dulu baru ketahuan saat apply.
        hasil_scan = scan_zip.uji_rakit(zf, hasil_scan, _tulis_index, ROOT)
        if hanya_scan:
            # mode periksa saja: berhenti di sini, nol byte ditulis ke disk
            return self._json(hasil_scan, 200 if hasil_scan["ok"] else 422)
        if not hasil_scan["ok"]:
            return self._json({
                "galat": "isi zip tidak sesuai",
                "masalah": hasil_scan["masalah"],
                "ringkas": hasil_scan["ringkas"],
            }, 422)

        # nama proyek: dari folder zip, kalau tidak ada dari nama file
        if not akar:
            nama = re.sub(r"[^\w.-]+", "-", self.headers.get("X-Nama-Proyek") or "proyek").strip("-.") or "proyek"
        else:
            nama = akar.rstrip("/").rsplit("/", 1)[-1]
        nama = re.sub(r"[^\w.-]+", "-", nama).strip("-.").lower()
        if not nama:
            return self._json({"galat": "nama proyek tidak valid"}, 400)

        tujuan = ROOT / nama
        if "/" in nama or "\\" in nama or nama.startswith(".") or tujuan.resolve().parent != ROOT.resolve():
            return self._json({"galat": "nama proyek tidak valid"}, 400)
        if tujuan.exists():
            return self._json({"galat": f"proyek '{nama}' sudah ada"}, 409)

        # ekstrak hanya anggota di bawah akar, tanpa path traversal
        sementara = ROOT / f".tmp-{nama}-{int(time.time())}"
        sementara.mkdir(parents=True)
        ditulis = 0
        try:
            for anggota in nama_isi:
                if akar and not anggota.startswith(akar):
                    continue
                rel = anggota[len(akar):]
                if not rel or rel.startswith("."):
                    continue
                target = (sementara / rel).resolve()
                if sementara.resolve() not in target.parents:
                    continue
                target.parent.mkdir(parents=True, exist_ok=True)
                with zf.open(anggota) as src, open(target, "wb") as dst:
                    dst.write(src.read())
                ditulis += 1
            if not (sementara / "scene.html").is_file():
                raise ValueError("scene.html tidak tersimpan")
            sementara.rename(tujuan)
        except Exception as e:
            shutil.rmtree(sementara, ignore_errors=True)
            return self._json({"galat": f"gagal ekstrak: {e}"}, 400)

        # catat ke DB: judul, durasi, frame, adegan, status
        n_adegan = db_simpan(nama)

        # index.html WAJIB ada. Tanpa ini proyek masuk tapi tidak bisa diputar
        # (preview 404). Dulu diam-diam gagal: upload balas 201 padahal rakit mati.
        try:
            _tulis_index(nama)
        except Exception as e:
            shutil.rmtree(tujuan, ignore_errors=True)
            return self._json({"galat": f"gagal merakit index.html: {e}"}, 500)
        if not (tujuan / "index.html").is_file():
            shutil.rmtree(tujuan, ignore_errors=True)
            return self._json(
                {"galat": "gagal merakit index.html: rakitan tidak menghasilkan berkas"}, 500
            )

        return self._json({"nama": nama, "berkas": ditulis, "adegan": n_adegan,
                           "detail": detail(nama)}, 201)


def main():
    ROOT.mkdir(parents=True, exist_ok=True)
    # DB = indeks. Kalau hilang/basi, bangun ulang dari disk sekali saat start.
    print(f"[db] sinkron awal: {db_sinkron_semua()}", flush=True)
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), H)
    print(f"motion-api :{PORT} root={ROOT}", flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    main()
