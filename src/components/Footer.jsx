export function Footer() {
  return (
    <footer className="border-t border-line py-10">
      <div className="shell flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/30">
          UI Animation Lab · React + Tailwind · nol library animasi
        </p>
        <ul className="flex gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-white/30">
          <li>
            <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline" className="transition hover:text-white/70">
              MDN
            </a>
          </li>
          <li>
            <a href="https://motion.dev/docs/gsap-vs-motion" className="transition hover:text-white/70">
              Motion vs GSAP
            </a>
          </li>
          <li>
            <a href="https://web.dev/prefers-reduced-motion" className="transition hover:text-white/70">
              reduced-motion
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
