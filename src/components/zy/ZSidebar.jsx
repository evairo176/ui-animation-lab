import { APP, NAV_GROUPS } from "./data.js";
import { ZIcon } from "./ZIcon.jsx";

/**
 * Sidebar Zyrouter 220px (collapse 68px).
 * Brand header 64px, nav scroll, footer status pill.
 */
export function ZSidebar({ active, onPick, collapsed, mobileOpen, onClose }) {
  const w = collapsed ? 68 : 220;

  return (
    <>
      {/* backdrop mobile */}
      {mobileOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          aria-hidden="true"
        />
      )}

      <aside
        className={[
          "z-40 flex h-full shrink-0 flex-col overflow-hidden",
          "bg-[var(--zy-chrome)] border-r border-[var(--zy-hair-2)]",
          "transition-[width,transform] duration-200 ease-[cubic-bezier(0.4,0,0.2,1)]",
          // mobile: drawer overlay
          "max-lg:fixed max-lg:top-0 max-lg:bottom-0 max-lg:left-0 max-lg:!w-[220px]",
          mobileOpen ? "max-lg:translate-x-0" : "max-lg:-translate-x-full",
        ].join(" ")}
        style={{ width: w }}
      >

        {/* A. Brand header 64px */}
        <div className="flex h-16 shrink-0 items-center gap-[10px] border-b border-[var(--zy-hair-3)] px-4 py-[14px]">
          <div
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
            style={{
              background: "linear-gradient(135deg, var(--zy-blue), var(--zy-blue-deep))",
              boxShadow: "0 0 14px rgba(37,99,235,0.45)",
            }}
          >
            {/* emblem orbital */}
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round">
              <circle cx="12" cy="12" r="3.2" />
              <ellipse cx="12" cy="12" rx="9.5" ry="4" transform="rotate(-28 12 12)" />
            </svg>
          </div>

          {!collapsed && (
            <div className="min-w-0">
              <div className="flex items-center gap-[6px]">
                <span className="text-[14px] font-bold leading-tight text-[var(--zy-ink)]">{APP.name}</span>
                <span className="rounded-[4px] border border-[var(--zy-badge-line)] bg-[var(--zy-badge-bg)] px-[5px] py-px text-[9px] font-bold uppercase leading-[1.4] tracking-wide text-[var(--zy-badge-fg)]">
                  {APP.badge}
                </span>
              </div>
              <p className="text-[11px] leading-tight text-[var(--zy-micro)]">{APP.subtitle}</p>
            </div>
          )}
        </div>

        {/* B. Nav */}
        <nav className="flex-1 overflow-y-auto px-[10px] py-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-4 last:mb-0">
              {collapsed ? (
                <div className="mx-2 mb-1.5 h-px bg-[var(--zy-hair-3)]" />
              ) : (
                <p className="px-[10px] pb-[6px] text-[10px] font-semibold tracking-[0.04em] text-[var(--zy-group)]">
                  {group.label}
                </p>
              )}

              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const isActive = item.id === active;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onPick(item.id)}
                        title={collapsed ? item.label : undefined}
                        aria-current={isActive ? "page" : undefined}
                        className={[
                          "flex h-[34px] w-full items-center gap-[10px] rounded-lg px-[10px]",
                          "text-[12.5px] font-medium transition-all duration-150 ease-out",
                          collapsed ? "justify-center px-0" : "",
                          isActive
                            ? "border border-[var(--zy-active-line)] font-semibold text-[var(--zy-ink)]"
                            : "border border-transparent text-[var(--zy-mute-2)] hover:bg-[var(--zy-hover)] hover:text-[var(--zy-ink-2)]",
                        ].join(" ")}
                        style={
                          isActive
                            ? { background: "var(--zy-active-bg)" }
                            : undefined
                        }
                      >
                        <ZIcon
                          name={item.icon}
                          size={15}
                          strokeWidth={1.9}
                          className={isActive ? "shrink-0 text-[var(--zy-cyan)]" : "shrink-0 text-[var(--zy-micro-2)]"}
                          style={isActive ? { filter: "drop-shadow(0 0 4px rgba(56,189,248,0.55))" } : undefined}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* C. Footer */}
        <div className="flex shrink-0 items-center gap-[6px] border-t border-[var(--zy-hair-3)] px-[10px] py-3">
          <div
            className={[
              "flex h-[30px] min-w-0 items-center gap-[7px] rounded-full border border-[var(--zy-chip-line)] bg-[var(--zy-chip)] px-[10px]",
              collapsed ? "flex-none justify-center px-0" : "flex-1",
            ].join(" ")}
            style={collapsed ? { width: 30, height: 30 } : undefined}
            title={collapsed ? `Zyrouter ${APP.version}` : undefined}
          >
            <span className="relative grid h-1.5 w-1.5 shrink-0 place-items-center">
              <span className="absolute inset-0 rounded-full bg-[var(--zy-ok)]" />
              <span className="absolute inset-0 animate-ping rounded-full bg-[var(--zy-ok)] opacity-60" />
            </span>
            {!collapsed && (
              <span className="truncate font-mono text-[11px] text-[var(--zy-mute)]">
                Zyrouter {APP.version}
              </span>
            )}
          </div>

          <button
            type="button"
            aria-label="Refresh status"
            className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full border border-[var(--zy-chip-line)] bg-[var(--zy-chip)] text-[var(--zy-mute-2)] transition hover:text-[var(--zy-ink)]"
          >
            <ZIcon name="refresh" size={13} strokeWidth={2} />
          </button>
        </div>
      </aside>
    </>
  );
}
