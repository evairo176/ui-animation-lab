import { useCallback, useEffect, useRef, useState } from "react";

const reduceMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Hitung posisi kursor relatif elemen, buat magnetic hover. */
export function useMagnetic(strength = 0.28) {
  const ref = useRef(null);

  const onMove = useCallback(
    (e) => {
      const el = ref.current;
      if (!el || reduceMotion()) return;
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * strength;
      const dy = (e.clientY - (r.top + r.height / 2)) * strength;
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
    },
    [strength]
  );

  const onLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = "transform 420ms cubic-bezier(.22,1,.36,1)";
    el.style.transform = "translate3d(0,0,0)";
    const clear = () => (el.style.transition = "");
    el.addEventListener("transitionend", clear, { once: true });
  }, []);

  return { ref, onMove, onLeave };
}

/** Ripple di titik klik. Render node, hapus setelah animasi selesai. */
export function useRipple() {
  const [ripples, setRipples] = useState([]);

  const spawn = useCallback((e) => {
    if (reduceMotion()) return;
    const host = e.currentTarget;
    const r = host.getBoundingClientRect();
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setRipples((prev) => [
      ...prev,
      { id, x: e.clientX - r.left, y: e.clientY - r.top, size: Math.max(r.width, r.height) },
    ]);
    setTimeout(() => setRipples((prev) => prev.filter((p) => p.id !== id)), 700);
  }, []);

  return { ripples, spawn };
}

/** Glow radial ikut kursor, set CSS var --mx/--my. */
export function usePointerGlow() {
  const onMove = useCallback((e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, []);
  return { onMove };
}

/** Parallax halus dari scroll, tanpa listener berat (pakai rAF). */
export function useParallax(factor = 0.15) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduceMotion()) return;
    let raf = 0;
    let last = 0;

    const tick = () => {
      raf = 0;
      const y = window.scrollY * factor;
      if (Math.abs(y - last) > 0.4) {
        el.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
        last = y;
      }
    };

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [factor]);

  return ref;
}

/** Typewriter untuk label. */
export function useTypewriter(words, speed = 58, pause = 1500) {
  const [text, setText] = useState("");
  const [i, setI] = useState(0);
  const [del, setDel] = useState(false);

  useEffect(() => {
    if (reduceMotion()) {
      setText(words[0] ?? "");
      return;
    }
    const cur = words[i % words.length] ?? "";
    if (!del && text === cur) {
      const t = setTimeout(() => setDel(true), pause);
      return () => clearTimeout(t);
    }
    if (del && text === "") {
      const t = setTimeout(() => {
        setDel(false);
        setI((v) => v + 1);
      }, 200);
      return () => clearTimeout(t);
    }
    const t = setTimeout(
      () => setText(del ? cur.slice(0, text.length - 1) : cur.slice(0, text.length + 1)),
      del ? speed / 2 : speed
    );
    return () => clearTimeout(t);
  }, [text, del, i, words, speed, pause]);

  return text;
}

/** Cek dukungan native scroll-driven animation, buat label status. */
export function useScrollTimelineSupport() {
  const [supported, setSupported] = useState(null);
  useEffect(() => {
    setSupported(
      typeof CSS !== "undefined" && CSS.supports && CSS.supports("animation-timeline: view()")
    );
  }, []);
  return supported;
}
