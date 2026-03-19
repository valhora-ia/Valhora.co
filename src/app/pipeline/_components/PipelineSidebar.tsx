import type { ComponentType } from "react";
import { FolderKanban, LayoutList, LifeBuoy } from "lucide-react";
import { cn } from "@/lib/utils";
import valhoraIcon from "@/assets/valhora-icon.png";
import valhoraTextLogo from "@/assets/valhora-text-logo.png";
import { PipelineTab } from "../_lib/types";

interface PipelineSidebarProps {
  tab: PipelineTab;
  onTabChange: (tab: PipelineTab) => void;
  collapsed: boolean;
}

const tabItems: Array<{
  value: PipelineTab;
  label: string;
  shortLabel: string;
  icon: ComponentType<{ className?: string }>;
}> = [
  {
    value: "comercial",
    label: "Comercial",
    shortLabel: "Com",
    icon: LayoutList,
  },
  {
    value: "proyectos",
    label: "Proyectos",
    shortLabel: "Pro",
    icon: FolderKanban,
  },
  {
    value: "post-entrega",
    label: "Post-Entrega",
    shortLabel: "Post",
    icon: LifeBuoy,
  },
];

export function PipelineSidebar({ tab, onTabChange, collapsed }: PipelineSidebarProps) {
  return (
    <aside
      className={cn(
        "sticky top-0 z-40 flex h-screen shrink-0 flex-col border-r border-valhora-light-purple/18 bg-[linear-gradient(180deg,#04072a_0%,#050931_45%,#040728_100%)] backdrop-blur",
        collapsed ? "w-[86px]" : "w-[258px]",
      )}
    >
      <div className="flex items-center border-b border-valhora-light-purple/20 px-3 py-3">
        <div className={cn("flex min-w-0 items-center gap-2", collapsed && "justify-center")}>
          <img src={valhoraIcon} alt="VALHORA" className="h-8 w-8 shrink-0 object-contain" />
          {!collapsed ? <img src={valhoraTextLogo} alt="VALHORA" className="h-5 w-auto min-w-0" /> : null}
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-2">
        {tabItems.map((item) => {
          const Icon = item.icon;
          const isActive = tab === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onTabChange(item.value)}
              className={cn(
                "group flex w-full items-center rounded-xl border px-2.5 py-2 text-left transition-all",
                isActive
                  ? "border-valhora-light-purple/35 bg-[linear-gradient(130deg,rgba(145,118,204,0.32)_0%,rgba(78,100,177,0.24)_58%,rgba(10,14,54,0.85)_100%)] text-foreground shadow-[0_6px_14px_rgba(80,88,158,0.2)]"
                  : "border-transparent bg-transparent text-muted-foreground hover:border-valhora-light-purple/20 hover:bg-background/25 hover:text-foreground",
                collapsed ? "justify-center px-0" : "gap-2.5",
              )}
              aria-label={item.label}
              title={item.label}
            >
              <span
                className={cn(
                  "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                  isActive ? "bg-background/35" : "bg-background/15 group-hover:bg-background/25",
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              {!collapsed ? (
                <span className="min-w-0 truncate text-sm font-medium tracking-wide">{item.label}</span>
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
