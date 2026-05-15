import type { ComponentType } from "react";
import { LayoutPanelTop, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import valhoraIcon from "@/assets/valhora-icon.png";
import valhoraTextLogo from "@/assets/valhora-text-logo.png";
import { PipelineTab } from "../_lib/types";

interface PipelineSidebarProps {
  tab: PipelineTab;
  onModuleChange: (module: "pipeline" | "finance") => void;
  collapsed: boolean;
}

const tabItems: Array<{
  value: "pipeline" | "finance";
  label: string;
  shortLabel: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  {
    value: "pipeline",
    label: "Pipeline",
    shortLabel: "Pipe",
    icon: LayoutPanelTop,
  },
  {
    value: "finance",
    label: "Finance",
    shortLabel: "Fin",
    icon: Wallet,
  },
];

export function PipelineSidebar({ tab, onModuleChange, collapsed }: PipelineSidebarProps) {
  const isFinance = tab === "finance";
  const activeModule = isFinance ? "finance" : "pipeline";
  const financeLogoStyle = isFinance ? { filter: "hue-rotate(102deg) saturate(0.72) brightness(1.08)" } : undefined;

  return (
    <aside
      className={cn(
        isFinance
          ? "sticky top-0 z-40 flex h-screen shrink-0 flex-col border-r border-[#223128] bg-[radial-gradient(circle_at_16%_12%,rgba(34,197,94,0.16)_0%,transparent_22%),linear-gradient(180deg,#030404_0%,#070909_38%,#040505_100%)] backdrop-blur"
          : "sticky top-0 z-40 flex h-screen shrink-0 flex-col border-r border-valhora-light-purple/18 bg-[linear-gradient(180deg,#04072a_0%,#050931_45%,#040728_100%)] backdrop-blur",
        collapsed ? "w-[86px]" : "w-[258px]",
      )}
    >
      <div className={cn("flex items-center px-3 py-3", isFinance ? "border-b border-[#223128]" : "border-b border-valhora-light-purple/20")}>
        <div className={cn("flex min-w-0 items-center gap-2", collapsed && "justify-center")}>
          <img src={valhoraIcon} alt="VALHORA" className="h-8 w-8 shrink-0 object-contain" style={financeLogoStyle} />
          {!collapsed ? <img src={valhoraTextLogo} alt="VALHORA" className="h-5 w-auto min-w-0" style={financeLogoStyle} /> : null}
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-2">
        {tabItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeModule === item.value;
          const isFinanceItem = item.value === "finance";
          const useFinancePalette = isFinance;
          const activeClassName =
            useFinancePalette
              ? "border-[#1ed760]/45 bg-[linear-gradient(135deg,rgba(30,215,96,0.22)_0%,rgba(13,16,18,0.94)_68%,rgba(8,10,11,0.98)_100%)] text-foreground shadow-[0_10px_22px_rgba(30,215,96,0.12)]"
              : "border-valhora-light-purple/35 bg-[linear-gradient(130deg,rgba(145,118,204,0.32)_0%,rgba(78,100,177,0.24)_58%,rgba(10,14,54,0.85)_100%)] text-foreground shadow-[0_6px_14px_rgba(80,88,158,0.2)]";
          const idleClassName = useFinancePalette
            ? "border-transparent bg-transparent text-white/72 hover:border-[#223128] hover:bg-white/[0.04] hover:text-white"
            : "border-transparent bg-transparent text-muted-foreground hover:border-valhora-light-purple/20 hover:bg-background/25 hover:text-foreground";

          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onModuleChange(item.value)}
              className={cn(
                "group flex w-full items-center rounded-xl border px-2.5 py-2 text-left transition-all",
                isActive ? activeClassName : idleClassName,
                collapsed ? "justify-center px-0" : "gap-2.5",
              )}
              aria-label={item.label}
              title={item.label}
            >
              <span
                className={cn(
                  "relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                  useFinancePalette
                    ? isActive
                      ? "bg-[#111416]"
                      : "bg-[#111416] group-hover:bg-[#171b1f]"
                    : isActive
                      ? "bg-background/35"
                      : "bg-background/15 group-hover:bg-background/25",
                )}
              >
                <Icon className="h-4 w-4" />
                {useFinancePalette ? (
                  <>
                    <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#1ed760] shadow-[0_0_12px_rgba(30,215,96,0.55)]" />
                    {isActive ? <span className="absolute inset-0 rounded-lg ring-1 ring-[#1ed760]/60" /> : null}
                  </>
                ) : null}
              </span>
              {!collapsed ? (
                <span className="flex min-w-0 items-center gap-2">
                  <span className="min-w-0 truncate text-sm font-medium tracking-wide">{item.label}</span>
                  {isFinanceItem ? (
                    <span
                      className={cn(
                        "inline-flex h-5 items-center rounded-full px-1.5 text-[10px] font-semibold tracking-[0.24em]",
                        isActive ? "bg-[#111416] text-[#78f0a0]" : "bg-[#111416] text-white/60",
                      )}
                    >
                      $
                    </span>
                  ) : null}
                </span>
              ) : (
                <span className="sr-only">{item.shortLabel}</span>
              )}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
