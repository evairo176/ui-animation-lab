import { useId } from "react";
import { useOrbit, usePulse, orbitPoint } from "./use-orbit.js";
import { GlobeBody, Plane } from "./GlobeIllustration.parts.jsx";

/**
 * Varian 1 - orbit tunggal.
 * Satu pesawat ngelilingi globe, ring orbit miring, ekor dashed.
 */
export function GlobeOrbitSingle({ accent = "#59a7eb", line = "#4a6b96", bg = "#0c1220" }) {
  const W = 420;
  const H = 420;
  const cx = W / 2;
  const cy = H / 2;
  const r = 108;
  const rx = 168;
  const ry = 58;
  const [angle] = useOrbit({ count: 1, period: 8200 });
  const pulse = usePulse({ period: 4600 });
  const uid = useId().replace(/:/g, "");

  const p = orbitPoint(angle, rx, ry);
  const px = cx + p.x;
  const py = cy + p.y;
  // pesawat di depan globe (y positif) atau di belakang
  const front = p.y > 0;
  // kemiringan: turunan orbit -> sudut tangen
  const rot = (Math.atan2(Math.cos(((angle - 90) * Math.PI) / 180) * ry, -Math.sin(((angle - 90) * Math.PI) / 180) * rx) * 180) / Math.PI;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="Pesawat mengorbit globe">
      <defs>
        <radialGradient id={`gl${uid}`} cx="35%" cy="30%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.22" />
          <stop offset="100%" stopColor={bg} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* halo bernapas */}
      <circle cx={cx} cy={cy} r={r + 22 + pulse * 5} fill={`url(#gl${uid})`} opacity={0.6 + pulse * 0.2} />

      {/* ring orbit: bagian belakang dulu */}
      <g clipPath={`url(#back${uid})`}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={line} strokeWidth="1" strokeDasharray="3 6" opacity="0.5" transform={`rotate(-12 ${cx} ${cy})`} />
      </g>
      <clipPath id={`back${uid}`}>
        <rect x="0" y="0" width={W} height={cy} />
      </clipPath>

      <GlobeBody cx={cx} cy={cy} r={r} stroke={line} opacity={0.9} />

      {/* ring orbit: bagian depan */}
      <clipPath id={`front${uid}`}>
        <rect x="0" y={cy} width={W} height={H - cy} />
      </clipPath>
      <g clipPath={`url(#front${uid})`}>
        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={accent} strokeWidth="1.4" opacity="0.75" transform={`rotate(-12 ${cx} ${cy})`} />
      </g>

      {!front && <Plane x={px} y={py} rotation={rot} scale={0.95} fill={line} />}
      {front && <Plane x={px} y={py} rotation={rot} scale={1.15} fill={accent} />}
    </svg>
  );
}

/**
 * Varian 2 - tiga lintasan bertingkat.
 * Tiga pesawat beda radius, beda kecepatan, beda warna.
 */
export function GlobeOrbitMulti({ accent = "#59a7eb", line = "#4a6b96", bg = "#0c1220" }) {
  const W = 440;
  const H = 440;
  const cx = W / 2;
  const cy = H / 2;
  const r = 96;
  const uid = useId().replace(/:/g, "");

  const rings = [
    { rx: 150, ry: 46, tilt: -14, period: 7400, color: accent, scale: 1.1 },
    { rx: 182, ry: 62, tilt: 8, period: 10200, color: line, scale: 0.9 },
    { rx: 206, ry: 82, tilt: -3, period: 13400, color: "#9fcbf2", scale: 0.8 },
  ];

  const angles = useOrbit({ count: 3, period: 10200 });
  const pulse = usePulse({ period: 5200 });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="Tiga pesawat mengorbit globe">
      <defs>
        <radialGradient id={`gm${uid}`} cx="40%" cy="32%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.18" />
          <stop offset="100%" stopColor={bg} stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx={cx} cy={cy} r={r + 40 + pulse * 6} fill={`url(#gm${uid})`} />

      {rings.map((ring, i) => {
        const a = angles[i] * (7400 / ring.period);
        const p = orbitPoint(a, ring.rx, ring.ry);
        const rad = ((a - 90) * Math.PI) / 180;
        const rot = (Math.atan2(Math.cos(rad) * ring.ry, -Math.sin(rad) * ring.rx) * 180) / Math.PI;
        const x = cx + p.x;
        const y = cy + p.y;
        return (
          <g key={i}>
            <ellipse
              cx={cx} cy={cy} rx={ring.rx} ry={ring.ry} fill="none"
              stroke={ring.color} strokeWidth="1" strokeDasharray="2 7" opacity="0.45"
              transform={`rotate(${ring.tilt} ${cx} ${cy})`}
            />
            <Plane x={x} y={y} rotation={rot} scale={ring.scale} fill={ring.color} />
          </g>
        );
      })}

      <GlobeBody cx={cx} cy={cy} r={r} stroke={line} opacity={0.75} meridians={4} parallels={3} />
    </svg>
  );
}

/**
 * Varian 3 - globe dengan titik lokasi + rute melengkung.
 * Bukan globe bumi, cuma node + garis. Pesawat jalan di sepanjang rute.
 */
export function GlobeOrbitRoutes({ accent = "#59a7eb", line = "#4a6b96", bg = "#0c1220" }) {
  const W = 440;
  const H = 400;
  const cx = W / 2;
  const cy = H / 2 + 6;
  const r = 104;
  const uid = useId().replace(/:/g, "");
  const [angle] = useOrbit({ count: 1, period: 6600 });

  // node di permukaan globe (sudut tetap)
  const nodes = [18, 82, 155, 218, 292, 335].map((deg) => {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + Math.cos(rad) * r * 0.86, y: cy + Math.sin(rad) * r * 0.86, deg };
  });

  // rute: node 0 -> 2, 2 -> 4, 4 -> 1
  const routes = [
    [nodes[0], nodes[2]],
    [nodes[2], nodes[4]],
    [nodes[4], nodes[1]],
  ];

  // pesawat mengikuti rute pertama, parameter 0..1 dari angle
  const t = (angle / 360) % 1;
  const [a0, a1] = routes[0];
  const mx = (a0.x + a1.x) / 2;
  const my = (a0.y + a1.y) / 2 - 46; // kontrol melengkung ke atas
  // quadratic bezier
  const bez = (u) => ({
    x: (1 - u) * (1 - u) * a0.x + 2 * (1 - u) * u * mx + u * u * a1.x,
    y: (1 - u) * (1 - u) * a0.y + 2 * (1 - u) * u * my + u * u * a1.y,
  });
  const pos = bez(t);
  const dx = 2 * (1 - t) * (mx - a0.x) + 2 * t * (a1.x - mx);
  const dy = 2 * (1 - t) * (my - a0.y) + 2 * t * (a1.y - my);
  const rot = (Math.atan2(dy, dx) * 180) / Math.PI;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full" role="img" aria-label="Pesawat menelusuri rute antar kota">
      <defs>
        <radialGradient id={`gr${uid}`} cx="38%" cy="30%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.16" />
          <stop offset="100%" stopColor={bg} stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx={cx} cy={cy} r={r + 34} fill={`url(#gr${uid})`} />
      <GlobeBody cx={cx} cy={cy} r={r} stroke={line} opacity={0.7} meridians={3} parallels={2} />

      {routes.map(([s, e], i) => {
        const mxx = (s.x + e.x) / 2;
        const myy = (s.y + e.y) / 2 - 34;
        return (
          <path
            key={i}
            d={`M${s.x} ${s.y} Q${mxx} ${myy} ${e.x} ${e.y}`}
            fill="none" stroke={accent} strokeWidth="1.3"
            strokeDasharray="4 5" opacity={i === 0 ? 0.85 : 0.4}
          />
        );
      })}

      {nodes.map((n, i) => (
        <g key={i}>
          <circle cx={n.x} cy={n.y} r="3.4" fill={accent} />
          <circle cx={n.x} cy={n.y} r="7" fill="none" stroke={accent} strokeWidth="1" opacity="0.35" />
        </g>
      ))}

      <Plane x={pos.x} y={pos.y} rotation={rot} scale={1.05} fill={accent} />
    </svg>
  );
}
