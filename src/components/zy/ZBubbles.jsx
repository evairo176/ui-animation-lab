import { useMemo } from "react";

/**
 * Lapisan bubble di belakang card kaca.
 *
 * Taruh sebagai anak pertama di dalam card yang punya class `zy-glass`
 * dan `overflow-hidden` + `rounded-*`. Bubble di-render di z-index -1
 * supaya tampak mengapung di balik permukaan kaca.
 *
 * Posisi/ukuran/durasi di-generate sekali (useMemo) dari seed numerik,
 * jadi tidak berubah tiap re-render dan tiap card dapat pola berbeda.
 *
 * @param {number} seed  pembeda pola antar card (pakai index)
 * @param {number} count jumlah bubble, 3-5 sudah cukup
 */
export function ZBubbles({ seed = 0, count = 4, sizeScale = 1, className = "" }) {
  const bubbles = useMemo(() => {
    // LCG sederhana: deterministik, tanpa dependency
    let s = (seed * 9301 + 49297) % 233280;
    const rnd = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };

    return Array.from({ length: count }, (_, i) => {
      const size = (22 + rnd() * 46) * sizeScale; // 22-68px * scale
      return {
        key: i,
        left: `${6 + rnd() * 84}%`,
        size,
        dur: `${12 + rnd() * 9}s`,
        // delay negatif = langsung di tengah fase, tidak nunggu satu putaran
        delay: `-${(rnd() * 20).toFixed(2)}s`,
        dx: `${(rnd() * 22 - 11).toFixed(1)}px`,
        peak: (0.28 + rnd() * 0.34).toFixed(2),
      };
    });
  }, [seed, count, sizeScale]);

  return (
    <div className={`zy-bubbles ${className}`} aria-hidden="true">
      {bubbles.map((b) => (
        <i
          key={b.key}
          style={{
            left: b.left,
            width: b.size,
            height: b.size,
            "--dur": b.dur,
            "--delay": b.delay,
            "--dx": b.dx,
            "--peak": b.peak,
          }}
        />
      ))}
    </div>
  );
}
