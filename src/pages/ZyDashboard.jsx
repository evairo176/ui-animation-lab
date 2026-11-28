import { useShell, useLiveLedger, useVisualizer, useDateLabel } from "../components/zy/use-zy.js";
import { ZSidebar } from "../components/zy/ZSidebar.jsx";
import { ZTopbar } from "../components/zy/ZTopbar.jsx";
import { ZPalette } from "../components/zy/ZPalette.jsx";
import { ZKpiGrid, ZPageHeader } from "../components/zy/ZKpi.jsx";
import { ZVisualizer } from "../components/zy/ZVisualizer.jsx";
import { ZLedger } from "../components/zy/ZLedger.jsx";
import { ZBubbles } from "../components/zy/ZBubbles.jsx";

export function ZyDashboard() {
  const shell = useShell();
  const ledger = useLiveLedger();
  const viz = useVisualizer();
  const dateLabel = useDateLabel();

  return (
    <div className="flex h-screen overflow-hidden bg-[var(--zy-canvas)] text-[var(--zy-ink)]">
      <ZSidebar
        active={shell.active}
        onPick={shell.setActive}
        collapsed={shell.collapsed}
        mobileOpen={shell.mobileOpen}
        onClose={() => shell.setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <ZTopbar
          label={shell.current.label}
          dateLabel={dateLabel}
          syncMode={shell.syncMode}
          onSyncMode={shell.setSyncMode}
          onToggle={shell.toggleSidebar}
          onPalette={() => shell.setPaletteOpen(true)}
          theme={shell.theme}
          onTheme={shell.toggleTheme}
        />

        <main className="relative min-h-0 flex-1 overflow-y-auto bg-[var(--zy-canvas)]">
          <ZBubbles seed={5} count={18} sizeScale={2.4} className="zy-bubbles-root absolute inset-0 z-0" />

          <div className="relative z-10 grid min-h-full grid-rows-[auto_auto_1fr] gap-4 px-5 py-4 lg:px-6">
            <ZPageHeader onSync={viz.replay} />
            <ZKpiGrid />

            <div className="grid min-h-0 grid-cols-1 gap-4 xl:grid-cols-[1.15fr_1fr]">
              <ZVisualizer {...viz} light={shell.theme === "light"} />
              <ZLedger rows={ledger.rows} />
            </div>
          </div>
        </main>
      </div>

      <ZPalette open={shell.paletteOpen} onClose={() => shell.setPaletteOpen(false)} onPick={shell.setActive} />
    </div>
  );
}
