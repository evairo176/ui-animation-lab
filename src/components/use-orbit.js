import { useEffect, useRef, useState } from "react";

const reduceMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Satu pesawat (atau N pesawat) bergerak mengelilingi globe di sepanjang
 * orbit elips. Posisi dihitung manual tiap frame supaya bisa disinkronkan
 * dengan rotasi globe dan arc jejak.
 *
 * Tidak pakai lib: trigonometri + requestAnimationFrame.
 */
export function useOrbit({ count = 1, period = 9000, paused = false } = {}) {
  const [angles, setAngles] = useState(() =>
    Array.from({ length: count }, (_, i) => (i / count) * 360),
  );

  useEffect(() => {
    if (paused || reduceMotion()) return;

    let raf = 0;
    let start = 0;
    const speed = 360 / period; // derajat per ms

    const loop = (t) => {
      if (!start) start = t;
      const base = ((t - start) * speed) % 360;
      setAngles(Array.from({ length: count }, (_, i) => (base + (i / count) * 360) % 360));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(raf);
  }, [count, period, paused]);

  return angles;
}

/** Globe berdenyut halus (napas), bukan putar. */
export function usePulse({ enabled = true, period = 4200 } = {}) {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (!enabled || reduceMotion()) return;
    let raf = 0;
    let start = 0;
    const loop = (t) => {
      if (!start) start = t;
      setPhase(Math.sin(((t - start) / period) * Math.PI * 2));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [enabled, period]);

  return phase;
}

/** Titik di orbit elips. */
export function orbitPoint(angleDeg, rx, ry) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: Math.cos(rad) * rx, y: Math.sin(rad) * ry };
}

/** Sudut rotasi pesawat supaya selalu menyinggung jalur. */
export function tangentAngle(angleDeg) {
  return angleDeg;
}

/** Ref buat deteksi canvas/svg siap ukur (dipakai kalau butuh viewBox dinamis). */
export function useSvgSize() {
  const ref = useRef(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, size };
}
