import { cn } from "@/lib/utils";
import { PROJECT_STATES } from "../_lib/types";

interface ProjectStageIconProps {
  state: string;
  className?: string;
  size?: "sm" | "md";
}

interface ProjectStageBadgeProps {
  state: string;
  className?: string;
  textClassName?: string;
  iconClassName?: string;
  layout?: "inline" | "stacked";
}

function getStageIndex(state: string): number {
  return PROJECT_STATES.findIndex((item) => item === state);
}

export function ProjectStageIcon({ state, className, size = "sm" }: ProjectStageIconProps) {
  const currentIndex = getStageIndex(state);
  const isSmall = size === "sm";

  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex items-center", isSmall ? "gap-[3px]" : "gap-1", className)}
    >
      {PROJECT_STATES.map((_, index) => {
        const isCurrent = index === currentIndex;
        const isCompleted = currentIndex >= 0 && index < currentIndex;

        return (
          <span
            key={`stage-${index}`}
            className={cn(
              "rounded-full transition-colors",
              isSmall ? "h-[5px] w-[9px]" : "h-[6px] w-[11px]",
              isCurrent
                ? "bg-primary"
                : isCompleted
                  ? "bg-primary/65"
                  : "bg-muted-foreground/25",
            )}
          />
        );
      })}
    </span>
  );
}

export function ProjectStageBadge({
  state,
  className,
  textClassName,
  iconClassName,
  layout = "inline",
}: ProjectStageBadgeProps) {
  if (layout === "stacked") {
    return (
      <span className={cn("inline-flex min-w-0 max-w-full flex-col items-start gap-1.5", className)} title={state}>
        <span
          className={cn(
            "w-full min-w-0 whitespace-normal break-words text-[11px] font-semibold leading-tight text-foreground",
            textClassName,
          )}
        >
          {state}
        </span>
        <ProjectStageIcon state={state} className={cn("max-w-full", iconClassName)} />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-border/60 bg-background/50 px-2.5 py-1 text-[11px] font-medium leading-none",
        className,
      )}
      title={state}
    >
      <ProjectStageIcon state={state} className={iconClassName} />
      <span className={cn("min-w-0 truncate", textClassName)}>{state}</span>
    </span>
  );
}
