import { LayoutDashboard, LayoutGrid, Kanban, CalendarDays, Rows3 } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PipelineView, ViewOption } from "../_lib/types";

interface ViewSwitcherProps {
  options: readonly ViewOption[];
  value: PipelineView;
  tone?: "default" | "finance";
  onChange: (view: PipelineView) => void;
}

function iconForView(view: PipelineView) {
  switch (view) {
    case "tabla":
      return <Rows3 className="h-4 w-4" aria-hidden="true" />;
    case "kanban":
      return <Kanban className="h-4 w-4" aria-hidden="true" />;
    case "calendario":
      return <CalendarDays className="h-4 w-4" aria-hidden="true" />;
    case "timeline":
      return <LayoutGrid className="h-4 w-4" aria-hidden="true" />;
    case "panel":
      return <LayoutDashboard className="h-4 w-4" aria-hidden="true" />;
    default:
      return <Rows3 className="h-4 w-4" aria-hidden="true" />;
  }
}

export function ViewSwitcher({ options, value, tone = "default", onChange }: ViewSwitcherProps) {
  const isFinance = tone === "finance";

  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => {
        if (next) {
          onChange(next as PipelineView);
        }
      }}
      className={
        isFinance
          ? "w-full rounded-lg border border-emerald-300/18 bg-[linear-gradient(145deg,rgba(11,31,34,0.9)_0%,rgba(8,22,34,0.96)_100%)] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:w-auto"
          : "w-full rounded-lg border border-valhora-light-purple/22 bg-[linear-gradient(145deg,rgba(13,19,56,0.84)_0%,rgba(9,14,44,0.92)_100%)] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:w-auto"
      }
      aria-label="Selector de vista"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          aria-label={option.label}
          className={
            isFinance
              ? "h-8 min-w-[96px] gap-2 rounded-md px-3 text-xs text-emerald-100/72 hover:text-foreground data-[state=on]:bg-[linear-gradient(135deg,rgba(55,178,131,0.7)_0%,rgba(18,132,109,0.66)_100%)] data-[state=on]:text-foreground data-[state=on]:shadow-[0_4px_12px_rgba(21,110,92,0.28)]"
              : "h-8 min-w-[96px] gap-2 rounded-md px-3 text-xs text-muted-foreground hover:text-foreground data-[state=on]:bg-[linear-gradient(135deg,rgba(153,117,219,0.65)_0%,rgba(89,112,207,0.6)_100%)] data-[state=on]:text-foreground data-[state=on]:shadow-[0_4px_10px_rgba(91,97,181,0.24)]"
          }
        >
          {iconForView(option.value)}
          <span>{option.label}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

