import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Plus } from "lucide-react";
import {
  addDays,
  differenceInCalendarDays,
  eachDayOfInterval,
  eachMonthOfInterval,
  endOfMonth,
  format,
  isAfter,
  isBefore,
  max,
  min,
  parseISO,
  startOfMonth,
  subDays,
} from "date-fns";
import { es } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { SELLER_OPTIONS, type SellerName } from "../_lib/sellers";
import {
  PipelineProject,
  PipelineTeamTask,
  PipelineTeamTaskInsertInput,
  PipelineTeamTaskUpdateInput,
} from "../_lib/types";
import { ProjectStageBadge } from "./ProjectStageBadge";
import { ProjectLinkIcons } from "./ProjectLinkIcons";
import { SellerBadge } from "./SellerBadge";
import { TimelineTaskDialog } from "./TimelineTaskDialog";

interface TimelineViewProps {
  projects: PipelineProject[];
  tasks: PipelineTeamTask[];
  onOpenProject: (project: PipelineProject) => void;
  onUpdateProjectDates: (
    projectId: string,
    payload: { fechaInicio: string; fechaEntregaEstimada: string },
  ) => Promise<unknown>;
  onCreateTask: (payload: PipelineTeamTaskInsertInput) => Promise<unknown>;
  onUpdateTask: (taskId: string, payload: PipelineTeamTaskUpdateInput) => Promise<unknown>;
  onDeleteTask: (taskId: string) => Promise<unknown>;
}

interface ProjectRangeItem {
  kind: "project";
  project: PipelineProject;
  start: Date;
  end: Date;
}

interface TaskRangeItem {
  kind: "task";
  task: PipelineTeamTask;
  start: Date;
  end: Date;
}

type TimelineEntry = ProjectRangeItem | TaskRangeItem;

interface StackedTimelineEntry {
  entry: TimelineEntry;
  lane: number;
}

interface OverflowTimelineBar {
  key: string;
  start: Date;
  end: Date;
  entries: TimelineEntry[];
}

interface TimelineGroup {
  developer: string;
  entries: TimelineEntry[];
  stackedEntries: StackedTimelineEntry[];
  overflowBars: OverflowTimelineBar[];
  laneCount: number;
  projectCount: number;
  taskCount: number;
  canCreateTask: boolean;
  summaryEntries: TimelineEntry[];
  showingLatestSummary: boolean;
}

interface MonthSegment {
  key: string;
  label: string;
  left: number;
  width: number;
  muted: boolean;
}

interface DayMarker {
  key: string;
  left: number;
  isWeekStart: boolean;
  dayNumber: string;
}

type DragMode = "move" | "start" | "end";

interface TimelineDragState {
  projectId: string;
  mode: DragMode;
  pointerStartX: number;
  originStart: Date;
  originEnd: Date;
  previewStart: Date;
  previewEnd: Date;
  dayDelta: number;
  totalDays: number;
  trackWidth: number;
}

const GRID_LAYOUT = "grid-cols-[540px_minmax(900px,1fr)]";
const TIMELINE_SCROLLBAR =
  "[scrollbar-width:thin] [scrollbar-color:hsl(var(--valhora-purple))_#04072A] [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-[#04072A] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[linear-gradient(90deg,hsl(var(--valhora-purple)),hsl(var(--valhora-blue)))]";
const GROUP_MIN_HEIGHT = 116;
const STACK_LANE_HEIGHT = 42;
const STACK_TOP_PADDING = 14;
const STACK_BAR_HEIGHT = 32;
const MAX_DETAIL_STACK_LANES = 2;

function clampPercent(value: number): number {
  if (value < 0) {
    return 0;
  }

  if (value > 100) {
    return 100;
  }

  return value;
}

function percentAtDateEdge(start: Date, end: Date, value: Date): number {
  const totalDays = Math.max(1, differenceInCalendarDays(end, start) + 1);
  const offsetDays = differenceInCalendarDays(value, start);
  return clampPercent((offsetDays / totalDays) * 100);
}

function barToneByState(state: string): string {
  if (state === "Brief") {
    return "border-indigo-300/55 bg-gradient-to-r from-slate-500/80 to-indigo-500/80";
  }

  if (state === "Diseño") {
    return "border-fuchsia-300/55 bg-gradient-to-r from-fuchsia-500/85 to-violet-500/85";
  }

  if (state === "Desarrollo (Front-end)" || state === "Desarrollo (Back-end)") {
    return "border-blue-300/55 bg-gradient-to-r from-blue-500/85 to-indigo-500/85";
  }

  if (state === "Iteración") {
    return "border-cyan-300/55 bg-gradient-to-r from-cyan-500/80 to-indigo-500/80";
  }

  if (state === "Esperando aprobación del cliente") {
    return "border-amber-300/55 bg-gradient-to-r from-amber-500/85 to-orange-500/85";
  }

  if (state === "Desplegado") {
    return "border-emerald-300/55 bg-gradient-to-r from-emerald-500/85 to-teal-500/85";
  }

  return "border-primary/60 bg-gradient-to-r from-primary/80 to-secondary/80";
}

function taskBarTone(hasLinkedProject: boolean): string {
  return hasLinkedProject
    ? "border-fuchsia-300/55 bg-gradient-to-r from-fuchsia-500/80 to-indigo-500/80"
    : "border-sky-300/55 bg-gradient-to-r from-sky-500/80 to-cyan-500/80";
}

function normalizeComparable(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function matchesDeveloper(assigned: string, developer: string): boolean {
  const normalizedAssigned = normalizeComparable(assigned);
  const normalizedDeveloper = normalizeComparable(developer);

  if (!normalizedAssigned || !normalizedDeveloper) {
    return false;
  }

  return normalizedAssigned
    .split("+")
    .map((token) => token.trim())
    .some((token) => token === normalizedDeveloper || token.includes(normalizedDeveloper));
}

function getProjectRange(project: PipelineProject): ProjectRangeItem | null {
  const startValue = project.fechaInicio ?? project.createdAt?.slice(0, 10);
  const endValue = project.fechaEntregaEstimada ?? project.fechaInicio ?? project.createdAt?.slice(0, 10);

  if (!startValue || !endValue) {
    return null;
  }

  const start = parseISO(startValue);
  const end = parseISO(endValue);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null;
  }

  return {
    kind: "project",
    project,
    start: start <= end ? start : end,
    end: end >= start ? end : start,
  };
}

function getTaskRange(task: PipelineTeamTask): TaskRangeItem | null {
  const start = parseISO(task.startDate);
  const end = parseISO(task.endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null;
  }

  return {
    kind: "task",
    task,
    start: start <= end ? start : end,
    end: end >= start ? end : start,
  };
}

function toDateOnlyString(value: Date): string {
  return format(value, "yyyy-MM-dd");
}

function computePreviewRange(
  originStart: Date,
  originEnd: Date,
  mode: DragMode,
  dayDelta: number,
): { start: Date; end: Date } {
  if (dayDelta === 0) {
    return {
      start: originStart,
      end: originEnd,
    };
  }

  if (mode === "move") {
    return {
      start: addDays(originStart, dayDelta),
      end: addDays(originEnd, dayDelta),
    };
  }

  if (mode === "start") {
    const proposedStart = addDays(originStart, dayDelta);
    return {
      start: proposedStart > originEnd ? originEnd : proposedStart,
      end: originEnd,
    };
  }

  const proposedEnd = addDays(originEnd, dayDelta);
  return {
    start: originStart,
    end: proposedEnd < originStart ? originStart : proposedEnd,
  };
}

function compareTimelineEntries(a: TimelineEntry, b: TimelineEntry): number {
  const startDiff = a.start.getTime() - b.start.getTime();
  if (startDiff !== 0) {
    return startDiff;
  }

  const endDiff = a.end.getTime() - b.end.getTime();
  if (endDiff !== 0) {
    return endDiff;
  }

  if (a.kind !== b.kind) {
    return a.kind === "project" ? -1 : 1;
  }

  return a.kind === "project"
    ? a.project.cliente.localeCompare((b as ProjectRangeItem).project.cliente)
    : a.task.title.localeCompare((b as TaskRangeItem).task.title);
}

function formatGroupCount(projectCount: number, taskCount: number): string {
  const pieces: string[] = [];

  if (projectCount > 0) {
    pieces.push(`${projectCount} proyecto${projectCount === 1 ? "" : "s"}`);
  }

  if (taskCount > 0) {
    pieces.push(`${taskCount} tarea${taskCount === 1 ? "" : "s"}`);
  }

  return pieces.length > 0 ? pieces.join(" / ") : "Sin items";
}

function isEntryActiveOnDate(entry: TimelineEntry, date: Date): boolean {
  return !isBefore(date, entry.start) && !isAfter(date, entry.end);
}

function compareTimelineEntriesByRecency(a: TimelineEntry, b: TimelineEntry): number {
  const endDiff = b.end.getTime() - a.end.getTime();
  if (endDiff !== 0) {
    return endDiff;
  }

  const startDiff = b.start.getTime() - a.start.getTime();
  if (startDiff !== 0) {
    return startDiff;
  }

  return compareTimelineEntries(a, b);
}

function getEntryRangeLabel(start: Date, end: Date): string {
  const startDateLabel = format(start, "dd/MM");
  const endDateLabel = format(end, "dd/MM");
  return startDateLabel === endDateLabel ? startDateLabel : `${startDateLabel} - ${endDateLabel}`;
}

function stackEntries(entries: TimelineEntry[]): {
  stackedEntries: StackedTimelineEntry[];
  overflowBars: OverflowTimelineBar[];
  laneCount: number;
} {
  const laneEnds: Date[] = [];
  const visibleEntries: StackedTimelineEntry[] = [];
  const hiddenEntries: TimelineEntry[] = [];

  entries.forEach((entry) => {
    let laneIndex = laneEnds.findIndex((laneEnd) => isAfter(entry.start, laneEnd));

    if (laneIndex === -1) {
      laneIndex = laneEnds.length;
      laneEnds.push(entry.end);
    } else {
      laneEnds[laneIndex] = entry.end;
    }

    if (laneIndex < MAX_DETAIL_STACK_LANES) {
      visibleEntries.push({ entry, lane: laneIndex });
      return;
    }

    hiddenEntries.push(entry);
  });

  const overflowBars: OverflowTimelineBar[] = [];
  hiddenEntries.forEach((entry) => {
    const currentOverflow = overflowBars[overflowBars.length - 1];
    if (!currentOverflow || isAfter(entry.start, currentOverflow.end)) {
      overflowBars.push({
        key: `${entry.kind}-${entry.kind === "project" ? entry.project.id : entry.task.id}`,
        start: entry.start,
        end: entry.end,
        entries: [entry],
      });
      return;
    }

    currentOverflow.end = max([currentOverflow.end, entry.end]);
    currentOverflow.entries.push(entry);
  });

  const visibleLaneCount =
    visibleEntries.length === 0 ? 0 : Math.max(...visibleEntries.map((stackedEntry) => stackedEntry.lane)) + 1;

  return {
    stackedEntries: visibleEntries,
    overflowBars,
    laneCount: Math.max(1, visibleLaneCount + (overflowBars.length > 0 ? 1 : 0)),
  };
}

export function TimelineView({
  projects,
  tasks,
  onOpenProject,
  onUpdateProjectDates,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
}: TimelineViewProps) {
  const [dragState, setDragState] = useState<TimelineDragState | null>(null);
  const [savingProjectId, setSavingProjectId] = useState<string | null>(null);
  const [taskDialogOpen, setTaskDialogOpen] = useState(false);
  const [taskDialogResponsible, setTaskDialogResponsible] = useState<SellerName>(SELLER_OPTIONS[0]);
  const [taskEditing, setTaskEditing] = useState<PipelineTeamTask | null>(null);
  const suppressOpenUntilRef = useRef(0);

  const projectRanges = useMemo(() => {
    return projects
      .map(getProjectRange)
      .filter(Boolean)
      .sort(compareTimelineEntries) as ProjectRangeItem[];
  }, [projects]);

  const taskRanges = useMemo(() => {
    return tasks
      .map(getTaskRange)
      .filter(Boolean)
      .sort(compareTimelineEntries) as TaskRangeItem[];
  }, [tasks]);

  const projectById = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects]);

  const allRanges = useMemo(
    () => [...projectRanges, ...taskRanges].sort(compareTimelineEntries),
    [projectRanges, taskRanges],
  );

  const unmatchedProjects = useMemo(
    () =>
      projectRanges.filter(
        (row) => !SELLER_OPTIONS.some((developer) => matchesDeveloper(row.project.desarrolladorAsignado, developer)),
      ),
    [projectRanges],
  );

  const grouped = useMemo(() => {
    const today = parseISO(toDateOnlyString(new Date()));

    return SELLER_OPTIONS.map((developer) => {
      const developerProjects = projectRanges.filter((row) =>
        matchesDeveloper(row.project.desarrolladorAsignado, developer),
      );
      const developerTasks = taskRanges.filter((row) => row.task.responsible === developer);
      const entries = [...developerProjects, ...developerTasks].sort(compareTimelineEntries);
      const activeEntries = entries.filter((entry) => isEntryActiveOnDate(entry, today));
      const latestEntry = [...entries].sort(compareTimelineEntriesByRecency)[0] ?? null;
      const summaryEntries = activeEntries.length > 0 ? activeEntries : latestEntry ? [latestEntry] : [];
      const { stackedEntries, overflowBars, laneCount } = stackEntries(entries);

      return {
        developer,
        entries,
        stackedEntries,
        overflowBars,
        laneCount,
        projectCount: developerProjects.length,
        taskCount: developerTasks.length,
        canCreateTask: true,
        summaryEntries,
        showingLatestSummary: activeEntries.length === 0 && Boolean(latestEntry),
      } satisfies TimelineGroup;
    });
  }, [projectRanges, taskRanges]);

  const globalStart = useMemo(() => {
    if (allRanges.length === 0) {
      return null;
    }

    return min(allRanges.map((item) => item.start));
  }, [allRanges]);

  const globalEnd = useMemo(() => {
    if (allRanges.length === 0) {
      return null;
    }

    return max(allRanges.map((item) => item.end));
  }, [allRanges]);

  const visualBounds = useMemo(() => {
    if (!globalStart || !globalEnd) {
      return null;
    }

    const paddedStart = subDays(globalStart, 1);
    const paddedEnd = addDays(globalEnd, 1);
    const spanDays = differenceInCalendarDays(paddedEnd, paddedStart);

    if (spanDays >= 6) {
      return { start: paddedStart, end: paddedEnd };
    }

    const missing = 6 - spanDays;
    const extraBefore = Math.floor(missing / 2);
    const extraAfter = Math.ceil(missing / 2);

    return {
      start: subDays(paddedStart, extraBefore),
      end: addDays(paddedEnd, extraAfter),
    };
  }, [globalEnd, globalStart]);

  const dayMarkers = useMemo(() => {
    if (!visualBounds) {
      return [] as DayMarker[];
    }

    return eachDayOfInterval({
      start: visualBounds.start,
      end: visualBounds.end,
    }).map((date) => ({
      key: date.toISOString(),
      left: percentAtDateEdge(visualBounds.start, visualBounds.end, date),
      isWeekStart: date.getDay() === 1,
      dayNumber: format(date, "dd"),
    }));
  }, [visualBounds]);

  const monthSegments = useMemo(() => {
    if (!visualBounds) {
      return [] as MonthSegment[];
    }

    return eachMonthOfInterval({
      start: startOfMonth(visualBounds.start),
      end: endOfMonth(visualBounds.end),
    })
      .map((monthStart, index) => {
        const segmentStart = max([monthStart, visualBounds.start]);
        const segmentEnd = min([endOfMonth(monthStart), visualBounds.end]);
        const left = percentAtDateEdge(visualBounds.start, visualBounds.end, segmentStart);
        const right = percentAtDateEdge(visualBounds.start, visualBounds.end, addDays(segmentEnd, 1));
        const width = clampPercent(right - left);

        if (width <= 0) {
          return null;
        }

        return {
          key: monthStart.toISOString(),
          label: format(monthStart, "MMM yyyy", { locale: es }),
          left,
          width,
          muted: index % 2 !== 0,
        } satisfies MonthSegment;
      })
      .filter(Boolean) as MonthSegment[];
  }, [visualBounds]);

  const todayPercent = useMemo(() => {
    if (!visualBounds) {
      return null;
    }

    const today = new Date();
    if (isBefore(today, visualBounds.start) || isAfter(today, visualBounds.end)) {
      return null;
    }

    return percentAtDateEdge(visualBounds.start, visualBounds.end, today);
  }, [visualBounds]);

  useEffect(() => {
    if (!dragState) {
      return;
    }

    const handleMove = (event: PointerEvent) => {
      setDragState((current) => {
        if (!current) {
          return current;
        }

        const pxPerDay = current.trackWidth / Math.max(1, current.totalDays);
        const nextDelta = Math.round((event.clientX - current.pointerStartX) / Math.max(pxPerDay, 1));

        if (nextDelta === current.dayDelta) {
          return current;
        }

        const preview = computePreviewRange(current.originStart, current.originEnd, current.mode, nextDelta);
        return {
          ...current,
          dayDelta: nextDelta,
          previewStart: preview.start,
          previewEnd: preview.end,
        };
      });
    };

    const handleUp = () => {
      const finalState = dragState;
      suppressOpenUntilRef.current = Date.now() + 360;
      setDragState(null);

      const originalStart = toDateOnlyString(finalState.originStart);
      const originalEnd = toDateOnlyString(finalState.originEnd);
      const nextStart = toDateOnlyString(finalState.previewStart);
      const nextEnd = toDateOnlyString(finalState.previewEnd);

      if (originalStart === nextStart && originalEnd === nextEnd) {
        return;
      }

      setSavingProjectId(finalState.projectId);
      void onUpdateProjectDates(finalState.projectId, {
        fechaInicio: nextStart,
        fechaEntregaEstimada: nextEnd,
      }).finally(() => {
        setSavingProjectId((current) => (current === finalState.projectId ? null : current));
      });
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp, { once: true });

    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [dragState, onUpdateProjectDates]);

  const beginDrag = (event: ReactPointerEvent<HTMLElement>, row: ProjectRangeItem, mode: DragMode) => {
    if (!visualBounds) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    suppressOpenUntilRef.current = Date.now() + 900;

    const trackElement = event.currentTarget.closest("[data-timeline-track]") as HTMLElement | null;
    if (!trackElement) {
      return;
    }

    const rect = trackElement.getBoundingClientRect();
    const totalDays = Math.max(1, differenceInCalendarDays(visualBounds.end, visualBounds.start) + 1);

    setDragState({
      projectId: row.project.id,
      mode,
      pointerStartX: event.clientX,
      originStart: row.start,
      originEnd: row.end,
      previewStart: row.start,
      previewEnd: row.end,
      dayDelta: 0,
      totalDays,
      trackWidth: Math.max(1, rect.width),
    });
  };

  const openTaskDialog = (responsible: SellerName) => {
    setTaskEditing(null);
    setTaskDialogResponsible(responsible);
    setTaskDialogOpen(true);
  };

  const openTaskEditor = (task: PipelineTeamTask) => {
    setTaskEditing(task);
    setTaskDialogResponsible(task.responsible);
    setTaskDialogOpen(true);
  };

  if (projects.length === 0 && tasks.length === 0) {
    return (
      <div className="rounded-xl border border-border/60 bg-card/40 p-8 text-center text-sm text-muted-foreground">
        No hay proyectos ni tareas para el timeline.
      </div>
    );
  }

  if (!globalStart || !globalEnd || !visualBounds) {
    return (
      <div className="rounded-xl border border-border/60 bg-card/40 p-8 text-center text-sm text-muted-foreground">
        Faltan fechas de inicio/fin para dibujar el timeline.
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={120}>
      <section className="space-y-4 rounded-xl border border-border/60 bg-card/40 p-4 sm:p-5">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-base font-semibold tracking-tight">Timeline de trabajo</h3>
            <p className="text-xs text-muted-foreground">
              {format(globalStart, "dd MMM yyyy", { locale: es })} - {format(globalEnd, "dd MMM yyyy", { locale: es })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-primary" />
              Proyectos
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-400" />
              Tareas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              Hoy
            </span>
            {unmatchedProjects.length > 0 ? (
              <Badge variant="outline">{unmatchedProjects.length} sin responsable visible</Badge>
            ) : null}
            {savingProjectId ? <Badge variant="outline">Guardando fechas...</Badge> : null}
          </div>
        </header>

        <div
          className={cn(
            "relative isolate overflow-auto rounded-xl border border-border/60 bg-background/40",
            TIMELINE_SCROLLBAR,
          )}
        >
          <div className="relative min-w-[1480px]">
            <div className={cn("grid border-b border-border/60 bg-background/70", GRID_LAYOUT)}>
              <div className="sticky left-0 z-30 border-r border-border/60 bg-[#060a2e] px-4 py-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Trabajo / Responsable
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Cada integrante mantiene un solo carril y los bloques se apilan dentro de ese espacio.
                </p>
              </div>

              <div className="relative h-16 border-l border-border/40">
                {monthSegments.map((segment) => (
                  <div
                    key={segment.key}
                    className={cn(
                      "absolute inset-y-0 border-r border-border/40",
                      segment.muted ? "bg-background/5" : "bg-background/20",
                    )}
                    style={{ left: `${segment.left}%`, width: `${segment.width}%` }}
                  />
                ))}

                {dayMarkers.map((marker) => (
                  <div
                    key={`header-day-${marker.key}`}
                    className="absolute inset-y-0 w-px"
                    style={{
                      left: `${marker.left}%`,
                      borderLeft: marker.isWeekStart
                        ? "1px dashed rgba(167,139,250,0.58)"
                        : "1px dashed rgba(167,139,250,0.28)",
                    }}
                  >
                    <span className="absolute left-1/2 top-1 -translate-x-1/2 text-[9px] font-medium leading-none text-muted-foreground/85">
                      {marker.dayNumber}
                    </span>
                  </div>
                ))}

                {todayPercent !== null ? (
                  <>
                    <div
                      className="pointer-events-none absolute inset-y-0 z-20 border-l border-amber-400/90"
                      style={{ left: `${todayPercent}%` }}
                    />
                    <span
                      className="pointer-events-none absolute bottom-1 z-20 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-medium text-amber-200"
                      style={{ left: `${Math.min(96, todayPercent + 0.5)}%` }}
                    >
                      Hoy
                    </span>
                  </>
                ) : null}
              </div>
            </div>

            {grouped.map((group) => {
              const groupHeight = Math.max(
                GROUP_MIN_HEIGHT,
                STACK_TOP_PADDING * 2 + group.laneCount * STACK_LANE_HEIGHT,
              );

              return (
                <div key={group.developer} className="relative overflow-hidden border-b border-border/50 last:border-b-0">
                  <div className={cn("grid w-full", GRID_LAYOUT)} style={{ minHeight: `${groupHeight}px` }}>
                    <div
                      className="sticky left-0 z-20 flex h-full flex-col justify-start overflow-hidden border-r border-border/50 bg-[#060a2e] px-4 py-3"
                      style={{ minHeight: `${groupHeight}px` }}
                    >
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <SellerBadge
                          name={group.developer}
                          className="min-w-0 flex-1"
                          nameClassName="truncate text-sm"
                        />

                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="h-6 whitespace-nowrap px-2 text-[11px]">
                            {formatGroupCount(group.projectCount, group.taskCount)}
                          </Badge>
                          {group.canCreateTask ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="h-7 border-border/60 bg-background/40 px-2.5 text-[11px]"
                              onClick={(event) => {
                                event.stopPropagation();
                                openTaskDialog(group.developer as SellerName);
                              }}
                            >
                              <Plus className="mr-1 h-3.5 w-3.5" />
                              Tarea
                            </Button>
                          ) : null}
                        </div>
                      </div>

                      {group.summaryEntries.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Sin proyectos ni tareas todavia.</p>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="rounded-lg border border-border/35 bg-background/15 px-2.5 py-2">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground/80">
                                  {group.showingLatestSummary ? "Ultima actividad" : "Activas hoy"}
                                </p>
                                <Badge variant="outline" className="h-5 px-1.5 text-[10px]">
                                  {group.summaryEntries.length}
                                </Badge>
                              </div>

                              <div className="mt-2 flex flex-wrap gap-1.5">
                                {group.summaryEntries.slice(0, 2).map((summaryEntry) => {
                                  const chipLabel =
                                    summaryEntry.kind === "project"
                                      ? summaryEntry.project.estadoProduccion
                                      : summaryEntry.task.projectId
                                        ? summaryEntry.task.title
                                        : `${summaryEntry.task.title} · General`;

                                  return (
                                    <span
                                      key={`summary-chip-${group.developer}-${summaryEntry.kind === "project" ? summaryEntry.project.id : summaryEntry.task.id}`}
                                      className="inline-flex max-w-[180px] items-center rounded-full border border-border/45 bg-background/30 px-2 py-1 text-[10px] font-medium text-foreground/90"
                                    >
                                      <span className="truncate">{chipLabel}</span>
                                    </span>
                                  );
                                })}

                                {group.summaryEntries.length > 2 ? (
                                  <span className="inline-flex items-center rounded-full border border-border/35 bg-background/20 px-2 py-1 text-[10px] text-muted-foreground">
                                    +{group.summaryEntries.length - 2} mas
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent
                            side="right"
                            align="start"
                            className="max-w-[360px] border-border/60 bg-[#060a2e] text-[11px] text-white shadow-xl"
                          >
                            <div className="space-y-2">
                              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/70">
                                {group.showingLatestSummary ? "Ultima actividad" : "Activas hoy"}
                              </p>

                              {group.summaryEntries.map((summaryEntry) => {
                                const linkedSummaryProject =
                                  summaryEntry.kind === "task" && summaryEntry.task.projectId
                                    ? projectById.get(summaryEntry.task.projectId)
                                    : null;
                                const summaryProject =
                                  summaryEntry.kind === "project" ? summaryEntry.project : linkedSummaryProject;
                                const summaryRangeLabel = getEntryRangeLabel(summaryEntry.start, summaryEntry.end);

                                return (
                                  <div
                                    key={`summary-${group.developer}-${summaryEntry.kind === "project" ? summaryEntry.project.id : summaryEntry.task.id}`}
                                    className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2"
                                  >
                                    <div className="flex min-w-0 items-start justify-between gap-2">
                                      <div className="min-w-0 space-y-1">
                                        <div className="flex min-w-0 items-center gap-2 text-[11px] text-white/85">
                                          {summaryEntry.kind === "project" ? (
                                            <ProjectStageBadge
                                              state={summaryEntry.project.estadoProduccion}
                                              className="h-5 max-w-[190px] shrink-0 border-white/15 bg-white/[0.06] px-2 py-0 text-[10px]"
                                              iconClassName="gap-[2px]"
                                            />
                                          ) : (
                                            <Badge
                                              variant="outline"
                                              className="h-5 shrink-0 border-white/15 bg-white/[0.06] px-2 py-0 text-[10px] text-white/85"
                                            >
                                              Tarea
                                            </Badge>
                                          )}
                                          <span className="truncate font-medium text-white">
                                            {summaryEntry.kind === "project"
                                              ? summaryEntry.project.cliente
                                              : summaryEntry.task.title}
                                          </span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2 text-[10px] text-white/70">
                                          <span>{summaryRangeLabel}</span>
                                          <span className="truncate">
                                            {summaryEntry.kind === "project"
                                              ? "Proyecto activo"
                                              : linkedSummaryProject?.cliente ?? "General"}
                                          </span>
                                        </div>
                                      </div>

                                      {summaryProject ? (
                                        <ProjectLinkIcons
                                          lovableUrl={summaryProject.lovableUrl}
                                          githubUrl={summaryProject.githubUrl}
                                          className="shrink-0"
                                          buttonClassName="h-6 w-6 border-white/15 bg-white/5 text-white hover:bg-white/10"
                                        />
                                      ) : null}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </div>

                    <div
                      className="relative z-0 overflow-hidden border-l border-border/30"
                      data-timeline-track
                      style={{ minHeight: `${groupHeight}px` }}
                    >
                      <div className="pointer-events-none absolute inset-y-0 left-0 z-30 w-3 bg-gradient-to-r from-[#060a2e]/90 to-transparent" />
                      <div className="pointer-events-none absolute inset-y-0 right-0 z-30 w-3 bg-gradient-to-l from-[#060a2e]/90 to-transparent" />

                      {dayMarkers.map((marker) => (
                        <div
                          key={`row-${group.developer}-${marker.key}`}
                          className="absolute inset-y-0 w-px"
                          style={{
                            left: `${marker.left}%`,
                            borderLeft: marker.isWeekStart
                              ? "1px dashed rgba(167,139,250,0.4)"
                              : "1px dashed rgba(167,139,250,0.2)",
                          }}
                        />
                      ))}

                      {todayPercent !== null ? (
                        <div
                          className="pointer-events-none absolute inset-y-0 z-20 border-l border-amber-400/80"
                          style={{ left: `${todayPercent}%` }}
                        />
                      ) : null}

                      {group.stackedEntries.length === 0 ? (
                        <div className="flex h-full items-center justify-center text-sm text-muted-foreground/70">
                          Sin bloques en este carril.
                        </div>
                      ) : (
                        <>
                          {group.stackedEntries.map(({ entry, lane }) => {
                          const activeDrag =
                            entry.kind === "project" && dragState?.projectId === entry.project.id ? dragState : null;
                          const effectiveStart = activeDrag ? activeDrag.previewStart : entry.start;
                          const effectiveEnd = activeDrag ? activeDrag.previewEnd : entry.end;
                          const linkedProject =
                            entry.kind === "task" && entry.task.projectId ? projectById.get(entry.task.projectId) : null;
                          const barStart = clampPercent(percentAtDateEdge(visualBounds.start, visualBounds.end, effectiveStart));
                          const rawBarEnd = clampPercent(
                            percentAtDateEdge(visualBounds.start, visualBounds.end, addDays(effectiveEnd, 1)),
                          );
                          const minVisibleSpan = barStart < 99.4 ? 0.6 : 0;
                          const barEnd = Math.max(rawBarEnd, Math.min(100, barStart + minVisibleSpan));
                          const barRight = Math.max(0, 100 - barEnd);
                          const barSpan = Math.max(0, barEnd - barStart);
                          const durationDays = Math.max(1, differenceInCalendarDays(effectiveEnd, effectiveStart) + 1);
                          const rangeDateLabel = getEntryRangeLabel(effectiveStart, effectiveEnd);
                          const barTop =
                            STACK_TOP_PADDING +
                            lane * STACK_LANE_HEIGHT +
                            Math.max(0, (STACK_LANE_HEIGHT - STACK_BAR_HEIGHT) / 2);

                          if (barSpan <= 0) {
                            return null;
                          }

                            return (
                            <Tooltip key={entry.kind === "project" ? entry.project.id : entry.task.id}>
                              <TooltipTrigger asChild>
                                <div
                                  role="button"
                                  tabIndex={0}
                                  className={cn(
                                    "absolute z-10 h-8 overflow-hidden rounded-full border shadow-[0_4px_14px_rgba(71,85,255,0.26)]",
                                    entry.kind === "project"
                                      ? barToneByState(entry.project.estadoProduccion)
                                      : taskBarTone(Boolean(linkedProject)),
                                    entry.kind === "project" && activeDrag ? "ring-2 ring-valhora-light-purple/55" : "",
                                    entry.kind === "project"
                                      ? dragState?.projectId === entry.project.id
                                        ? "cursor-grabbing"
                                        : "cursor-grab"
                                      : "cursor-pointer",
                                  )}
                                  style={{
                                    top: `${barTop}px`,
                                    left: `${barStart}%`,
                                    right: `${barRight}%`,
                                    clipPath: "inset(0 0 0 0 round 9999px)",
                                  }}
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    if (entry.kind === "project") {
                                      if (dragState || Date.now() < suppressOpenUntilRef.current) {
                                        return;
                                      }
                                      onOpenProject(entry.project);
                                      return;
                                    }

                                    openTaskEditor(entry.task);
                                  }}
                                  onKeyDown={(event) => {
                                    if (event.key !== "Enter" && event.key !== " ") {
                                      return;
                                    }

                                    event.preventDefault();
                                    if (entry.kind === "project") {
                                      onOpenProject(entry.project);
                                      return;
                                    }

                                    openTaskEditor(entry.task);
                                  }}
                                  onPointerDown={
                                    entry.kind === "project" ? (event) => beginDrag(event, entry, "move") : undefined
                                  }
                                >
                                  {entry.kind === "project" ? (
                                    <>
                                      <button
                                        type="button"
                                        aria-label="Ajustar fecha de inicio"
                                        className="absolute inset-y-0 left-0 z-20 w-3 cursor-ew-resize bg-transparent p-0"
                                        onClick={(event) => event.stopPropagation()}
                                        onPointerDown={(event) => beginDrag(event, entry, "start")}
                                      />
                                      <button
                                        type="button"
                                        aria-label="Ajustar fecha de entrega"
                                        className="absolute inset-y-0 right-0 z-20 w-3 cursor-ew-resize bg-transparent p-0"
                                        onClick={(event) => event.stopPropagation()}
                                        onPointerDown={(event) => beginDrag(event, entry, "end")}
                                      />
                                    </>
                                  ) : null}

                                  <span className="absolute left-3 top-1/2 max-w-[calc(100%-4.5rem)] -translate-y-1/2 truncate text-xs font-semibold text-white/95">
                                    {entry.kind === "project" ? entry.project.cliente : entry.task.title}
                                  </span>
                                  <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/20 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                    {durationDays}d
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent
                                side="top"
                                className="max-w-[280px] border-border/60 bg-[#060a2e] text-[11px] text-white shadow-xl"
                              >
                                {entry.kind === "project" ? (
                                  <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="space-y-1">
                                        <p className="font-semibold text-white">{entry.project.cliente}</p>
                                        <p className="text-white/80">{entry.project.estadoProduccion}</p>
                                        <p className="text-white/65">{rangeDateLabel}</p>
                                      </div>
                                      <ProjectLinkIcons
                                        lovableUrl={entry.project.lovableUrl}
                                        githubUrl={entry.project.githubUrl}
                                        className="shrink-0"
                                        buttonClassName="h-7 w-7 border-white/15 bg-white/5 text-white hover:bg-white/10"
                                      />
                                    </div>
                                  </div>
                                ) : (
                                  <div className="space-y-2">
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="space-y-1">
                                        <p className="font-semibold text-white">{entry.task.title}</p>
                                        <p className="text-white/80">
                                          {linkedProject ? `Proyecto: ${linkedProject.cliente}` : "Tarea general"}
                                        </p>
                                        <p className="text-white/65">{rangeDateLabel}</p>
                                      </div>
                                      {linkedProject ? (
                                        <ProjectLinkIcons
                                          lovableUrl={linkedProject.lovableUrl}
                                          githubUrl={linkedProject.githubUrl}
                                          className="shrink-0"
                                          buttonClassName="h-7 w-7 border-white/15 bg-white/5 text-white hover:bg-white/10"
                                        />
                                      ) : null}
                                    </div>
                                  </div>
                                )}
                              </TooltipContent>
                            </Tooltip>
                          );
                          })}

                          {group.overflowBars.map((overflowBar) => {
                            const barStart = clampPercent(
                              percentAtDateEdge(visualBounds.start, visualBounds.end, overflowBar.start),
                            );
                            const rawBarEnd = clampPercent(
                              percentAtDateEdge(visualBounds.start, visualBounds.end, addDays(overflowBar.end, 1)),
                            );
                            const minVisibleSpan = barStart < 99.4 ? 0.6 : 0;
                            const barEnd = Math.max(rawBarEnd, Math.min(100, barStart + minVisibleSpan));
                            const barRight = Math.max(0, 100 - barEnd);
                            const barSpan = Math.max(0, barEnd - barStart);
                            const rangeDateLabel = getEntryRangeLabel(overflowBar.start, overflowBar.end);
                            const overflowLaneIndex = Math.max(0, group.laneCount - 1);
                            const barTop =
                              STACK_TOP_PADDING +
                              overflowLaneIndex * STACK_LANE_HEIGHT +
                              Math.max(0, (STACK_LANE_HEIGHT - STACK_BAR_HEIGHT) / 2);

                            if (barSpan <= 0) {
                              return null;
                            }

                            return (
                              <Tooltip key={`overflow-${group.developer}-${overflowBar.key}`}>
                                <TooltipTrigger asChild>
                                  <div
                                    className="absolute z-10 h-8 overflow-hidden rounded-full border border-white/15 bg-white/[0.08] shadow-[0_4px_14px_rgba(20,24,62,0.28)]"
                                    style={{
                                      top: `${barTop}px`,
                                      left: `${barStart}%`,
                                      right: `${barRight}%`,
                                      clipPath: "inset(0 0 0 0 round 9999px)",
                                    }}
                                  >
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 truncate text-xs font-semibold text-white/90">
                                      +{overflowBar.entries.length} bloque{overflowBar.entries.length === 1 ? "" : "s"}
                                    </span>
                                    <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/20 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                      {rangeDateLabel}
                                    </span>
                                  </div>
                                </TooltipTrigger>
                                <TooltipContent
                                  side="top"
                                  className="max-w-[320px] border-border/60 bg-[#060a2e] text-[11px] text-white shadow-xl"
                                >
                                  <div className="space-y-2">
                                    <p className="font-semibold text-white">
                                      {overflowBar.entries.length} bloques agrupados
                                    </p>
                                    <p className="text-white/70">{rangeDateLabel}</p>
                                    <div className="space-y-1.5">
                                      {overflowBar.entries.slice(0, 6).map((overflowEntry) => (
                                        <div
                                          key={`overflow-item-${overflowEntry.kind === "project" ? overflowEntry.project.id : overflowEntry.task.id}`}
                                          className="truncate text-white/85"
                                        >
                                          {overflowEntry.kind === "project"
                                            ? `${overflowEntry.project.cliente} · ${overflowEntry.project.estadoProduccion}`
                                            : overflowEntry.task.title}
                                        </div>
                                      ))}
                                      {overflowBar.entries.length > 6 ? (
                                        <div className="text-white/60">
                                          +{overflowBar.entries.length - 6} mas
                                        </div>
                                      ) : null}
                                    </div>
                                  </div>
                                </TooltipContent>
                              </Tooltip>
                            );
                          })}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <TimelineTaskDialog
        open={taskDialogOpen}
        defaultResponsible={taskDialogResponsible}
        projects={projects}
        taskToEdit={taskEditing}
        onDelete={
          taskEditing
            ? async () => {
                await onDeleteTask(taskEditing.id);
                setTaskDialogOpen(false);
                setTaskEditing(null);
              }
            : undefined
        }
        onOpenChange={(open) => {
          setTaskDialogOpen(open);
          if (!open) {
            setTaskEditing(null);
          }
        }}
        onSubmit={async (payload) => {
          if (taskEditing) {
            await onUpdateTask(taskEditing.id, payload);
          } else {
            await onCreateTask(payload);
          }
          setTaskDialogOpen(false);
          setTaskEditing(null);
        }}
      />
    </TooltipProvider>
  );
}
