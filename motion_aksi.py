"""Aksi lanjutan proyek motion: sisip intro (reusable) + speed ramp.

Filosofi: scene.html adalah sumber kebenaran. Aksi menulis ulang file ini
dengan patch minimal, bukan menyentuh index.html (index dibangun ulang oleh
rakit). Titik sisip intro ditandai komentar `//@INTRO:<nama>` supaya bisa
dicabut bersih tanpa menebak-nebak.

Dua aksi:
  intro   - tempel blok render intro di scene.html, geser semua waktu +dur
  kecepatan - ubah laju panggilan SCENE.frame(t) lewat T_SPEED, plus dur total
"""
from __future__ import annotations

import re
import shutil
from pathlib import Path

PENANDA_INTRO = "//@INTRO:"
PENANDA_SPEED = "//@SPEED:"

# Blok yang boleh dipakai sebagai intro: nama folder -> keterangan.
# syarat: scene.html punya `klebetCtx` + fungsi `klebetLatar` (intro Klebet asli).
KATALOG_INTRO = {
    "intro-klebet": {
        "judul": "Intro Klebet",
        "ket": "Avatar + kartu identitas + terminal. 8 detik, subtitle mati.",
        "dur": 8.0,
    },
}


# ---------------------------------------------------------------- util

def _bersih(nama: str) -> str:
    return re.sub(r"[^a-z0-9\-_]", "", (nama or "").lower())


def baca_scene(d: Path) -> str:
    return (d / "scene.html").read_text(encoding="utf-8")


def tulis_scene(d: Path, teks: str) -> None:
    (d / "scene.html").write_text(teks, encoding="utf-8")


def dur_sekarang(teks: str) -> float:
    """Ambil `dur: <angka>` dari blok SCENE. Fallback 0."""
    m = re.search(r"\bdur:\s*([0-9.]+)", teks)
    return float(m.group(1)) if m else 0.0


def intro_terpasang(teks: str) -> str | None:
    """Nama intro yang sudah menempel, atau None.

    Dua pola dideteksi: penanda `//@INTRO:<nama>` (dipasang lewat aksi ini) dan
    pola manual lama (`var T_INTRO = ...` + pemanggilan `klebetLatar`), yang
    dulu dipasang tangan sebelum aksi ada.
    """
    m = re.search(re.escape(PENANDA_INTRO) + r"([a-z0-9\-_]+)", teks)
    if m:
        return m.group(1)
    if re.search(r"\bvar T_INTRO\s*=", teks) and "klebetLatar(" in teks:
        return "intro-klebet"
    return None


def speed_terpasang(teks: str) -> float:
    m = re.search(re.escape(PENANDA_SPEED) + r"\s*([0-9.]+)", teks)
    return float(m.group(1)) if m else 1.0


# key waktu yang harus ikut bergeser saat intro disisip/dicabut.
# Bentuk `t:` (objek JS) DAN `"t":` (JSON inline di peristiwa[]) dua-duanya kena.
_KUNCI_WAKTU = r"(?:\"(?:dur|at|t|t0|t1)\"|(?:dur|at|t|t0|t1))"


def _geser_waktu(teks: str, delta: float) -> str:
    """Geser semua nilai waktu di teks sebesar `delta` detik (boleh negatif)."""

    def ganti(m):
        baru = float(m.group(2)) + delta
        if baru < 0:
            baru = 0.0
        return f"{m.group(1)}{baru:g}"

    # angka boleh `.15` (tanpa nol depan) - scene Gemini sering menulis begitu
    teks = re.sub(
        rf"({_KUNCI_WAKTU}\s*:\s*)(-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+))", ganti, teks
    )
    teks = re.sub(
        r"(\bT_B[0-9]+_END\s*=\s*)([0-9]+(?:\.[0-9]+)?)", ganti, teks
    )
    return teks


# ---------------------------------------------------------------- introspeksi

def _blok_intro(sumber: Path) -> tuple[str, str]:
    """Ambil (blok_script, blok_frame) dari scene intro.

    blok_script = semua `var klebet*` + KLEBET_* (definisi fungsi & palet)
    blok_frame  = 6 baris pemanggilan gambar di SCENE.frame
    """
    teks = baca_scene(sumber)
    m = re.search(r"<!--@SCRIPT-->(.*)$", teks, re.S)
    if not m:
        raise ValueError("scene intro tidak punya blok <!--@SCRIPT-->")
    script = m.group(1)

    # buang SCENE { ... } di ekor - scene intro tidak ikut, cuma helper-nya
    potong = script.find("var SCENE = {")
    if potong > 0:
        script = script[:potong]

    if "klebetLatar" not in script:
        raise ValueError("blok intro tidak memuat fungsi klebetLatar")
    return script.rstrip(), ""


def _frame_intro(nama: str) -> str:
    return (
        f"    //@INTRO:{nama} - digambar ke canvas sendiri lalu ditempel\n"
        f"    klebetCtx.clearRect(0, 0, W, H);\n"
        f"    klebetLatar(klebetCtx, t);\n"
        f"    klebetAvatar(klebetCtx, W * 0.5, H * 0.23, t);\n"
        f"    klebetIdentitas(klebetCtx, t);\n"
        f"    klebetKartu(klebetCtx, t);\n"
        f"    klebetTerminal(klebetCtx, t);\n"
        f"    klebetVignette(klebetCtx, t);\n"
    )


# ---------------------------------------------------------------- aksi: intro

def pasang_intro(d: Path, nama_intro: str, akar_proyek: Path) -> dict:
    """Sisip intro di awal scene + geser semua waktu. Idempoten (tolak kalau ada)."""
    nama_intro = _bersih(nama_intro)
    if nama_intro not in KATALOG_INTRO:
        raise ValueError(f"intro tidak dikenal: {nama_intro}")

    sumber = akar_proyek / nama_intro
    if not (sumber / "scene.html").is_file():
        raise ValueError(f"folder intro hilang: {sumber}")

    teks = baca_scene(d)
    if intro_terpasang(teks):
        raise ValueError(f"proyek sudah punya intro: {intro_terpasang(teks)}")

    blok, _ = _blok_intro(sumber)
    dur_intro = KATALOG_INTRO[nama_intro]["dur"]
    dur_lama = dur_sekarang(teks)
    if dur_lama <= 0:
        raise ValueError("scene tidak punya `dur:` di SCENE")

    # 1. definisi helper intro: tempel sebelum `SCENE = {` (var/const/let semua diterima)
    m_scene = re.search(r"^(?:(?:var|const|let)\s+)?SCENE\s*=\s*\{\s*\n?", teks, re.M)
    if not m_scene:
        raise ValueError("scene tidak punya `SCENE = {`")
    teks = teks[: m_scene.start()] + (
        f"//@INTRO-MULAI {nama_intro} (dur {dur_intro}s)\n"
        f"var T_INTRO = {dur_intro:g};\n"
        f"var klebetCv = kanvas(W, H, $('#stage'));\n"
        f"var klebetCtx = klebetCv.getContext('2d');\n"
        f"{blok}\n"
        f"//@INTRO-SELESAI\n\n"
    ) + teks[m_scene.start():]

    # 2. geser semua waktu di blok SCENE (setelah penanda SELESAI).
    #    Dua bentuk key harus ditangani: `t: 2.2` (objek JS) dan `"t": 2.2`
    #    (JSON inline di peristiwa[]). Kalau hanya bentuk pertama, label
    #    peristiwa tertinggal 8 detik dari suaranya.
    kepala, _, ekor = teks.partition("//@INTRO-SELESAI\n")
    ekor = _geser_waktu(ekor, dur_intro)
    teks = kepala + "//@INTRO-SELESAI\n" + ekor

    # 3. frame(): gambar intro ke canvas terpisah lalu tempel ke canvas utama.
    #    `subFrame(t)` dipanggil MESIN terpisah dari SCENE.frame, jadi `return`
    #    di sini TIDAK menghentikan subtitle proyek. Karena itu kata.js digeser
    #    +dur_intro (lihat _geser_kata_js) supaya kata pertama proyek jatuh
    #    setelah intro, dan `MF_SUB_TUNDA` dipakai mesin untuk mematikan sub
    #    selama t < T_INTRO (lihat patch core di bawah).
    if "if (t < T_INTRO)" in teks or "t = t - T_INTRO" in teks:
        raise ValueError(
            "frame() sudah punya blok intro padahal penanda hilang - scene rusak, "
            "cabut manual dulu"
        )
    teks = re.sub(
        r"(frame\(t\)\s*\{\s*\n)",
        "\\1"
        "    if (t < T_INTRO) {\n"
        "      klebetCtx.clearRect(0, 0, W, H);\n"
        "      klebetLatar(klebetCtx, t);\n"
        "      klebetAvatar(klebetCtx, W * 0.5, H * 0.23, t);\n"
        "      klebetIdentitas(klebetCtx, t);\n"
        "      klebetKartu(klebetCtx, t);\n"
        "      klebetTerminal(klebetCtx, t);\n"
        "      klebetVignette(klebetCtx, t);\n"
        "      X.setTransform(1, 0, 0, 1, 0, 0);\n"
        "      X.clearRect(0, 0, W, H);\n"
        "      X.drawImage(klebetCv, 0, 0);\n"
        "      return;\n"
        "    }\n"
        "    t = t - T_INTRO;\n",
        teks,
        count=1,
    )

    # 4. subtitle intro: mesin memanggil subFrame(t) TERPISAH dari SCENE.frame,
    #    jadi `return` di frame() tidak mematikan subtitle. Dua langkah:
    #    (a) geser kata.js +dur_intro supaya kata proyek mulai setelah intro,
    #    (b) set window.MF_SUB_MULAI = dur_intro; mesin memakai ini sebagai
    #        ambang mati subtitle selama intro (lihat patch subFrame).
    _geser_kata_js(d, dur_intro)

    # 5. audio intro: tanpa ini intro tampil TANPA suara. Salin MP3 ke
    #    assets/audio dan sisipkan ke audio.vo paling depan dengan at:0.
    _pasang_audio_intro(d, akar_proyek, nama_intro, dur_intro)

    tulis_scene(d, teks)
    return {
        "intro": nama_intro,
        "dur_intro": dur_intro,
        "dur_lama": dur_lama,
        "dur_baru": dur_lama + dur_intro,
    }


def _pasang_audio_intro(d: Path, akar_proyek: Path, nama: str, dur: float) -> None:
    """Salin VO intro ke proyek + sisip entri audio.vo pertama di scene.html.

    Intro tanpa VO = layar bergerak tanpa suara. Idempoten lewat penanda
    `//@INTRO-AUDIO` di baris entri.
    """
    src_scene = akar_proyek / nama / "scene.html"
    if not src_scene.is_file():
        return
    m = re.search(
        r"audio:\s*\{\s*vo:\s*\[\s*\{\s*src:\s*'([^']+)'\s*,\s*at:\s*[0-9.]+\s*,"
        r"\s*teks:\s*\"([^\"]*)\"",
        src_scene.read_text(encoding="utf-8"),
    )
    if not m:
        return
    src_rel, teks_vo = m.group(1), m.group(2)

    berkas_src = akar_proyek / nama / src_rel
    if not berkas_src.is_file():
        return
    tujuan = d / "assets" / "audio" / "vo-00-intro.mp3"
    tujuan.parent.mkdir(parents=True, exist_ok=True)
    if not tujuan.is_file() or tujuan.stat().st_size != berkas_src.stat().st_size:
        shutil.copy2(berkas_src, tujuan)

    teks = baca_scene(d)
    if "//@INTRO-AUDIO" in teks:
        return
    entri = (
        f"    {{ src: 'assets/audio/vo-00-intro.mp3', at: 0, teks: \"{teks_vo}\" }},"
        f" //@INTRO-AUDIO\n"
    )
    baru, n = re.subn(r"(audio:\s*\{\s*vo:\s*\[\s*\n)", r"\1" + entri, teks, count=1)
    if n:
        tulis_scene(d, baru)


def _geser_kata_js(d: Path, delta: float) -> None:
    """Geser t0/t1 di kata.js. delta negatif = balikkan (cabut intro)."""
    p = d / "kata.js"
    if not p.is_file():
        return
    js = p.read_text(encoding="utf-8")
    m = re.match(r"/\* MF_KATA_GESER ([+-][0-9.]+) \*/\n", js)
    total = 0.0
    if m:
        js = js[m.end():]
        lama = float(m.group(1))
        if delta > 0:
            return  # sudah tergeser, jangan dobel
        # cabut: kembalikan geseran lama. delta hanya penanda arah, bukan tambahan.
        delta = -lama
        total = 0.0
    else:
        total = delta
    before = js
    # format mesin: {"w": "kata", "t0": 0.28, "t1": 0.55}
    js = re.sub(
        r'("t[01]"\s*:\s*)(-?[0-9]*\.?[0-9]+)',
        lambda x: f"{x.group(1)}{float(x.group(2)) + delta:g}",
        js,
    )
    # format Gemini: {i, w, t, e, s}
    js = re.sub(
        r'(\bt\s*:\s*)(-?[0-9]*\.?[0-9]+)(\s*,\s*e\s*:\s*)(-?[0-9]*\.?[0-9]+)',
        lambda x: (
            f"{x.group(1)}{float(x.group(2)) + delta:g}"
            f"{x.group(3)}{float(x.group(4)) + delta:g}"
        ),
        js,
    )
    if js != before:
        head = f"/* MF_KATA_GESER {total:+g} */\n" if abs(total) > 1e-9 else ""
        p.write_text(head + js, encoding="utf-8")
    elif m:
        # angka tidak berubah tapi marker masih ada - bersihkan
        p.write_text(js, encoding="utf-8")


def cabut_intro(d: Path) -> dict:
    """Balikkan pasang_intro: buang blok + geser waktu kembali."""
    teks = baca_scene(d)
    nama = intro_terpasang(teks)
    if not nama:
        raise ValueError("proyek tidak punya intro")

    kepala, _, ekor = teks.partition("//@INTRO-SELESAI\n")
    if "//@INTRO-MULAI" in kepala:
        kepala = kepala.split("//@INTRO-MULAI")[0]

    dur_intro = KATALOG_INTRO.get(nama, {}).get("dur", 0.0)
    ekor = _geser_waktu(ekor, -dur_intro)

    # buang SEMUA blok render intro di frame() - dulu cuma yang pertama, sisa
    # blok kedua bikin `T_INTRO is not defined` setelah T_INTRO ikut terhapus.
    ekor = re.sub(
        r"\n\s*if \(t < T_INTRO\) \{.*?\n\s*\}\n\s*t = t - T_INTRO;\n",
        "\n",
        ekor,
        flags=re.S,
    )
    # bersihkan sisa kalau ada varian tanpa return
    ekor = re.sub(
        r"\n\s*if \(t < T_INTRO\) \{.*?\n\s*\}\n", "\n", ekor, flags=re.S
    )
    # buang entri audio intro (baris penanda //@INTRO-AUDIO) + MP3-nya
    kepala = re.sub(r"^\s*\{[^\n]*//@INTRO-AUDIO\n", "", kepala, flags=re.M)
    tulis_scene(d, kepala + ekor)
    (d / "assets" / "audio" / "vo-00-intro.mp3").unlink(missing_ok=True)
    if dur_intro:
        _geser_kata_js(d, -dur_intro)
    return {"dicabut": nama, "dur_intro": dur_intro}


# ---------------------------------------------------------------- aksi: speed

SPEED_SAH = {1.0, 2.0, 4.0, 8.0, 12.0}


def pasang_speed(d: Path, faktor: float) -> dict:
    """Percepat pemutaran: frame(t) dipanggil dengan t*faktor. Dur ikut turun."""
    faktor = float(faktor)
    if faktor not in SPEED_SAH:
        raise ValueError(f"faktor harus salah satu: {sorted(SPEED_SAH)}")

    teks = baca_scene(d)
    lama = speed_terpasang(teks)

    # lepas speed sebelumnya dulu supaya idempoten
    if lama != 1.0:
        teks = cabut_speed(d, tulis=False)

    dur_asli = dur_sekarang(teks)

    if faktor == 1.0:
        tulis_scene(d, teks)
        return {"faktor": 1.0, "dur_baru": dur_asli, "dari": lama}

    if "frame(t)" not in teks:
        raise ValueError("SCENE tidak punya frame(t)")

    # Sisip setelah blok intro (kalau ada), supaya intro TIDAK ikut dipercepat -
    # intro adalah bumper tetap 8 detik. Tanpa intro, sisip di awal frame().
    if "t = t - T_INTRO;" in teks:
        teks = teks.replace(
            "t = t - T_INTRO;",
            f"t = t - T_INTRO;\n    //@SPEED:{faktor:g} diminta user - konten utama dipercepat\n"
            f"    t = t * {faktor:g};",
            1,
        )
    else:
        teks = re.sub(
            r"(frame\(t\)\s*\{\s*\n)",
            f"\\1    //@SPEED:{faktor:g} diminta user - t dipercepat\n    t = t * {faktor:g};\n",
            teks,
            count=1,
        )
    # dur total: intro tetap penuh, sisa konten dibagi faktor
    m_intro = re.search(r"\bvar T_INTRO\s*=\s*([0-9.]+)", teks)
    t_intro = float(m_intro.group(1)) if m_intro else 0.0
    teks = re.sub(
        r"(\bdur:\s*)([0-9]+(?:\.[0-9]+)?)",
        lambda m: f"{m.group(1)}{t_intro + (float(m.group(2)) - t_intro) / faktor:g}",
        teks,
        count=1,
    )

    tulis_scene(d, teks)
    return {"faktor": faktor, "dur_baru": dur_asli / faktor, "dari": lama}


def cabut_speed(d: Path, tulis: bool = True) -> str:
    """Hapus efek speed, kembalikan teks scene yang sudah dipulihkan.

    `tulis=False` dipakai pasang_speed supaya tidak ada dua kali baca-tulis file
    dalam satu operasi - itu yang dulu bikin marker speed terbaca dari teks basi.
    """
    teks = baca_scene(d)
    faktor = speed_terpasang(teks)
    if faktor == 1.0:
        return teks
    teks = re.sub(
        r"\n\s*//@SPEED:.*?\n\s*t = t \* [0-9.]+;", "", teks, flags=re.S
    )
    # dur: intro tetap penuh, sisa konten dikali balik
    m_intro = re.search(r"\bvar T_INTRO\s*=\s*([0-9.]+)", teks)
    t_intro = float(m_intro.group(1)) if m_intro else 0.0
    teks = re.sub(
        r"(\bdur:\s*)([0-9]+(?:\.[0-9]+)?)",
        lambda m: f"{m.group(1)}{t_intro + (float(m.group(2)) - t_intro) * faktor:g}",
        teks,
        count=1,
    )
    if tulis:
        tulis_scene(d, teks)
    return teks


# ---------------------------------------------------------------- ringkasan

def ringkas(d: Path, akar_proyek: Path) -> dict:
    teks = baca_scene(d)
    tersedia = []
    for nama, info in KATALOG_INTRO.items():
        if (akar_proyek / nama / "scene.html").is_file():
            tersedia.append({"nama": nama, **info})
    return {
        "intro": intro_terpasang(teks),
        "intro_tersedia": tersedia,
        "speed": speed_terpasang(teks),
        "speed_pilihan": sorted(SPEED_SAH),
        "dur": dur_sekarang(teks),
    }
