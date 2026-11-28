import { useState, useMemo, useEffect, useCallback } from "react";
import { NAV, STATS, CHART, TRANSACTIONS, TRAFFIC } from "./dashboard.data.js";

/** Nav aktif + collapse sidebar + state group dropdown. */
export function useNav() {
  const [active, setActive] = useState(NAV[0].id);
  const [collapsed, setCollapsed] = useState(false);

  // mobile: sidebar jadi drawer. auto tutup tiap ganti menu
  const [drawer, setDrawer] = useState(false);

  // group yang kebuka. default: group parent dari menu aktif
  const [open, setOpen] = useState(() => {
    const p = NAV.find((n) => n.children?.some((c) => c.id === NAV[0].id));
    return p ? [p.id] : [];
  });

  const toggleGroup = (id) =>
    setOpen((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const select = (id) => {
    setActive(id);
    setDrawer(false);
    // buka group parent-nya biar item tetap kelihatan
    const parent = NAV.find((n) => n.children?.some((c) => c.id === id));
    if (parent) setOpen((cur) => (cur.includes(parent.id) ? cur : [...cur, parent.id]));
  };

  // collapse sidebar menutup semua group (ruang sempit)
  const toggleCollapsed = () =>
    setCollapsed((c) => {
      if (!c) setOpen([]);
      return !c;
    });

  return {
    active,
    setActive: select,
    collapsed,
    toggleCollapsed,
    open,
    toggleGroup,
    drawer,
    openDrawer: () => setDrawer(true),
    closeDrawer: () => setDrawer(false),
  };
}

/** Breadcrumb: [parent?, active]. Parent null kalau item top-level. */
export function useBreadcrumb(active) {
  return useMemo(() => {
    const top = NAV.find((n) => n.id === active);
    if (top) return [top.label];
    for (const n of NAV) {
      const child = n.children?.find((c) => c.id === active);
      if (child) return [n.label, child.label];
    }
    return ["Overview"];
  }, [active]);
}

/** Judul halaman turunan dari nav aktif (termasuk child). */
export function usePageTitle(active) {
  return useMemo(() => {
    const top = NAV.find((n) => n.id === active);
    if (top) return top.label;
    for (const n of NAV) {
      const child = n.children?.find((c) => c.id === active);
      if (child) return child.label;
    }
    return "Overview";
  }, [active]);
}

/** Statistik + agregat buat baris kartu atas. */
export function useStats() {
  return useMemo(() => {
    const up = STATS.filter((s) => s.up).length;
    return { items: STATS, upCount: up, totalCount: STATS.length };
  }, []);
}

/**
 * Data chart -> path SVG. Skala normalisasi pakai nilai gabungan
 * current+compare biar dua garis punya sumbu sama.
 */
export function useChart({ width = 720, height = 220, pad = 26 } = {}) {
  return useMemo(() => {
    const all = [...CHART.series, ...CHART.compare];
    const max = Math.max(...all);
    const min = 0;
    const stepX = (width - pad * 2) / (CHART.labels.length - 1);

    const toPt = (v, i) => {
      const x = pad + i * stepX;
      const y = height - pad - ((v - min) / (max - min)) * (height - pad * 2);
      return [x, y];
    };

    const line = (arr) => arr.map((v, i) => toPt(v, i));
    const toPath = (pts) =>
      pts.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
    // area: garis + tutup ke bawah
    const toArea = (pts) =>
      `${toPath(pts)} L${pts[pts.length - 1][0].toFixed(1)} ${height - pad} L${pts[0][0].toFixed(1)} ${height - pad} Z`;

    const cur = line(CHART.series);
    const cmp = line(CHART.compare);

    // titik terakhir buat marker
    const last = cur[cur.length - 1];
    const peak = Math.max(...CHART.series);

    return {
      width,
      height,
      pad,
      labels: CHART.labels,
      currentPath: toPath(cur),
      currentArea: toArea(cur),
      comparePath: toPath(cmp),
      points: cur,
      labelsPos: CHART.labels.map((_, i) => toPt(0, i)[0]),
      last,
      peak,
      total: CHART.series.reduce((a, b) => a + b, 0),
    };
  }, [width, height, pad]);
}

/** Filter transaksi by status. */
export function useTransactions() {
  const [filter, setFilter] = useState("all");
  const rows = useMemo(
    () => (filter === "all" ? TRANSACTIONS : TRANSACTIONS.filter((t) => t.status === filter)),
    [filter],
  );
  const counts = useMemo(() => {
    const c = { all: TRANSACTIONS.length };
    for (const t of TRANSACTIONS) c[t.status] = (c[t.status] ?? 0) + 1;
    return c;
  }, []);
  return { rows, filter, setFilter, counts };
}

/** Traffic breakdown + donut dash offsets. */
export function useTraffic() {
  return useMemo(() => {
    const R = 54;
    const C = 2 * Math.PI * R;
    let acc = 0;
    const slices = TRAFFIC.map((t) => {
      const len = (t.pct / 100) * C;
      const s = { ...t, dash: `${len} ${C - len}`, offset: -acc, R, C };
      acc += len;
      return s;
    });
    return { slices, R, C };
  }, []);
}

/** Jam live buat topbar. */
export function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

/** Sorot kartu mengikuti kursor (efek glass). */
export function useCardGlow() {
  return useCallback((e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, []);
}

/** Format rupiah ringkas. */
export const fmtIDR = (n) =>
  n >= 1_000_000 ? `Rp ${(n / 1_000_000).toFixed(1).replace(".0", "")}jt` : `Rp ${(n / 1000).toFixed(0)}rb`;
