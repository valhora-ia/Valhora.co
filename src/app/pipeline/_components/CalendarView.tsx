import { useMemo, useState } from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { es } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PipelineLead, PipelinePostDelivery, PipelineProject, PipelineTab } from "../_lib/types";
import { ProjectLinkIcons } from "./ProjectLinkIcons";

interface CalendarViewProps {
  tab: PipelineTab;
  leads: PipelineLead[];
  projects: PipelineProject[];
  postDelivery: PipelinePostDelivery[];
  onOpenLead: (lead: PipelineLead) => void;
  onOpenProject: (project: PipelineProject) => void;
  onOpenPostDelivery: (post: PipelinePostDelivery) => void;
}

type CalendarMode = "month" | "week";

interface CalendarEvent {
  id: string;
  title: string;
  subtitle?: string;
  date: Date;
  tab: PipelineTab;
  payload: PipelineLead | PipelineProject | PipelinePostDelivery;
}

const CALENDAR_SCROLLBAR =
  "overflow-x-auto pb-1 [scrollbar-width:thin] [scrollbar-color:hsl(var(--valhora-purple))_#04072A] [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-[#04072A] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[linear-gradient(90deg,hsl(var(--valhora-purple)),hsl(var(--valhora-blue)))]";

function buildEvents(
  tab: PipelineTab,
  leads: PipelineLead[],
  projects: PipelineProject[],
  postDelivery: PipelinePostDelivery[],
): CalendarEvent[] {
  if (tab === "comercial") {
    return leads
      .filter((lead) => Boolean(lead.fechasClave))
      .map((lead) => ({
        id: lead.id,
        title: lead.nombreNegocio,
        subtitle: lead.proximaAccion ?? "Sin acción",
        date: new Date(lead.fechasClave as string),
        tab,
        payload: lead,
      }))
      .filter((event) => !Number.isNaN(event.date.getTime()));
  }

  if (tab === "proyectos") {
    return projects
      .filter((project) => Boolean(project.fechaEntregaEstimada))
      .map((project) => ({
        id: project.id,
        title: project.cliente,
        date: new Date(project.fechaEntregaEstimada as string),
        tab,
        payload: project,
      }))
      .filter((event) => !Number.isNaN(event.date.getTime()));
  }

  return postDelivery
    .filter((item) => Boolean(item.fechaFollowUp))
    .map((item) => ({
      id: item.id,
      title: item.cliente,
      date: new Date(item.fechaFollowUp as string),
      tab,
      payload: item,
    }))
    .filter((event) => !Number.isNaN(event.date.getTime()));
}

export function CalendarView({
  tab,
  leads,
  projects,
  postDelivery,
  onOpenLead,
  onOpenProject,
  onOpenPostDelivery,
}: CalendarViewProps) {
  const [mode, setMode] = useState<CalendarMode>("month");
  const [anchorDate, setAnchorDate] = useState<Date>(new Date());

  const events = useMemo(
    () => buildEvents(tab, leads, projects, postDelivery),
    [tab, leads, projects, postDelivery],
  );

  const start = mode === "month" ? startOfWeek(startOfMonth(anchorDate), { weekStartsOn: 1 }) : startOfWeek(anchorDate, { weekStartsOn: 1 });
  const end =
    mode === "month"
      ? endOfWeek(endOfMonth(anchorDate), { weekStartsOn: 1 })
      : addDays(start, 6);

  const days: Date[] = [];
  let pointer = start;
  while (pointer <= end) {
    days.push(pointer);
    pointer = addDays(pointer, 1);
  }

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of events) {
      const key = format(event.date, "yyyy-MM-dd");
      const current = map.get(key) ?? [];
      current.push(event);
      map.set(key, current);
    }

    return map;
  }, [events]);

  const openEvent = (event: CalendarEvent) => {
    if (event.tab === "comercial") {
      onOpenLead(event.payload as PipelineLead);
      return;
    }

    if (event.tab === "proyectos") {
      onOpenProject(event.payload as PipelineProject);
      return;
    }

    onOpenPostDelivery(event.payload as PipelinePostDelivery);
  };

  return (
    <section className="rounded-xl border border-border/60 bg-card/40 p-3 sm:p-4">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setAnchorDate((current) => (mode === "month" ? subMonths(current, 1) : addDays(current, -7)))}
            aria-label="Mes anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setAnchorDate((current) => (mode === "month" ? addMonths(current, 1) : addDays(current, 7)))}
            aria-label="Mes siguiente"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h3 className="ml-2 text-sm font-semibold capitalize">{format(anchorDate, "MMMM yyyy", { locale: es })}</h3>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-border/60 bg-background/50 p-1">
          <Button
            size="sm"
            variant={mode === "month" ? "default" : "outline"}
            onClick={() => setMode("month")}
            className="h-8"
          >
            Mensual
          </Button>
          <Button
            size="sm"
            variant={mode === "week" ? "default" : "outline"}
            onClick={() => setMode("week")}
            className="h-8"
          >
            Semanal
          </Button>
        </div>
      </header>

      <div className={CALENDAR_SCROLLBAR}>
        <div className="min-w-[980px]">
          <div className="grid grid-cols-7 gap-2 text-center text-xs uppercase tracking-wide text-muted-foreground">
            {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => (
              <div key={day} className="py-1">
                {day}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-2">
            {days.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const dayEvents = eventsByDay.get(key) ?? [];

              return (
                <div
                  key={key}
                  className={`min-h-[124px] rounded-lg border p-2 ${
                    isSameMonth(day, anchorDate) || mode === "week"
                      ? "border-border/60 bg-background/50"
                      : "border-border/30 bg-background/20"
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className={`text-xs ${isSameDay(day, new Date()) ? "font-semibold text-primary" : "text-muted-foreground"}`}>
                      {format(day, "d")}
                    </span>
                    {dayEvents.length > 0 ? (
                      <Badge variant="outline" className="px-1 py-0 text-[10px]">
                        {dayEvents.length}
                      </Badge>
                    ) : null}
                  </div>

                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((event) => {
                      if (event.tab === "proyectos") {
                        const project = event.payload as PipelineProject;
                        return (
                          <div
                            key={event.id}
                            className="flex items-center gap-1 rounded-md bg-primary/15 px-1.5 py-1 transition hover:bg-primary/25"
                          >
                            <button
                              type="button"
                              className="min-w-0 flex-1 truncate text-left text-[11px] text-foreground"
                              onClick={() => openEvent(event)}
                            >
                              {event.title}
                            </button>
                            <ProjectLinkIcons
                              lovableUrl={project.lovableUrl}
                              githubUrl={project.githubUrl}
                              className="shrink-0"
                              buttonClassName="h-5 w-5"
                            />
                          </div>
                        );
                      }

                      return (
                        <button
                          key={event.id}
                          type="button"
                          className="w-full rounded-md bg-primary/15 px-2 py-1 text-left transition hover:bg-primary/25"
                          onClick={() => openEvent(event)}
                        >
                          <span className="block truncate text-[11px] font-medium text-foreground">
                            {event.title}
                          </span>
                          {event.tab === "comercial" ? (
                            <span className="block truncate text-[10px] text-muted-foreground">
                              {event.subtitle ?? "Sin acción"}
                            </span>
                          ) : null}
                        </button>
                      );
                    })}
                    {dayEvents.length > 3 ? (
                      <p className="text-[11px] text-muted-foreground">+{dayEvents.length - 3} más</p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

