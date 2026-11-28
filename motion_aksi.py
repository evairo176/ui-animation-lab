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
    # pola manual lama. JANGAN syaratkan `var T_INTRO =`: cabut_intro versi lama
    # menghapus deklarasinya lebih dulu lalu gagal membuang guard, jadi scene
    # setengah-rusak punya guard `t < T_INTRO` tanpa deklarasi. Kalau deteksi
    # menolak kondisi itu, cabut tidak bisa memperbaiki scene yang dia rusaki.
    if "klebetLatar(" in teks or "if (t < T_INTRO)" in teks or "t = t - T_INTRO" in teks:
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
    # deklarasi klebetCv/klebetCtx bisa dobel kalau scene pernah dipasang-cabut
    # manual; `var` dobel = canvas intro ganda. Sisakan yang pertama.
    for _var in ("klebetCv", "klebetCtx"):
        pola = rf"^[ \t]*var[ \t]+{_var}\b[^\n]*\n"
        if len(re.findall(pola, teks, flags=re.M)) > 1:
            _sisa = [True]

            def _kunci(m, _v=_var, _s=_sisa):
                if _s[0]:
                    _s[0] = False
                    return m.group(0)
                return ""

            teks = re.sub(pola, _kunci, teks, flags=re.M)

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
    # nama context canvas utama berbeda per proyek: `X`, `papanCtx`, `ctx`, ...
    # Tebak dari deklarasi nyata supaya blok intro tidak pakai nama hantu (`X is
    # not defined` di scene yang canvas-nya bernama papanCtx).
    m_ctx = re.search(
        r"\b(?:var|let|const)\s+(\w*[Cc]tx)\s*=\s*\w+\.getContext\(\s*['\"]2d['\"]\s*\)",
        teks,
    )
    ctx = m_ctx.group(1) if m_ctx else "X"
    # PENTING: yang dipanggil mesin adalah `SCENE_.frame(t)` (lihat core:
    # `function frame(t){SCENE_.frame&&SCENE_.frame(t);...}`), BUKAN
    # `function frame(t)` top-level. Scene boleh punya `function frame(t)`
    # yatim (wrapper lama) dan regex `frame\(t\) \{` akan menangkap yang
    # PERTAMA = wrapper yatim -> blok intro tidak pernah dieksekusi dan
    # frame proyek jalan dari t=0. Jadi sisip ke `frame(t) {` SETELAH
    # `var SCENE = {`.
    i_scene = teks.find("var SCENE = {")
    if i_scene < 0:
        i_scene = teks.find("SCENE = {")
    if i_scene < 0:
        raise ValueError("scene tidak punya `SCENE = {`")
    m_frame = re.search(r"frame\(t\)\s*\{\s*\n", teks[i_scene:])
    if not m_frame:
        raise ValueError("SCENE tidak punya method frame(t)")
    blok_intro = (
        "    if (t < T_INTRO) {\n"
        "      if (klebetCv.style.visibility === 'hidden') klebetCv.style.visibility = 'visible';\n"
        "      klebetCtx.clearRect(0, 0, W, H);\n"
        "      klebetLatar(klebetCtx, t);\n"
        "      klebetAvatar(klebetCtx, W * 0.5, H * 0.23, t);\n"
        "      klebetIdentitas(klebetCtx, t);\n"
        "      klebetKartu(klebetCtx, t);\n"
        "      klebetTerminal(klebetCtx, t);\n"
        "      klebetVignette(klebetCtx, t);\n"
        f"      {ctx}.setTransform(1, 0, 0, 1, 0, 0);\n"
        f"      {ctx}.clearRect(0, 0, W, H);\n"
        f"      {ctx}.drawImage(klebetCv, 0, 0);\n"
        "      return;\n"
        "    }\n"
        "    // intro selesai: canvas intro WAJIB disembunyikan. klebetCv ditambahkan\n"
        "    // ke #stage SESUDAH papanCv, jadi tanpa z-index dia menumpuk di atas dan\n"
        "    // menutupi frame proyek selamanya (frame proyek tergambar tapi tak terlihat).\n"
        "    if (klebetCv.style.visibility !== 'hidden') klebetCv.style.visibility = 'hidden';\n"
        "    t = t - T_INTRO;\n"
    )
    pos = i_scene + m_frame.end()
    teks = teks[:pos] + blok_intro + teks[pos:]

    # 4. subtitle intro: mesin memanggil subFrame(t) TERPISAH dari SCENE.frame,
    #    jadi `return` di frame() tidak mematikan subtitle. Dua langkah:
    #    (a) geser kata.js +dur_intro supaya kata proyek mulai setelah intro,
    #    (b) set window.MF_SUB_MULAI = dur_intro; mesin memakai ini sebagai
    #        ambang mati subtitle selama intro (lihat patch subFrame).
    _geser_kata_js(d, dur_intro)

    # 5. audio intro: tanpa ini intro tampil TANPA suara. Salin MP3 ke
    #    assets/audio dan sisipkan ke audio.vo paling depan dengan at:0.
    #    PENTING: tulis scene DULU, baru sisip audio. _pasang_audio_intro baca
    #    dari disk; kalau dipanggil sebelum tulis_scene, entri audio tertimpa
    #    oleh `teks` lama (bug: intro tampil tanpa suara).
    tulis_scene(d, teks)
    _pasang_audio_intro(d, akar_proyek, nama_intro, dur_intro)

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
        r"audio:\s*\{\s*vo:\s*\[\s*\{\s*src:\s*['\"]([^'\"]+)['\"]\s*,\s*at:\s*[0-9.]+\s*,"
        r"\s*teks:\s*(['\"])(.*?)\2",
        src_scene.read_text(encoding="utf-8"),
        re.S,
    )
    if not m:
        return
    src_rel = m.group(1)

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
    # JANGAN sertakan `teks` di entri ini. `mf.py kata` membangkitkan kata
    # subtitle dari SEMUA audio.vo yang punya `teks`, jadi naskah intro Klebet
    # ("Halo, gua Klebet, ...") dulu ikut masuk kata.js dan muncul sebagai
    # subtitle nyasar di frame proyek setelah intro dicabut. Subtitle intro
    # memang dimatikan (gaya: 'mati'), jadi teksnya tidak dibutuhkan.
    entri = "{src:'assets/audio/vo-00-intro.mp3', at: 0, teks:''}, //@INTRO-AUDIO\n"
    # dua bentuk audio.vo hidup: multiline (`vo: [\n  {src...`) dan inline
    # (`vo: [{src:'...'}, {...}]`). Dulu cuma bentuk multiline yang cocok ->
    # entri intro tidak pernah disisip dan intro tampil tanpa suara.
    baru, n = re.subn(
        r"(audio:\s*\{\s*vo:\s*\[\s*)(?:\n\s*)?",
        lambda mm: mm.group(1) + "\n    " + entri,
        teks,
        count=1,
    )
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
    # format Gemini: {i, w, t, e, s}. Kunci boleh berkutip (`"t": 0.45`) atau
    # tidak (`t: 0.45`) - JSON.stringify selalu menulis kutip, jadi kutip WAJIB
    # diterima. Dulu pola `\bt\s*:` tidak cocok pada `"t":` -> kata.js tidak
    # pernah tergeser dan subtitle proyek muncul di tengah intro.
    js = re.sub(
        r'("?t"?\s*:\s*)(-?[0-9]*\.?[0-9]+)(\s*,\s*"?e"?\s*:\s*)(-?[0-9]*\.?[0-9]+)',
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


def _buang_blok(teks: str, pola: str) -> str:
    """Buang blok `pola` + badan `{...}` berdasarkan kurung kurawal SEIMBANG.

    Regex `.*?` tidak bisa dipakai: berhenti di `}` pertama sehingga badan blok
    yang punya `return;` / `if` di dalamnya ikut tertinggal. Sisa itu membuat
    scene masih memakai `T_INTRO` padahal deklarasinya sudah dibuang.
    """
    m = re.search(pola, teks)
    if not m:
        return teks
    # kurung kurawal PEMBUKA blok = `{` pertama SETELAH judul `if (...)`,
    # bukan setelah pola penuh: pola boleh memuat `\{` penutup judul, dan
    # badan blok sendiri sering punya `{` (mis. `if (x) {`).
    i = teks.find("{", m.start())
    if i < 0:
        return teks
    dalam, j = 0, i
    while j < len(teks):
        if teks[j] == "{":
            dalam += 1
        elif teks[j] == "}":
            dalam -= 1
            if dalam == 0:
                break
        j += 1
    return teks[: m.start()] + "\n" + teks[j + 1 :].lstrip("\n")


def _bersih_intro_sisa(teks: str) -> str:
    """Buang sisa intro manual: helper klebet*, canvas intro, deklarasi T_INTRO."""
    hasil = teks
    for _ in range(60):
        m = re.search(
            r"\n[ \t]*(?:function\s+(klebet\w+)\s*\(|(?:var|let|const)\s+(klebet\w+)\s*=)",
            hasil,
        )
        if not m:
            break
        awal = m.start()
        i = hasil.find("{", m.end())
        if i < 0:
            break
        dalam, j = 0, i
        while j < len(hasil):
            if hasil[j] == "{":
                dalam += 1
            elif hasil[j] == "}":
                dalam -= 1
                if dalam == 0:
                    break
            j += 1
        akhir = j + 1
        if hasil[akhir : akhir + 1] == ";":
            akhir += 1
        hasil = hasil[:awal] + hasil[akhir:]
    hasil = re.sub(r"\n[ \t]*(?:var|let|const)\s+klebet(?:Cv|Ctx)\b[^\n]*\n", "\n", hasil)
    hasil = re.sub(r"\bT_INTRO \+ ", "", hasil)
    hasil = re.sub(r"\(t - T_INTRO\)", "t", hasil)
    hasil = re.sub(r"\bT_INTRO\b", "0", hasil)
    return hasil


def cabut_intro(d: Path) -> dict:
    """Balikkan pasang_intro: buang blok + geser waktu kembali.

    Dua jalur: (a) scene berpenanda `//@INTRO-MULAI/SELESAI` hasil pasang_intro,
    (b) scene intro manual lama (cuma `T_INTRO` + `klebet*`). Jalur (b) penting
    karena `partition` pada marker yang tidak ada menghasilkan ekor kosong, dan
    regex pembersih jadi tidak pernah jalan - dulu cabut "sukses" tapi file
    tidak berubah sama sekali.
    """
    teks = baca_scene(d)
    nama = intro_terpasang(teks)
    if not nama:
        raise ValueError("proyek tidak punya intro")

    dur_intro = KATALOG_INTRO.get(nama, {}).get("dur", 0.0)

    if "//@INTRO-SELESAI" in teks:
        kepala, _, ekor = teks.partition("//@INTRO-SELESAI\n")
        if "//@INTRO-MULAI" in kepala:
            kepala = kepala.split("//@INTRO-MULAI")[0]
        kepala = re.sub(r"^\s*\{[^\n]*//@INTRO-AUDIO\n", "", kepala, flags=re.M)
        # PENTING: blok `if (t < T_INTRO)` disuntik ke `function frame(t)` yang
        # letaknya SEBELUM `//@INTRO-MULAI` (definisi helper ditaruh sebelum
        # `SCENE = {`). Jadi blok guard ada di `kepala`, bukan `ekor`. Dulu yang
        # dibersihkan cuma `ekor` -> guard + pemanggilan klebet* tertinggal dan
        # `intro_terpasang()` terus melapor intro masih terpasang.
        # Urutan: buang blok guard SEBELUM _geser_waktu (geser mengubah angka
        # di dalam blok sehingga pola bisa tidak cocok lagi).
        kepala = _buang_blok(kepala, r"\n[ \t]*if \(t < T_INTRO\) \{")
        kepala = re.sub(r"\n[ \t]*t = t - T_INTRO;\n", "\n", kepala)
        kepala = _bersih_intro_sisa(kepala)
        ekor = _buang_blok(ekor, r"\n[ \t]*if \(t < T_INTRO\) \{")
        ekor = re.sub(r"\n[ \t]*t = t - T_INTRO;\n", "\n", ekor)
        ekor = _geser_waktu(ekor, -dur_intro)
        ekor = _bersih_intro_sisa(ekor)
        hasil = kepala + ekor
    else:
        # jalur (b): intro manual. Buang guard dari frame(), offset T_INTRO,
        # deklarasi T_INTRO, dan seluruh helper klebet*, lalu geser waktu balik.
        # Penting: kalau `var T_INTRO = ...` SUDAH hilang, berarti cabut_intro
        # versi lama sempat menghapus deklarasinya (dan menggeser dur+audio)
        # sebelum gagal membuang guard. Jangan geser waktu untuk kedua kalinya -
        # dulu ini menghasilkan dur 147.5 dan voice 8 detik terlalu awal.
        waktu_sudah_digeser = not re.search(r"\b(?:var|let|const)\s+T_INTRO\s*=", teks)
        hasil = re.sub(
                r"\n[ \t]*//[^\n]*intro Klebet[^\n]*\n", "\n", teks, flags=re.I
            )
        # PENTING: `if (t < T_INTRO) { ... }` tidak boleh dibuang dengan `.*?` —
        # non-greedy berhenti di `}` pertama (mis. `return;` di dalam blok), jadi
        # badan blok ikut tinggal dan scene jadi `T_INTRO is not defined`.
        # Buang berdasarkan kurung kurawal SEIMBANG.
        hasil = _buang_blok(hasil, r"\n[ \t]*if \(t < T_INTRO\) \{")
        hasil = re.sub(r"\n[ \t]*t = t - T_INTRO;\n", "\n", hasil)
        hasil = re.sub(r"\n[ \t]*(?:var|let|const) T_INTRO = [0-9.]+;\n", "\n", hasil)
        hasil = _bersih_intro_sisa(hasil)
        hasil = re.sub(r"\n[ \t]*(?:var|let|const) T_INTRO = [0-9.]+;\n", "\n", hasil)
        hasil = re.sub(r"\n[ \t]*//[^\n]*(?:intro-klebet|di-offset)[^\n]*\n", "\n", hasil, flags=re.I)
        if not waktu_sudah_digeser:
            hasil = _geser_waktu(hasil, -dur_intro)
        hasil = re.sub(r"^\s*\{[^\n]*//@INTRO-AUDIO\n", "", hasil, flags=re.M)

    tulis_scene(d, hasil)
    # sapu bersih semua bentuk entri VO intro, di kepala MAUPUN ekor.
    # Baris audio.vo sering berada setelah //@INTRO-SELESAI, jadi regex yang
    # cuma jalan di `kepala` meninggalkan entri hantu (dobel suara saat pasang ulang).
    t2 = baca_scene(d)
    t3 = re.sub(r"^\s*\{[^\n]*vo-(?:00-)?intro\.mp3[^\n]*\n", "", t2, flags=re.M)
    if t3 != t2:
        tulis_scene(d, t3)
    (d / "assets" / "audio" / "vo-00-intro.mp3").unlink(missing_ok=True)
    (d / "assets" / "audio" / "vo-intro.mp3").unlink(missing_ok=True)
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
