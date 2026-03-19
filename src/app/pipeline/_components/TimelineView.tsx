import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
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
import { cn } from "@/lib/utils";
import { PipelineProject } from "../_lib/types";
import { ProjectStageBadge } from "./ProjectStageBadge";
import { ProjectLinkIcons } from "./ProjectLinkIcons";
import { SellerBadge } from "./SellerBadge";

interface TimelineViewProps {
  projects: PipelineProject[];
  onOpenProject: (project: PipelineProject) => void;
  onUpdateProjectDates: (projectId: string, payload: { fechaInicio: string; fechaEntregaEstimada: string }) => Promise<void>;
}

interface RangeItem {
  project: PipelineProject;
  start: Date;
  end: Date;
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

function getProjectRange(project: PipelineProject): RangeItem | null {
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
    project,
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

export function TimelineView({ projects, onOpenProject, onUpdateProjectDates }: TimelineViewProps) {
  const [dragState, setDragState] = useState<TimelineDragState | null>(null);
  const [savingProjectId, setSavingProjectId] = useState<string | null>(null);
  const suppressOpenUntilRef = useRef(0);

  const ranges = useMemo(() => {
    return projects
      .map(getProjectRange)
      .filter(Boolean)
      .sort((a, b) => {
        const startDiff = a!.start.getTime() - b!.start.getTime();
        if (startDiff !== 0) {
          return startDiff;
        }

        return a!.end.getTime() - b!.end.getTime();
      }) as RangeItem[];
  }, [projects]);

  const grouped = useMemo(() => {
    const map = new Map<string, RangeItem[]>();

    for (const row of ranges) {
      const key = row.project.desarrolladorAsignado || "Sin asignar";
      const rows = map.get(key) ?? [];
      rows.push(row);
      map.set(key, rows);
    }

    return Array.from(map.entries()).sort(([a], [b]) => {
      if (a === "Sin asignar") {
        return 1;
      }

      if (b === "Sin asignar") {
        return -1;
      }

      return a.localeCompare(b);
    });
  }, [ranges]);

  const globalStart = useMemo(() => {
    if (ranges.length === 0) {
      return null;
    }

    return min(ranges.map((item) => item.start));
  }, [ranges]);

  const globalEnd = useMemo(() => {
    if (ranges.length === 0) {
      return null;
    }

    return max(ranges.map((item) => item.end));
  }, [ranges]);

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

  const beginDrag = (event: ReactPointerEvent<HTMLElement>, row: RangeItem, mode: DragMode) => {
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

  if (projects.length === 0) {
    return (
      <div className="rounded-xl border border-border/60 bg-card/40 p-8 text-center text-sm text-muted-foreground">
        No hay proyectos para timeline.
      </div>
    );
  }

  if (!globalStart || !globalEnd || !visualBounds) {
    return (
      <div className="rounded-xl border border-border/60 bg-card/40 p-8 text-center text-sm text-muted-foreground">
        Faltan fechas de inicio/entrega para dibujar el timeline.
      </div>
    );
  }

  return (
    <section className="space-y-4 rounded-xl border border-border/60 bg-card/40 p-4 sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="text-base font-semibold tracking-tight">Timeline de proyectos</h3>
          <p className="text-xs text-muted-foreground">
            {format(globalStart, "dd MMM yyyy", { locale: es })} - {format(globalEnd, "dd MMM yyyy", { locale: es })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-primary" />
            Duracion
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Hoy
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-border" />
            Día
          </span>
          {savingProjectId ? <Badge variant="outline">Guardando fechas...</Badge> : null}
        </div>
      </header>

      <div className={cn("overflow-auto rounded-xl border border-border/60 bg-background/40", TIMELINE_SCROLLBAR)}>
        <div className="min-w-[1480px]">
          <div className={cn("grid border-b border-border/60 bg-background/70", GRID_LAYOUT)}>
            <div className="sticky left-0 z-50 border-r border-border/60 bg-[#060a2e] px-4 py-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Proyecto / Responsable
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Arrastra la barra para mover fechas o usa los extremos para expandir.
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

          {grouped.map(([developer, rows]) => (
            <div key={developer} className="border-b border-border/50 last:border-b-0">
              {rows.map((row, rowIndex) => {
                const activeDrag = dragState?.projectId === row.project.id ? dragState : null;
                const effectiveStart = activeDrag ? activeDrag.previewStart : row.start;
                const effectiveEnd = activeDrag ? activeDrag.previewEnd : row.end;

                const barStart = clampPercent(percentAtDateEdge(visualBounds.start, visualBounds.end, effectiveStart));
                const rawBarEnd = clampPercent(
                  percentAtDateEdge(visualBounds.start, visualBounds.end, addDays(effectiveEnd, 1)),
                );
                const minVisibleSpan = barStart < 99.4 ? 0.6 : 0;
                const barEnd = Math.max(rawBarEnd, Math.min(100, barStart + minVisibleSpan));
                const barRight = Math.max(0, 100 - barEnd);
                const barSpan = Math.max(0, barEnd - barStart);
                const durationDays = Math.max(1, differenceInCalendarDays(effectiveEnd, effectiveStart) + 1);
                const startDateLabel = format(effectiveStart, "dd/MM");
                const endDateLabel = format(effectiveEnd, "dd/MM");
                const rangeDateLabel =
                  startDateLabel === endDateLabel ? startDateLabel : `${startDateLabel} - ${endDateLabel}`;

                return (
                  <div
                    key={row.project.id}
                    role="button"
                    tabIndex={0}
                    className={cn(
                      "group grid w-full border-t border-border/45 text-left transition-colors hover:bg-background/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 first:border-t-0",
                      GRID_LAYOUT,
                    )}
                    onClick={() => {
                      if (dragState || Date.now() < suppressOpenUntilRef.current) {
                        return;
                      }
                      onOpenProject(row.project);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onOpenProject(row.project);
                      }
                    }}
                  >
                    <div className="sticky left-0 z-40 flex min-h-[96px] flex-col justify-center border-r border-border/50 bg-[#060a2e] px-4 py-2.5 transition-colors group-hover:bg-[#060a2e]">
                      {rowIndex === 0 ? (
                        <div className="mb-1.5 flex items-center justify-between gap-3">
                          {developer === "Sin asignar" ? (
                            <span className="text-sm font-medium text-foreground">Sin asignar</span>
                          ) : (
                            <SellerBadge
                              name={developer}
                              className="min-w-0 flex-1"
                              nameClassName="truncate text-sm"
                            />
                          )}

                          <Badge variant="outline" className="h-6 shrink-0 whitespace-nowrap px-2 text-[11px]">
                            {rows.length} proyecto{rows.length === 1 ? "" : "s"}
                          </Badge>
                        </div>
                      ) : null}

                      <p className="truncate text-sm font-medium">{row.project.cliente}</p>
                      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                        <div className="flex min-w-0 items-center gap-2">
                          <ProjectStageBadge
                            state={row.project.estadoProduccion}
                            className="h-5 min-w-0 max-w-[220px] px-2 py-0.5 text-[10px]"
                            iconClassName="gap-[2px]"
                          />
                          <span className="max-w-[96px] truncate">{rangeDateLabel}</span>
                        </div>
                        <ProjectLinkIcons
                          lovableUrl={row.project.lovableUrl}
                          githubUrl={row.project.githubUrl}
                          className="shrink-0"
                          buttonClassName="h-6 w-6"
                        />
                      </div>
                    </div>

                    <div className="relative z-0 min-h-[96px] overflow-hidden border-l border-border/30" data-timeline-track>
                      <div className="pointer-events-none absolute inset-y-0 left-0 z-30 w-3 bg-gradient-to-r from-[#060a2e]/90 to-transparent" />
                      <div className="pointer-events-none absolute inset-y-0 right-0 z-30 w-3 bg-gradient-to-l from-[#060a2e]/90 to-transparent" />
                      {dayMarkers.map((marker) => (
                        <div
                          key={`row-${row.project.id}-day-${marker.key}`}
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

                      {barSpan > 0 ? (
                        <div
                          className={cn(
                            "absolute top-1/2 z-10 h-8 -translate-y-1/2 overflow-hidden rounded-full border shadow-[0_4px_14px_rgba(71,85,255,0.26)]",
                            barToneByState(row.project.estadoProduccion),
                            activeDrag ? "ring-2 ring-valhora-light-purple/55" : "",
                            dragState?.projectId === row.project.id ? "cursor-grabbing" : "cursor-grab",
                          )}
                          style={{
                            left: `${barStart}%`,
                            right: `${barRight}%`,
                            clipPath: "inset(0 0 0 0 round 9999px)",
                          }}
                          onClick={(event) => event.stopPropagation()}
                          onPointerDown={(event) => beginDrag(event, row, "move")}
                        >
                          <button
                            type="button"
                            aria-label="Ajustar fecha de inicio"
                            className="absolute inset-y-0 left-0 z-20 w-3 cursor-ew-resize bg-transparent p-0"
                            onClick={(event) => event.stopPropagation()}
                            onPointerDown={(event) => beginDrag(event, row, "start")}
                          />
                          <button
                            type="button"
                            aria-label="Ajustar fecha de entrega"
                            className="absolute inset-y-0 right-0 z-20 w-3 cursor-ew-resize bg-transparent p-0"
                            onClick={(event) => event.stopPropagation()}
                            onPointerDown={(event) => beginDrag(event, row, "end")}
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/20 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            {durationDays}d
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
