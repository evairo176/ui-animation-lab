import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { NAV_GROUPS, LEDGER } from "./data.js";

/** Nav aktif + sidebar collapse + command palette. */
export function useShell() {
  const [active, setActive] = useState("topology");
  const [collapsed, setCollapsed] = useState(false);
  // mobile (<lg): sidebar jadi drawer, default tertutup
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [theme, setTheme] = useState(
    () => (typeof localStorage !== "undefined" && localStorage.getItem("zy-theme")) || "dark"
  );

  // terapkan tema ke root + simpan
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem("zy-theme", theme);
  }, [theme]);
  const [syncMode, setSyncMode] = useState("auto"); // "auto" | "sync"

  // ⌘K / Ctrl+K buka command palette
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
      if (e.key === "Escape") setPaletteOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const activeLabel = useMemo(() => {
    for (const g of NAV_GROUPS) {
      const it = g.items.find((i) => i.id === active);
      if (it) return { label: it.label, group: g.label };
    }
    return { label: "Topology Map", group: "Gateway" };
  }, [active]);

  // di mobile, tombol hamburger buka drawer; di desktop collapse ke ikon
  const isMobile = () =>
    typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches;

  const onToggle = () => {
    if (isMobile()) setMobileOpen((v) => !v);
    else setCollapsed((c) => !c);
  };

  const pickNav = (id) => {
    setActive(id);
    if (isMobile()) setMobileOpen(false);
  };

  return {
    active, setActive: pickNav, activeLabel,
    current: { ...activeLabel, id: active },
    collapsed, toggleCollapsed: onToggle, toggleSidebar: onToggle,
    mobileOpen, setMobileOpen,
    paletteOpen, setPaletteOpen,
    syncMode, setSyncMode,
    theme, setTheme, toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")),
  };
}

/**
 * Ledger live: baris baru disisipkan di atas, animasi slide-down + flash.
 * Row dengan flag `fresh` dapat class animasi, dibersihkan setelah 1600ms.
 */
export function useLiveLedger({ enabled = true, intervalMs = 6500 } = {}) {
  const [rows, setRows] = useState(LEDGER);
  const seq = useRef(0);

  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      seq.current += 1;
      const now = new Date();
      const t = now.toTimeString().slice(0, 8);
      const models = ["ag/gemini-2.5-flash-lite", "ag/claude-sonnet-4.5", "ag/gpt-5-mini", "ag/qwen3-max", "ag/deepseek-v3.2"];
      const regions = [
        "US-West (Mountain View)", "US-East (Virginia)", "AP-South (Mumbai)",
        "EU-Central (Frankfurt)", "AP-East (Singapore)", "US-Central (Iowa)",
      ];
      const fresh = {
        id: `live-${seq.current}`,
        model: models[seq.current % models.length],
        time: t,
        ip: "127.0.0.1",
        origin: "Jakarta",
        upstream: regions[seq.current % regions.length],
        status: seq.current % 11 === 0 ? 429 : 200,
        lat: 20 + ((seq.current * 7) % 70),
        fresh: true,
      };
      setRows((cur) => [fresh, ...cur.map((r) => ({ ...r, fresh: false }))].slice(0, 14));

      // cabut flag fresh setelah animasi selesai
      setTimeout(() => {
        setRows((cur) => cur.map((r) => (r.id === fresh.id ? { ...r, fresh: false } : r)));
      }, 1700);
    }, intervalMs);
    return () => clearInterval(id);
  }, [enabled, intervalMs]);

  const stats = useMemo(() => ({
    total: rows.length,
    ok: rows.filter((r) => r.status === 200).length,
    throttled: rows.filter((r) => r.status === 429).length,
    avgLatency: Math.round(rows.reduce((a, r) => a + r.lat, 0) / (rows.length || 1)),
  }), [rows]);

  return { rows, stats };
}

/** Kontrol visualizer: orbit on/off, filter model, burst counter. */
export function useVisualizer() {
  const [orbitOn, setOrbitOn] = useState(true);
  const [model, setModel] = useState("All Models (40)");
  const [burst, setBurst] = useState(0); // increment = trigger burst
  const [zoom, setZoom] = useState(1);

  const replay = useCallback(() => setBurst((b) => b + 1), []);
  const reset = useCallback(() => {
    setModel("All Models (40)");
    setOrbitOn(true);
    setZoom(1);
    setBurst(0);
  }, []);

  return { orbitOn, setOrbitOn, model, setModel, burst, replay, reset, zoom, setZoom };
}

/** Label waktu header: tanggal panjang. */
export function useDateLabel() {
  const [d] = useState(() => new Date());
  return d.toLocaleDateString("en-US", {
    weekday: "short", month: "short", day: "numeric",
  });
}
