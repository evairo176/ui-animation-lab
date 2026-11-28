import { Icon } from "./DashIcon.jsx";
import { useClock } from "./use-dashboard.js";

/** Topbar glass, sticky. Search + notif + jam + avatar. */
export function DashTopbar({ title, crumbs = [], onMenu }) {
  const clock = useClock();

  return (
    <header
      className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-3 border-b border-[rgba(120,170,235,0.12)] px-4 sm:px-7"
      style={{
        background: "rgba(5,12,28,0.72)",
        backdropFilter: "blur(18px) saturate(150%)",
        WebkitBackdropFilter: "blur(18px) saturate(150%)",
      }}
    >
      <button
        type="button"
        onClick={onMenu}
        aria-label="Buka menu"
        className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[rgba(120,170,235,0.14)] bg-[rgba(16,30,55,0.55)] text-[#828ca0] transition hover:border-[#59a7eb]/50 hover:text-[#9fcbf2] lg:hidden"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      <div className="min-w-0">
        <h1 className="truncate text-[15px] font-semibold tracking-tight text-[#e8eef7]">{title}</h1>
        <p className="truncate font-mono text-[10px] uppercase tracking-[0.16em] text-[#4d5a70]">
          {["Dashboard", ...crumbs].map((c, i, arr) => (
            <span key={`${c}-${i}`}>
              <span className={i === arr.length - 1 ? "text-[#5d6b82]" : ""}>{c}</span>
              {i < arr.length - 1 && <span className="mx-1 text-[#2f3a4c]">/</span>}
            </span>
          ))}
        </p>
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* search */}
        <label className="group hidden items-center gap-2 rounded-xl border border-[rgba(120,170,235,0.14)] bg-[rgba(16,30,55,0.55)] px-3 py-2 transition focus-within:border-[#59a7eb]/60 sm:flex">
          <Icon name="search" size={15} className="text-[#4d5a70]" />
          <input
            type="search"
            placeholder="Cari…"
            className="w-28 bg-transparent text-xs text-[#e8eef7] outline-none placeholder:text-[#4d5a70] focus:w-40 transition-[width] duration-250 sm:w-32"
          />
          <kbd className="rounded border border-[rgba(120,170,235,0.18)] px-1 font-mono text-[9px] text-[#4d5a70]">
            /
          </kbd>
        </label>

        <span className="hidden font-mono text-xs tabular-nums text-[#5d6b82] md:block">{clock}</span>

        <button
          type="button"
          aria-label="Notifikasi"
          className="relative grid h-9 w-9 place-items-center rounded-xl border border-[rgba(120,170,235,0.14)] bg-[rgba(16,30,55,0.55)] text-[#828ca0] transition hover:border-[#59a7eb]/50 hover:text-[#9fcbf2]"
        >
          <Icon name="bell" size={16} />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#59a7eb] shadow-[0_0_6px_rgba(89,167,235,0.9)]" />
        </button>

        <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#9fcbf2] to-[#3d7ab8] text-[11px] font-bold text-[#030712]">
          EV
        </div>
      </div>
    </header>
  );
}
