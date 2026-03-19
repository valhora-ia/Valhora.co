import { useMemo, useState } from "react";
import { CalendarClock, CircleDollarSign, GripVertical } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "../_lib/format";
import {
  PROJECT_DEVELOPER_OPTIONS,
  PipelineProject,
  ProjectDeveloper,
} from "../_lib/types";
import { ProjectStageBadge } from "./ProjectStageBadge";
import { ProjectLinkIcons } from "./ProjectLinkIcons";
import { SellerBadge } from "./SellerBadge";

interface ProjectKanbanViewProps {
  projects: PipelineProject[];
  onOpenProject: (project: PipelineProject) => void;
  onAssignProject: (projectId: string, developer: ProjectDeveloper | "") => Promise<void>;
}

type DeveloperColumn = ProjectDeveloper | "";

interface PendingAssign {
  projectId: string;
  fromDeveloper: DeveloperColumn;
  toDeveloper: DeveloperColumn;
}

const COLUMNS: Array<{ key: DeveloperColumn; label: string }> = [
  { key: "Santiago Navarrete", label: "Santiago Navarrete" },
  { key: "Juan Leon", label: "Juan Leon" },
  { key: "Juan Leon + Santiago Navarrete", label: "Juan + Santiago" },
  { key: "", label: "Sin asignar" },
];
const POPUP_SURFACE_CLASS =
  "border-valhora-light-purple/24 bg-[linear-gradient(150deg,rgba(10,16,50,0.97)_0%,rgba(8,13,39,0.98)_100%)] text-foreground shadow-[0_24px_56px_rgba(4,7,28,0.62),inset_0_1px_0_rgba(255,255,255,0.05)]";

function columnLabel(column: { key: DeveloperColumn; label: string }) {
  if (!column.key) {
    return <span className="block max-w-full truncate text-sm font-semibold">Sin asignar</span>;
  }

  return (
    <SellerBadge
      name={column.key}
      className="max-w-full"
      avatarClassName="h-7 w-7"
      nameClassName="truncate text-sm sm:text-base"
    />
  );
}

export function ProjectKanbanView({
  projects,
  onOpenProject,
  onAssignProject,
}: ProjectKanbanViewProps) {
  const [dragProjectId, setDragProjectId] = useState<string | null>(null);
  const [pendingAssign, setPendingAssign] = useState<PendingAssign | null>(null);

  const grouped = useMemo(() => {
    return COLUMNS.map((column) => {
      const rows = projects.filter(
        (project) => (project.desarrolladorAsignado || "") === column.key,
      );
      const totalPendiente = rows.reduce(
        (acc, row) => acc + Math.max(0, row.leadSaldoPendiente ?? 0),
        0,
      );

      return {
        ...column,
        rows,
        totalPendiente,
      };
    });
  }, [projects]);

  const pendingProject = useMemo(() => {
    if (!pendingAssign) {
      return null;
    }

    return projects.find((project) => project.id === pendingAssign.projectId) ?? null;
  }, [pendingAssign, projects]);

  const onDrop = (nextDeveloper: DeveloperColumn) => {
    if (!dragProjectId) {
      return;
    }

    const project = projects.find((row) => row.id === dragProjectId);
    setDragProjectId(null);

    if (!project) {
      return;
    }

    const currentDeveloper = (project.desarrolladorAsignado || "") as DeveloperColumn;
    if (currentDeveloper === nextDeveloper) {
      return;
    }

    setPendingAssign({
      projectId: project.id,
      fromDeveloper: currentDeveloper,
      toDeveloper: nextDeveloper,
    });
  };

  const confirmAssign = async () => {
    if (!pendingAssign || !pendingProject) {
      setPendingAssign(null);
      return;
    }

    const { projectId, toDeveloper } = pendingAssign;
    setPendingAssign(null);
    await onAssignProject(projectId, toDeveloper);
  };

  return (
    <>
      <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-4">
        {grouped.map((column) => (
          <section
            key={column.label}
            className="rounded-xl border border-valhora-light-purple/18 bg-[linear-gradient(145deg,rgba(11,17,49,0.84)_0%,rgba(8,13,39,0.92)_100%)] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => onDrop(column.key)}
            aria-label={`Columna ${column.label}`}
          >
            <div className="mb-3 space-y-2 rounded-lg border border-border/50 bg-background/35 p-2.5">
              <div className="min-w-0">{columnLabel(column)}</div>
              <div className="grid grid-cols-2 items-center gap-2 text-xs">
                <p className="truncate text-muted-foreground">{column.rows.length} proyectos</p>
                <p className="truncate text-right font-medium text-foreground">
                  Pendiente: {formatCurrency(column.totalPendiente)}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {column.rows.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border/70 p-3 text-xs text-muted-foreground">
                  Arrastra un proyecto aqui.
                </div>
              ) : (
                column.rows.map((project) => (
                  <article
                    key={project.id}
                    draggable
                    onDragStart={() => setDragProjectId(project.id)}
                    onDragEnd={() => setDragProjectId(null)}
                    onClick={() => onOpenProject(project)}
                    className="group cursor-pointer rounded-lg border border-valhora-light-purple/18 bg-[linear-gradient(145deg,rgba(9,14,43,0.92)_0%,rgba(7,11,35,0.96)_100%)] p-3.5 transition hover:border-primary/35 hover:bg-background/70"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        onOpenProject(project);
                      }
                    }}
                  >
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <p className="min-w-0 break-words pr-1 text-sm font-semibold leading-tight">{project.cliente}</p>
                      <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                    </div>

                    <div className="space-y-1 text-xs text-muted-foreground">
                      <p className="flex items-start gap-1">
                        <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span className="min-w-0 leading-snug">Entrega: {formatDate(project.fechaEntregaEstimada)}</span>
                      </p>
                      <p className="flex items-start gap-1">
                        <CircleDollarSign className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span className="min-w-0 leading-snug">Pagado: {formatCurrency(project.leadMontoPagado ?? 0)}</span>
                      </p>
                      <p className="leading-snug text-destructive">Saldo: {formatCurrency(project.leadSaldoPendiente)}</p>
                    </div>

                    <div className="mt-3 rounded-md border border-primary/25 bg-primary/10 p-2.5">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Estado producción
                      </p>
                      <ProjectStageBadge
                        state={project.estadoProduccion}
                        layout="stacked"
                        className="w-full"
                        textClassName="text-sm"
                        iconClassName="w-full max-w-[220px]"
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <ProjectLinkIcons
                        lovableUrl={project.lovableUrl}
                        githubUrl={project.githubUrl}
                        className="shrink-0"
                        buttonClassName="h-6 w-6"
                      />
                      <Badge variant={project.pagoFinalRecibido ? "default" : "outline"} className="shrink-0 text-[11px]">
                        {project.pagoFinalRecibido ? "Final OK" : "Pendiente"}
                      </Badge>
                    </div>
                  </article>
                ))
              )}
            </div>
          </section>
        ))}
      </div>

      <AlertDialog open={Boolean(pendingAssign)} onOpenChange={(open) => !open && setPendingAssign(null)}>
        <AlertDialogContent className={`max-w-xl ${POPUP_SURFACE_CLASS}`}>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar cambio de encargado</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground/90">
              {pendingProject
                ? `Mover ${pendingProject.cliente} de "${pendingAssign?.fromDeveloper || "Sin asignar"}" a "${pendingAssign?.toDeveloper || "Sin asignar"}".`
                : "Confirma para actualizar el encargado del proyecto."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-valhora-light-purple/25 bg-[#111844]/72 hover:bg-[#1a2459]/78">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void confirmAssign()}
              className="bg-[linear-gradient(135deg,rgba(159,122,227,0.8)_0%,rgba(95,116,201,0.78)_100%)] shadow-[0_8px_20px_rgba(85,95,172,0.32)] hover:brightness-105"
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
