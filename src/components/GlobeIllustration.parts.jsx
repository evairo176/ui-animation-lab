/**
 * Globe line-art SVG. Semua geometri statis -> aman dari re-render.
 * Busur lintang/bujur digambar manual, bukan texture bumi.
 */
export function GlobeBody({ cx, cy, r, stroke, opacity = 1, meridians = 5, parallels = 4 }) {
  const rings = [];
  for (let i = 1; i <= meridians; i++) {
    const rx = (r * i) / (meridians + 1);
    rings.push(
      <ellipse key={`m${i}`} cx={cx} cy={cy} rx={rx} ry={r} fill="none" stroke={stroke} strokeWidth="1" opacity={0.45} />,
    );
  }
  for (let i = 1; i <= parallels; i++) {
    const ry = (r * i) / (parallels + 1);
    rings.push(
      <ellipse key={`p${i}`} cx={cx} cy={cy} rx={r} ry={ry} fill="none" stroke={stroke} strokeWidth="1" opacity={0.35} />,
    );
  }
  return (
    <g opacity={opacity}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={stroke} strokeWidth="1.6" />
      <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.42} fill="none" stroke={stroke} strokeWidth="1" opacity={0.3} />
      {rings}
    </g>
  );
}

/** Pesawat kecil, hidung menghadap +X. Diputar sesuai arah orbit. */
export function Plane({ x, y, rotation, scale = 1, fill }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${scale})`}>
      <path
        d="M9 0 L-4 5 L-2 0 L-4 -5 Z"
        fill={fill}
        stroke={fill}
        strokeWidth="0.5"
        strokeLinejoin="round"
      />
      <path d="M-1 0 L-6 0" stroke={fill} strokeWidth="1" strokeLinecap="round" opacity="0.6" />
    </g>
  );
}
