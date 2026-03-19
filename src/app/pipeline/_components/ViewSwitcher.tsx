import { LayoutGrid, Kanban, CalendarDays, Rows3 } from "lucide-react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PipelineView, ViewOption } from "../_lib/types";

interface ViewSwitcherProps {
  options: readonly ViewOption[];
  value: PipelineView;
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
    default:
      return <Rows3 className="h-4 w-4" aria-hidden="true" />;
  }
}

export function ViewSwitcher({ options, value, onChange }: ViewSwitcherProps) {
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(next) => {
        if (next) {
          onChange(next as PipelineView);
        }
      }}
      className="w-full rounded-lg border border-valhora-light-purple/22 bg-[linear-gradient(145deg,rgba(13,19,56,0.84)_0%,rgba(9,14,44,0.92)_100%)] p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] sm:w-auto"
      aria-label="Selector de vista"
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          aria-label={option.label}
          className="h-8 min-w-[96px] gap-2 rounded-md px-3 text-xs text-muted-foreground hover:text-foreground data-[state=on]:bg-[linear-gradient(135deg,rgba(153,117,219,0.65)_0%,rgba(89,112,207,0.6)_100%)] data-[state=on]:text-foreground data-[state=on]:shadow-[0_4px_10px_rgba(91,97,181,0.24)]"
        >
          {iconForView(option.value)}
          <span>{option.label}</span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}

