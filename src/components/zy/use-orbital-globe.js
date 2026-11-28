import { useEffect, useRef } from "react";
import { GEO } from "./data.js";

/**
 * Globe dot-matrix di canvas 2D.
 *
 * Konsep: titik-titik disebar pakai Fibonacci sphere, lalu diputar
 * mengelilingi sumbu Y tiap frame. Titik di belakang globe (z<0)
 * digambar lebih redup biar kesan volume. Ini rotasi spherical
 * beneran, bukan animasi 2D flat.
 *
 * Dipakai tanpa three.js: cukup proyeksi perspektif sederhana.
 */

const DEG = Math.PI / 180;

/** Sebar N titik merata di permukaan bola (Fibonacci / golden spiral). */
function buildSphere(n) {
  const pts = [];
  const phi = Math.PI * (3 - Math.sqrt(5)); // golden angle
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const th = phi * i;
    pts.push([Math.cos(th) * r, y, Math.sin(th) * r]);
  }
  return pts;
}

/** lat/lng -> vektor unit (x kanan, y atas, z depan). */
function latLngToVec(lat, lng) {
  const la = lat * DEG;
  const lo = lng * DEG;
  const cy = Math.cos(la);
  return [cy * Math.sin(lo), Math.sin(la), cy * Math.cos(lo)];
}

/** Rotasi Y lalu X (tilt), lalu proyeksi perspektif. */
function project(v, rotY, tiltX, cxp, cyp, R, fov) {
  // rotasi Y
  const cy = Math.cos(rotY), sy = Math.sin(rotY);
  let x = v[0] * cy - v[2] * sy;
  let z = v[0] * sy + v[2] * cy;
  let y = v[1];
  // tilt X
  const cx = Math.cos(tiltX), sx = Math.sin(tiltX);
  const y2 = y * cx - z * sx;
  const z2 = y * sx + z * cx;
  // perspektif
  const scale = fov / (fov + z2 * R);
  return {
    x: cxp + x * R * scale,
    y: cyp - y2 * R * scale,
    z: z2,
    scale,
  };
}

export function useOrbitalGlobe({ orbitOn, burst, zoom, light = false }) {
  const canvasRef = useRef(null);
  const state = useRef({
    rotY: 0,
    vel: 0.002,
    drag: false,
    lastX: 0,
    tilt: 0.38,
    zoomCur: 1,
    bursts: [],
    satT: 0,
    satLabel: { x: 0, y: 0, visible: false },
    reduce: false,
  });

  useEffect(() => {
    state.current.reduce =
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  // smooth zoom target
  useEffect(() => {
    state.current.zoomCur = zoom;
  }, [zoom]);

  // trigger burst
  useEffect(() => {
    if (!burst) return;
    const s = state.current;
    const origin = latLngToVec(GEO.jakarta.lat, GEO.jakarta.lng);
    s.bursts.push({ t: 0, origin });
  }, [burst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const sphere = buildSphere(760);
    const regionVecs = GEO.regions.map((r) => ({
      v: latLngToVec(r.lat, r.lng),
      name: r.name,
    }));

    let raf;
    let w = 0, h = 0, dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // ---- drag / zoom interaksi ----
    const onDown = (e) => {
      const s = state.current;
      s.drag = true;
      s.lastX = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      canvas.style.cursor = "grabbing";
    };
    const onMove = (e) => {
      const s = state.current;
      if (!s.drag) return;
      const x = e.clientX ?? e.touches?.[0]?.clientX ?? 0;
      const dx = x - s.lastX;
      s.lastX = x;
      s.vel = dx * 0.0006; // inertia dari gerakan user
      s.rotY += dx * 0.006;
    };
    const onUp = () => {
      state.current.drag = false;
      canvas.style.cursor = "grab";
    };
    const onWheel = (e) => {
      e.preventDefault();
      const s = state.current;
      s.zoomCur = Math.min(1.5, Math.max(0.7, s.zoomCur - e.deltaY * 0.0008));
    };

    canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    // ---- palet globe: dua set, dipilih per tema ----
    const PAL = light
      ? {
          coreIn: "rgba(37,99,235,0.20)", coreMid: "rgba(29,78,216,0.09)", coreOut: "rgba(241,244,249,0)",
          dotBack: "rgba(37,99,235,", dotFront: "rgba(29,78,216,",
          ring: "rgba(37,99,235,0.26)", ringInner: "rgba(2,132,199,0.14)",
          arc: "rgba(37,99,235,0.85)", arcMid: "rgba(29,78,216,0.40)", arcEnd: "rgba(29,78,216,0)",
          sat: "#1D4ED8", satDot: "rgba(2,132,199,", satCore: "#0284C7",
          burst: "rgba(217,119,6,", ripple: "rgba(217,119,6,",
        }
      : {
          coreIn: "rgba(37,99,235,0.34)", coreMid: "rgba(29,78,216,0.15)", coreOut: "rgba(8,12,22,0)",
          dotBack: "rgba(37,99,235,", dotFront: "rgba(96,165,250,",
          ring: "rgba(59,130,246,0.30)", ringInner: "rgba(56,189,248,0.12)",
          arc: "rgba(96,165,250,0.85)", arcMid: "rgba(59,130,246,0.35)", arcEnd: "rgba(59,130,246,0)",
          sat: "#93C5FD", satDot: "rgba(56,189,248,", satCore: "#38BDF8",
          burst: "rgba(245,158,11,", ripple: "rgba(245,158,11,",
        };

    // ---- loop ----
    const draw = () => {
      const s = state.current;
      const cxp = w / 2;
      const cyp = h / 2 + 6;
      const R = Math.min(w, h) * 0.345 * s.zoomCur;

      ctx.clearRect(0, 0, w, h);

      // ---- glow inti globe ----
      const core = ctx.createRadialGradient(cxp, cyp, R * 0.1, cxp, cyp, R * 1.25);
      core.addColorStop(0, PAL.coreIn);
      core.addColorStop(0.55, PAL.coreMid);
      core.addColorStop(1, PAL.coreOut);
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cxp, cyp, R * 1.3, 0, Math.PI * 2);
      ctx.fill();

      // ---- rotasi: auto + inertia ----
      if (orbitOn && !s.reduce) {
        s.rotY += s.vel;
        if (!s.drag) s.vel += (0.002 - s.vel) * 0.02; // balik ke baseline
      } else if (!s.drag) {
        s.vel *= 0.94;
        s.rotY += s.vel;
      } else {
        s.rotY += 0;
      }

      // ---- titik bola ----
      const pts = [];
      for (let i = 0; i < sphere.length; i++) {
        const p = project(sphere[i], s.rotY, s.tilt, cxp, cyp, R, 2.6);
        pts.push({ ...p, v: sphere[i] });
      }

      // belakang dulu (z>0 di ruang kamera = jauh), lalu depan
      for (const p of pts) {
        if (p.z <= 0) continue; // gambar bagian belakang di bawah
        const a = 0.18 + 0.22 * (1 - p.z);
        ctx.fillStyle = `${PAL.dotBack}${a.toFixed(3)})`;
        const szb = 1.7 * p.scale;
        ctx.fillRect(p.x, p.y, szb, szb);
      }
      for (const p of pts) {
        if (p.z > 0) continue; // depan
        const a = 0.55 + 0.45 * (1 + p.z);
        ctx.fillStyle = `${PAL.dotFront}${a.toFixed(3)})`;
        const sz = 2.1 * p.scale;
        ctx.fillRect(p.x, p.y, sz, sz);
      }

      // ---- region marker di permukaan ----
      for (const rv of regionVecs) {
        const p = project(rv.v, s.rotY, s.tilt, cxp, cyp, R, 2.6);
        if (p.z > 0.15) continue; // sembunyikan yang di belakang
        const a = Math.max(0.25, 1 + p.z);
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = `${PAL.satDot}${(a * 0.85).toFixed(2)})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
        ctx.strokeStyle = `${PAL.satDot}${(a * 0.28).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // ---- cincin orbit elips (miring) ----
      const ringRx = R * 1.42;
      const ringRy = R * 0.40;
      const ringTilt = -0.24;
      ctx.save();
      ctx.translate(cxp, cyp);
      ctx.rotate(ringTilt);
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx, ringRy, 0, 0, Math.PI * 2);
      ctx.strokeStyle = PAL.ring;
      ctx.lineWidth = 1;
      ctx.stroke();
      // cincin dalam tambahan
      ctx.beginPath();
      ctx.ellipse(0, 0, ringRx * 0.86, ringRy * 0.86, 0, 0, Math.PI * 2);
      ctx.strokeStyle = PAL.ringInner;
      ctx.stroke();
      ctx.restore();

      // ---- satelit jalan di cincin ----
      if (!s.reduce) s.satT += 0.0042;
      const satA = s.satT;
      const cosT = Math.cos(ringTilt), sinT = Math.sin(ringTilt);
      const ex = Math.cos(satA) * ringRx;
      const ey = Math.sin(satA) * ringRy;
      const satX = cxp + ex * cosT - ey * sinT;
      const satY = cyp + ex * sinT + ey * cosT;

      // glow satelit
      const g2 = ctx.createRadialGradient(satX, satY, 0, satX, satY, 16);
      g2.addColorStop(0, PAL.arc);
      g2.addColorStop(0.4, PAL.arcMid);
      g2.addColorStop(1, PAL.arcEnd);
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(satX, satY, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(satX, satY, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = PAL.sat;
      ctx.fill();

      s.satLabel = { x: satX, y: satY, visible: true };

      // ---- burst arcs ----
      s.bursts = s.bursts.filter((b) => b.t < 1);
      for (const b of s.bursts) {
        if (!s.reduce) b.t += 0.0075;
        const o = project(b.origin, s.rotY, s.tilt, cxp, cyp, R, 2.6);

        // kurva naik dari origin ke satelit (cyan)
        const upT = Math.min(1, b.t / 0.45);
        if (upT > 0) {
          const mx = (o.x + satX) / 2;
          const my = (o.y + satY) / 2 - R * 0.55;
          ctx.beginPath();
          ctx.moveTo(o.x, o.y);
          ctx.quadraticCurveTo(mx, my, satX, satY);
          ctx.strokeStyle = `${PAL.satDot}${(0.9 * (1 - Math.max(0, b.t - 0.3))).toFixed(2)})`;
          ctx.lineWidth = 1.6;
          ctx.setLineDash([5, 7]);
          ctx.lineDashOffset = -b.t * 60;
          ctx.stroke();
          ctx.setLineDash([]);
          // kepala partikel
          const hx = (1 - upT) ** 2 * o.x + 2 * (1 - upT) * upT * mx + upT ** 2 * satX;
          const hy = (1 - upT) ** 2 * o.y + 2 * (1 - upT) * upT * my + upT ** 2 * satY;
          ctx.beginPath();
          ctx.arc(hx, hy, 2.4, 0, Math.PI * 2);
          ctx.fillStyle = PAL.satCore;
          ctx.fill();
        }

        // turun dari satelit ke region (amber)
        const downT = Math.max(0, (b.t - 0.42) / 0.45);
        if (downT > 0 && downT <= 1) {
          const tgt = project(regionVecs[0].v, s.rotY, s.tilt, cxp, cyp, R, 2.6);
          const mx = (satX + tgt.x) / 2 + R * 0.3;
          const my = (satY + tgt.y) / 2 - R * 0.2;
          ctx.beginPath();
          ctx.moveTo(satX, satY);
          ctx.quadraticCurveTo(mx, my, tgt.x, tgt.y);
          ctx.strokeStyle = `${PAL.burst}${(0.85 * (1 - downT * 0.6)).toFixed(2)})`;
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 6]);
          ctx.stroke();
          ctx.setLineDash([]);
          // ripple saat mendarat
          if (downT > 0.85) {
            const rip = (downT - 0.85) / 0.15;
            ctx.beginPath();
            ctx.arc(tgt.x, tgt.y, 4 + rip * 16, 0, Math.PI * 2);
            ctx.strokeStyle = `${PAL.ripple}${(0.7 * (1 - rip)).toFixed(2)})`;
            ctx.lineWidth = 1.4;
            ctx.stroke();
          }
        }
      }

      raf = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("wheel", onWheel);
    };
  }, [orbitOn, burst, light]);

  return canvasRef;
}
