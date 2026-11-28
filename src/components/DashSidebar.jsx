import { Icon } from "./DashIcon.jsx";
import { NAV } from "./dashboard.data.js";

/** Chevron group. Rotasi 90deg saat terbuka. */
function Chevron({ open }) {
  return (
    <svg
      width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-250 ${open ? "rotate-90" : ""}`}
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

/** Baris nav. Dipakai untuk item top-level maupun child. */
function NavRow({ item, on, child = false, collapsed = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={on ? "page" : undefined}
      className={`group relative flex w-full items-center gap-3 rounded-xl text-sm transition-all duration-200 ${
        child ? "py-2 pl-3 pr-3 ml-3 w-[calc(100%-0.75rem)]" : "px-3 py-2.5"
      } ${
        on
          ? "text-[#e8eef7]"
          : "text-[#828ca0] hover:bg-[rgba(120,170,235,0.07)] hover:text-[#c3cdde]"
      }`}
      style={
        on
          ? {
              background:
                "linear-gradient(90deg, rgba(89,167,235,0.22) 0%, rgba(89,167,235,0.06) 100%)",
              boxShadow: "inset 0 0 20px rgba(89,167,235,0.10)",
            }
          : undefined
      }
    >
      {on && (
        <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-[#59a7eb] shadow-[0_0_10px_rgba(89,167,235,0.9)]" />
      )}
      {child ? (
        <span
          className={`h-1 w-1 shrink-0 rounded-full ${on ? "bg-[#59a7eb]" : "bg-[#3d4a5e]"}`}
        />
      ) : (
        <Icon name={item.icon} size={18} className={on ? "text-[#59a7eb]" : ""} />
      )}
      {!collapsed && <span className="flex-1 truncate text-left">{item.label}</span>}
      {item.badge && !collapsed && (
        <span
          className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
            on
              ? "bg-[rgba(89,167,235,0.28)] text-[#9fcbf2]"
              : "bg-[rgba(120,170,235,0.10)] text-[#5d6b82]"
          }`}
        >
          {item.badge}
        </span>
      )}
    </button>
  );
}

/**
 * Sidebar glass. Murni presentasional: state dari useNav.
 * Group dropdown pakai grid-rows 0fr -> 1fr, animasi tinggi tanpa ukur JS.
 */
export function DashSidebar({
  active, setActive, collapsed, onToggle,
  drawer, onClose, open, onToggleGroup,
}) {
  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-20 bg-[#030712]/70 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${
          drawer ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-30 flex shrink-0 flex-col border-r border-[rgba(120,170,235,0.14)] transition-transform duration-300 lg:relative lg:translate-x-0 ${
          drawer ? "translate-x-0" : "-translate-x-full"
        } lg:transition-[width] ${collapsed ? "lg:w-[74px]" : "lg:w-[250px]"} w-[250px]`}
        style={{
          background:
            "linear-gradient(180deg, rgba(10,17,34,0.92) 0%, rgba(10,20,48,0.88) 45%, rgba(10,21,45,0.9) 100%)",
          backdropFilter: "blur(20px) saturate(140%)",
          WebkitBackdropFilter: "blur(20px) saturate(140%)",
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-70"
          style={{
            background:
              "radial-gradient(320px circle at 10% 12%, rgba(89,167,235,0.14), transparent 65%)",
          }}
        />

        {/* brand */}
        <div className="relative flex h-16 items-center gap-3 px-4">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#59a7eb] to-[#2a5580] text-[15px] font-bold text-[#030712] shadow-[0_0_20px_rgba(89,167,235,0.45)]">
            E
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-[#e8eef7]">Evairo</p>
              <p className="truncate font-mono text-[10px] uppercase tracking-[0.14em] text-[#4d5a70]">
                Console
              </p>
            </div>
          )}
        </div>

        <div className="mx-4 h-px bg-gradient-to-r from-transparent via-[rgba(120,170,235,0.22)] to-transparent" />

        {/* nav */}
        <nav className="relative mt-3 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
          {!collapsed && (
            <p className="px-2 pb-1 pt-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#3d4a5e]">
              Menu
            </p>
          )}

          {NAV.map((item) => {
            const hasKids = !!item.children?.length;
            const isOpen = open.includes(item.id);
            const childActive = hasKids && item.children.some((c) => c.id === active);
            // parent dianggap "aktif" kalau salah satu child aktif
            const selfActive = active === item.id;

            // --- tanpa children: baris biasa ---
            if (!hasKids) {
              return (
                <div key={item.id} title={collapsed ? item.label : undefined} className={collapsed ? "flex justify-center" : ""}>
                  <NavRow
                    item={item}
                    on={selfActive}
                    collapsed={collapsed}
                    onClick={() => setActive(item.id)}
                  />
                </div>
              );
            }

            // --- collapsed sidebar: parent jadi ikon saja, klik buka collapse ---
            if (collapsed) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={onToggle}
                  title={`${item.label} (lebarkan sidebar)`}
                  className={`relative flex w-full items-center justify-center rounded-xl px-3 py-2.5 transition ${
                    childActive
                      ? "text-[#59a7eb] bg-[rgba(89,167,235,0.14)]"
                      : "text-[#828ca0] hover:bg-[rgba(120,170,235,0.07)] hover:text-[#c3cdde]"
                  }`}
                >
                  <Icon name={item.icon} size={18} />
                  {item.badge && !childActive && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#59a7eb]" />
                  )}
                </button>
              );
            }

            // --- dengan children: group dropdown ---
            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => onToggleGroup(item.id)}
                  aria-expanded={isOpen}
                  aria-controls={`group-${item.id}`}
                  className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200 ${
                    childActive
                      ? "text-[#c3cdde]"
                      : isOpen
                        ? "text-[#c3cdde] bg-[rgba(120,170,235,0.05)]"
                        : "text-[#828ca0] hover:bg-[rgba(120,170,235,0.07)] hover:text-[#c3cdde]"
                  }`}
                >
                  {childActive && (
                    <span className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-[#59a7eb] shadow-[0_0_10px_rgba(89,167,235,0.9)]" />
                  )}
                  <Icon name={item.icon} size={18} className={childActive ? "text-[#59a7eb]" : ""} />
                  <span className="flex-1 truncate text-left">{item.label}</span>
                  {item.badge && (
                    <span className="rounded-md bg-[rgba(120,170,235,0.10)] px-1.5 py-0.5 font-mono text-[10px] text-[#5d6b82]">
                      {item.badge}
                    </span>
                  )}
                  <span className={childActive ? "text-[#59a7eb]" : "text-[#3d4a5e]"}>
                    <Chevron open={isOpen} />
                  </span>
                </button>

                {/* panel: grid 0fr->1fr biar tinggi teranimasi mulus.
                    collapsed: jangan render sama sekali, kalau tidak label child bocor. */}
                <div
                  id={`group-${item.id}`}
                  className="grid transition-[grid-template-rows] duration-250 ease-out"
                  style={{ gridTemplateRows: isOpen && !collapsed ? "1fr" : "0fr" }}
                >
                  <div className="overflow-hidden">
                    <div className="relative mt-0.5 space-y-0.5 pb-1">
                      {/* garis vertikal penanda child */}
                      <span
                        aria-hidden="true"
                        className="absolute bottom-2 left-[26px] top-1 w-px bg-[rgba(120,170,235,0.14)]"
                      />
                      {item.children.map((c) => (
                        <NavRow
                          key={c.id}
                          item={{ ...c, icon: item.icon }}
                          child
                          on={active === c.id}
                          onClick={() => setActive(c.id)}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        {/* user card bawah */}
        <div className="relative border-t border-[rgba(120,170,235,0.12)] p-3">
          <div className="flex items-center gap-3 rounded-xl px-2 py-2">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#9fcbf2] to-[#3d7ab8] text-xs font-bold text-[#030712]">
              EV
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-[#e8eef7]">Evairo</p>
                <p className="truncate text-[11px] text-[#4d5a70]">evairo176@gmail.com</p>
              </div>
            )}
          </div>
        </div>

        {/* toggle collapse */}
        <button
          type="button"
          onClick={onToggle}
          aria-label={collapsed ? "Lebarkan sidebar" : "Sempitkan sidebar"}
          className="absolute -right-3 top-20 hidden h-6 w-6 place-items-center rounded-full border border-[rgba(120,170,235,0.28)] bg-[#0c1526] text-[#828ca0] transition hover:border-[#59a7eb] hover:text-[#59a7eb] lg:grid"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
            <path d={collapsed ? "m9 6 6 6-6 6" : "m15 6-6 6 6 6"} strokeLinecap="round" />
          </svg>
        </button>
      </aside>
    </>
  );
}
