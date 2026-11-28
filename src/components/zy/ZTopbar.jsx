import { useEffect, useRef, useState } from "react";
import { ZIcon } from "./ZIcon.jsx";

/**
 * Top navbar 56px, 3 zona: kiri (trigger + breadcrumb), tengah (search),
 * kanan (tema, segmented Auto|Sync, reload).
 */
export function ZTopbar({ label, dateLabel, syncMode, onSyncMode, onToggle, onPalette, theme, onTheme }) {
  const [spin, setSpin] = useState(0);
  const wrapRef = useRef(null);

  // pinkan indikator pill ke segmen aktif
  const [pill, setPill] = useState({ left: 2, width: 0 });
  useEffect(() => {
    const el = wrapRef.current?.querySelector(`[data-seg="${syncMode}"]`);
    if (!el || !wrapRef.current) return;
    setPill({ left: el.offsetLeft, width: el.offsetWidth });
  }, [syncMode]);

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--zy-hair-2)] bg-[var(--zy-chrome)] px-5">
      {/* A. kiri */}
      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggle}
          aria-label="Toggle sidebar"
          className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-[7px] border border-[var(--zy-btn-line)] bg-[var(--zy-btn)] text-[var(--zy-mute)] transition hover:text-[var(--zy-ink)]"
        >
          <ZIcon name="panel" size={14} />
        </button>

        <div className="min-w-0">
          <p className="truncate text-[10.5px] font-bold uppercase leading-tight tracking-[0.06em] text-[var(--zy-ink-2)]">
            {label}
          </p>
          <p className="truncate text-[10.5px] leading-tight text-[var(--zy-micro)]">{dateLabel}</p>
        </div>
      </div>

      {/* B. tengah: command palette search */}
      <button
        type="button"
        onClick={onPalette}
        className="hidden h-8 w-full max-w-[340px] items-center justify-between rounded-lg border border-[var(--zy-hair)] bg-[var(--zy-panel-2)] px-[10px] text-left transition focus:border-[var(--zy-blue-2)] focus:shadow-[0_0_0_2px_rgba(59,130,246,0.15)] focus:outline-none md:flex"
      >
        <span className="flex min-w-0 items-center gap-2">
          <ZIcon name="search" size={13} className="shrink-0 text-[var(--zy-micro)]" />
          <span className="truncate text-[12px] text-[var(--zy-micro)]">
            Search models, providers, views...
          </span>
        </span>
        <kbd className="shrink-0 rounded-[4px] border border-[var(--zy-kbd-line)] bg-[var(--zy-kbd-bg)] px-[5px] py-px font-mono text-[10px] text-[var(--zy-micro)]">
          ⌘K
        </kbd>
      </button>

      {/* C. kanan */}
      <div className="flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={onTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          aria-pressed={theme === "light"}
          className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full border border-[var(--zy-iconbtn-line)] bg-[var(--zy-iconbtn)] text-[var(--zy-mute)] transition hover:text-[var(--zy-ink)]"
        >
          <ZIcon name={theme === "dark" ? "sun" : "moon"} size={13} />
        </button>

        {/* segmented Auto | Sync */}
        <div
          ref={wrapRef}
          className="relative flex h-[30px] items-center rounded-full border border-[var(--zy-hair)] bg-[var(--zy-chip)] p-0.5"
        >
          {/* sliding pill */}
          <span
            aria-hidden="true"
            className="absolute top-0.5 h-6 rounded-full bg-[var(--zy-blue)] transition-all duration-200 ease-[cubic-bezier(0.4,0,0.2,1)]"
            style={{ left: pill.left, width: pill.width, opacity: pill.width ? 1 : 0 }}
          />
          {[
            { key: "auto", icon: "sparkles", text: "Auto" },
            { key: "sync", icon: "sync", text: "Sync" },
          ].map((seg) => {
            const on = syncMode === seg.key;
            return (
              <button
                key={seg.key}
                type="button"
                data-seg={seg.key}
                onClick={() => onSyncMode(seg.key)}
                aria-pressed={on}
                className={[
                  "relative z-10 flex h-6 items-center gap-[5px] rounded-full px-[10px] text-[11px] transition-colors duration-150",
                  on ? "font-semibold text-white" : "font-medium text-[var(--zy-mute)] hover:text-[var(--zy-ink-2)]",
                ].join(" ")}
              >
                <ZIcon name={seg.icon} size={11} />
                {seg.text}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-label="Reload"
          onClick={() => setSpin((v) => v + 1)}
          className="grid h-[30px] w-[30px] place-items-center rounded-full border border-[var(--zy-iconbtn-line)] bg-[var(--zy-iconbtn)] text-[var(--zy-mute)] transition-colors duration-300 hover:text-[var(--zy-ink)]"
        >
          <ZIcon
            name="refresh"
            size={13}
            strokeWidth={2}
            style={{
              transition: "transform 300ms ease",
              transform: `rotate(${spin * 180}deg)`,
            }}
          />
        </button>
      </div>
    </header>
  );
}
