import { useEffect, useMemo, useRef, useState } from "react";
import { ZIcon } from "./ZIcon.jsx";
import { NAV_GROUPS, MODEL_OPTIONS } from "./data.js";

/** Command palette (⌘K). Filter lintas view + model. */
export function ZPalette({ open, onClose, onPick }) {
  const [q, setQ] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setQ("");
    const t = setTimeout(() => inputRef.current?.focus(), 40);
    return () => clearTimeout(t);
  }, [open]);

  const results = useMemo(() => {
    const term = q.trim().toLowerCase();
    const nav = NAV_GROUPS.flatMap((g) =>
      g.items.map((i) => ({ kind: "view", group: g.label, label: i.label, id: i.id, icon: i.icon }))
    );
    const models = MODEL_OPTIONS.slice(1).map((m) => ({
      kind: "model", group: "Model", label: m, id: m, icon: "flask",
    }));
    const all = [...nav, ...models];
    if (!term) return all.slice(0, 9);
    return all
      .filter((r) => r.label.toLowerCase().includes(term) || r.group.toLowerCase().includes(term))
      .slice(0, 9);
  }, [q]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-xl border border-[var(--zy-hair-hi)] bg-[var(--zy-panel)] shadow-[0_24px_64px_rgba(0,0,0,0.7),0_0_24px_rgba(59,130,246,0.12)]"
      >
        <div className="flex items-center gap-2 border-b border-[var(--zy-hair)] px-3 py-2.5">
          <ZIcon name="search" size={14} className="text-[var(--zy-nav-idle)]" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to view or model..."
            className="min-w-0 flex-1 bg-transparent font-mono text-[12px] text-[var(--zy-ink)] placeholder:text-[var(--zy-nav-idle)] focus:outline-none"
          />
          <kbd className="rounded border border-[var(--zy-hair-hi)] bg-[var(--zy-elev)] px-1.5 py-px font-mono text-[9px] text-[var(--zy-nav-idle)]">
            ESC
          </kbd>
        </div>

        <ul className="max-h-72 overflow-y-auto p-1.5">
          {results.length === 0 && (
            <li className="px-2 py-6 text-center font-mono text-[11px] text-[var(--zy-nav-idle)]">No matches</li>
          )}
          {results.map((r) => (
            <li key={r.kind + r.id}>
              <button
                type="button"
                onClick={() => { onPick(r.id); onClose(); }}
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition hover:bg-[var(--zy-elev)]"
              >
                <ZIcon name={r.icon} size={14} className="shrink-0 text-[var(--zy-nav-idle)]" />
                <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-[var(--zy-ink)]">{r.label}</span>
                <span className="shrink-0 font-mono text-[9px] uppercase tracking-wide text-[var(--zy-nav-idle)]">
                  {r.group}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
