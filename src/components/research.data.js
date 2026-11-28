export const inspiration = [
  { name: "Awwwards", url: "https://www.awwwards.com/websites/", note: "Site of the day, eksperimental" },
  { name: "Godly", url: "https://godly.website/", note: "Bold, astronomically good" },
  { name: "SaaSpo", url: "https://saaspo.com/", note: "Dashboard SaaS/B2B" },
  { name: "Mobbin", url: "https://mobbin.com/", note: "Pattern UI mobile app nyata" },
  { name: "Bento Grids", url: "https://bentogrids.com/", note: "Layout grid bento" },
  { name: "Lapa Ninja", url: "https://lapa.ninja/", note: "Landing fokus konversi" },
  { name: "One Page Love", url: "https://onepagelove.com/", note: "Single page" },
  { name: "SiteInspire", url: "https://www.siteinspire.com/", note: "High-end polished" },
  { name: "Httpster", url: "https://httpster.net/", note: "Anti-mainstream" },
  { name: "Minimal Gallery", url: "https://minimal.gallery/", note: "Minimalis murni" },
  { name: "Land-book", url: "https://land-book.com/", note: "Katalog landing page" },
  { name: "Muzli", url: "https://me.muz.li/", note: "Feed realtime" },
  { name: "UI Movement", url: "https://uimovement.com/", note: "Animasi UI interaktif" },
  { name: "Collect UI", url: "https://collectui.com/", note: "Komponen harian" },
  { name: "CSS Design Awards", url: "https://www.cssdesignawards.com/", note: "Award CSS" },
  { name: "Calltoinspiration", url: "https://calltoinspiration.com/", note: "Pola marketing" },
  { name: "Curated Design", url: "https://www.curated.design/", note: "Minimal kurasi" },
  { name: "Dark Mode Design", url: "https://www.darkmodedesign.com/", note: "Khusus dark UI" },
];

export const libraries = [
  {
    name: "Motion (ex Framer Motion)",
    size: "3.12 kB",
    license: "MIT, open source",
    best: "React, layout animation, gestures, spring, scroll",
    note: "204 juta download/bulan. 2.5x lebih cepat dari GSAP untuk nilai unknown.",
    pick: true,
  },
  {
    name: "GSAP",
    size: "27.29 kB",
    license: "Closed source, milik Webflow",
    best: "Timeline kompleks, SVG morph, scroll trigger",
    note: "Lisensi melarang dipakai di tool pesaing Webflow, dan bisa dicabut sepihak.",
    pick: false,
  },
  {
    name: "React Spring",
    size: "~12 kB",
    license: "MIT",
    best: "Fisika spring, gesture drag",
    note: "29k stars, 788k download/minggu. Bagus kalau butuh feel fisika.",
    pick: false,
  },
  {
    name: "Anime.js v4",
    size: "~9 kB",
    license: "MIT",
    best: "SVG, timeline, target CSS",
    note: "66k stars, 319k download/minggu.",
    pick: false,
  },
  {
    name: "CSS native (animation-timeline)",
    size: "0 kB",
    license: "Platform",
    best: "Scroll reveal, progress bar, parallax",
    note: "Jalan di compositor, nol JS. Ini yang gue pakai di lab ini.",
    pick: true,
  },
];

export const patterns = [
  {
    name: "Scroll-driven reveal",
    tech: "CSS animation-timeline: view()",
    why: "Nol JS, jalan off main thread, gak bisa bikin layout thrash.",
  },
  {
    name: "Scroll progress bar",
    tech: "animation-timeline: scroll(root block)",
    why: "Satu properti, scaleX dari 0 ke 1. Gantinya scroll listener.",
  },
  {
    name: "Magnetic hover",
    tech: "translate + spring",
    why: "Elemen geser ke arah kursor. Wajib dimatikan di touch device.",
  },
  {
    name: "Infinite marquee",
    tech: "CSS keyframes translate3d -50%",
    why: "Duplikat konten 2x, animasi -50%, loop mulus. Pause saat hover.",
  },
  {
    name: "Bento grid",
    tech: "CSS grid + span",
    why: "Grid asimetris, glow radial ikut kursor via CSS variable --mx/--my.",
  },
  {
    name: "Ripple click",
    tech: "transform scale + opacity",
    why: "Material feedback. Muncul di titik klik, hapus node setelah selesai.",
  },
  {
    name: "Skeleton shimmer",
    tech: "gradient translateX",
    why: "Bikin loading terasa lebih cepat. Lebih baik dari spinner.",
  },
  {
    name: "View Transition",
    tech: "document.startViewTransition",
    why: "Morph antar halaman tanpa framework. Chrome 126+ untuk cross-document.",
  },
];

export const pitfalls = [
  "Animate cuma `transform` dan `opacity`. Sisanya picu layout/paint.",
  "Jangan animasi `width`/`height`/`top`/`left` - pakai `transform: scale/translate`.",
  "Wajib hormati `prefers-reduced-motion`. Bukan opsional, ini aksesibilitas.",
  "Matikan animasi saat tab hidden (`visibilitychange`) biar baterai aman.",
  "Cap `devicePixelRatio` di 2 untuk canvas. Di 3, biaya render naik 2.25x.",
  "Marquee: `will-change: transform` hanya saat aktif, jangan permanen.",
  "Jangan pakai `scroll` listener buat progress. Pakai `animation-timeline`.",
  "Test di device low-end. Animasi 60fps di MacBook bisa 20fps di HP murah.",
];
