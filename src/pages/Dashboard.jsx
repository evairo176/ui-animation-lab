import { useNav, usePageTitle, useBreadcrumb } from "../components/use-dashboard.js";
import { DashSidebar } from "../components/DashSidebar.jsx";
import { DashTopbar } from "../components/DashTopbar.jsx";
import { DashStats, DashChart, DashTraffic, DashTransactions } from "../components/DashPanels.jsx";

/**
 * Halaman dashboard. Layout: sidebar kiri fixed + main scroll.
 * Latar global: gradient navy bertumpuk + noise halus, biar glass kebaca.
 */
export function Dashboard() {
  const {
    active, setActive, collapsed, toggleCollapsed,
    open, toggleGroup, drawer, openDrawer, closeDrawer,
  } = useNav();
  const title = usePageTitle(active);
  const crumbs = useBreadcrumb(active);

  return (
    <div className="relative flex min-h-dvh overflow-hidden bg-[#030712] text-[#e8eef7]">
      {/* backdrop gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            "radial-gradient(900px circle at 14% 8%, rgba(30,84,120,0.30), transparent 62%)," +
            "radial-gradient(700px circle at 88% 4%, rgba(89,167,235,0.14), transparent 58%)," +
            "radial-gradient(1000px circle at 60% 100%, rgba(20,40,78,0.34), transparent 62%)",
        }}
      />

      <DashSidebar
        active={active}
        setActive={setActive}
        collapsed={collapsed}
        onToggle={toggleCollapsed}
        drawer={drawer}
        onClose={closeDrawer}
        open={open}
        onToggleGroup={toggleGroup}
      />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <DashTopbar title={title} crumbs={crumbs} onMenu={openDrawer} />
        <main className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-7">
          <DashStats />
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <DashChart />
            <DashTraffic />
          </div>
          <DashTransactions />
          <p className="pt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#2f3a4c]">
            Evairo Console · data dummy · {new Date().getFullYear()}
          </p>
        </main>
      </div>
    </div>
  );
}
