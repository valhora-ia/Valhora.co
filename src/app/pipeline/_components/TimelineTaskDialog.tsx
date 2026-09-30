import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SellerBadge } from "./SellerBadge";
import { SELLER_OPTIONS, type SellerName } from "../_lib/sellers";
import type { PipelineProject, PipelineTeamTask, PipelineTeamTaskInsertInput } from "../_lib/types";
import { teamTaskInsertSchema } from "../_lib/validation";

const POPUP_SURFACE_CLASS =
  "border-valhora-light-purple/24 bg-[linear-gradient(150deg,rgba(10,16,50,0.97)_0%,rgba(8,13,39,0.98)_100%)] text-foreground shadow-[0_20px_54px_rgba(4,7,28,0.62),inset_0_1px_0_rgba(255,255,255,0.05)]";
const POPUP_FIELD_CLASS =
  "border-valhora-light-purple/22 !bg-[#111844]/78 text-foreground placeholder:text-muted-foreground/85 hover:border-valhora-light-purple/36 focus-visible:border-valhora-light-purple/45 focus-visible:ring-valhora-light-purple/30 [color-scheme:dark]";
const POPUP_SELECT_CONTENT_CLASS =
  "border-valhora-light-purple/25 bg-[linear-gradient(160deg,rgba(10,16,48,0.98)_0%,rgba(8,13,37,0.98)_100%)] text-foreground";

interface TimelineTaskDialogProps {
  open: boolean;
  defaultResponsible: SellerName;
  projects: PipelineProject[];
  taskToEdit?: PipelineTeamTask | null;
  isSubmitting?: boolean;
  onDelete?: (() => Promise<unknown>) | undefined;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: PipelineTeamTaskInsertInput) => Promise<unknown>;
}

interface TaskDraft {
  title: string;
  responsible: SellerName;
  startDate: string;
  endDate: string;
  projectId: string;
}

function getTodayDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildInitialDraft(responsible: SellerName): TaskDraft {
  const today = getTodayDate();

  return {
    title: "",
    responsible,
    startDate: today,
    endDate: today,
    projectId: "none",
  };
}

function buildDraftFromTask(task: PipelineTeamTask): TaskDraft {
  return {
    title: task.title,
    responsible: task.responsible,
    startDate: task.startDate,
    endDate: task.endDate,
    projectId: task.projectId ?? "none",
  };
}

export function TimelineTaskDialog({
  open,
  defaultResponsible,
  projects,
  taskToEdit = null,
  isSubmitting = false,
  onDelete,
  onOpenChange,
  onSubmit,
}: TimelineTaskDialogProps) {
  const [draft, setDraft] = useState<TaskDraft>(() =>
    taskToEdit ? buildDraftFromTask(taskToEdit) : buildInitialDraft(defaultResponsible),
  );
  const [error, setError] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(taskToEdit ? buildDraftFromTask(taskToEdit) : buildInitialDraft(defaultResponsible));
      setError("");
      setSubmitting(false);
    }
  }, [defaultResponsible, open, taskToEdit]);

  const projectOptions = projects
    .slice()
    .sort((a, b) => a.cliente.localeCompare(b.cliente))
    .map((project) => ({
      id: project.id,
      label: project.cliente,
    }));

  const handleSubmit = async () => {
    const parsed = teamTaskInsertSchema.safeParse({
      title: draft.title,
      responsible: draft.responsible,
      startDate: draft.startDate,
      endDate: draft.endDate,
      projectId: draft.projectId === "none" ? null : draft.projectId,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos de la tarea.");
      return;
    }

    try {
      setError("");
      setSubmitting(true);
      await onSubmit(parsed.data as PipelineTeamTaskInsertInput);
      onOpenChange(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo guardar la tarea.");
    } finally {
      setSubmitting(false);
    }
  };

  const isBusy = isSubmitting || submitting;
  const isEditing = Boolean(taskToEdit);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`w-[95vw] max-w-xl p-0 ${POPUP_SURFACE_CLASS}`}>
        <div className="space-y-5 px-5 py-5 sm:px-6">
          <DialogHeader className="space-y-2">
            <DialogTitle className="font-michroma text-base tracking-wide">
              {isEditing ? "Editar tarea del timeline" : "Nueva tarea del timeline"}
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground/90">
              {isEditing
                ? "Ajusta responsable, fechas o proyecto vinculado sin salir del timeline."
                : "Crea una tarea simple para cualquier integrante y vinculala a un proyecto solo si hace falta."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="timeline-task-title">Tarea</Label>
              <Input
                id="timeline-task-title"
                value={draft.title}
                onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))}
                placeholder="Ej. Ajustar feedback del home"
                className={POPUP_FIELD_CLASS}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="timeline-task-responsible">Responsable</Label>
              <Select
                value={draft.responsible}
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, responsible: value as SellerName }))
                }
              >
                <SelectTrigger id="timeline-task-responsible" className={POPUP_FIELD_CLASS}>
                  <SellerBadge name={draft.responsible} />
                </SelectTrigger>
                <SelectContent className={POPUP_SELECT_CONTENT_CLASS}>
                  {SELLER_OPTIONS.map((seller) => (
                    <SelectItem key={seller} value={seller}>
                      <SellerBadge name={seller} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="timeline-task-project">Proyecto vinculado</Label>
              <Select
                value={draft.projectId}
                onValueChange={(value) => setDraft((current) => ({ ...current, projectId: value }))}
              >
                <SelectTrigger id="timeline-task-project" className={POPUP_FIELD_CLASS}>
                  <SelectValue placeholder="Sin proyecto" />
                </SelectTrigger>
                <SelectContent className={POPUP_SELECT_CONTENT_CLASS}>
                  <SelectItem value="none">Sin proyecto</SelectItem>
                  {projectOptions.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="timeline-task-start">Inicio</Label>
              <Input
                id="timeline-task-start"
                type="date"
                value={draft.startDate}
                onChange={(event) => setDraft((current) => ({ ...current, startDate: event.target.value }))}
                className={POPUP_FIELD_CLASS}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="timeline-task-end">Fin</Label>
              <Input
                id="timeline-task-end"
                type="date"
                value={draft.endDate}
                onChange={(event) => setDraft((current) => ({ ...current, endDate: event.target.value }))}
                className={POPUP_FIELD_CLASS}
              />
            </div>
          </div>

          {error ? <p className="text-sm text-rose-300">{error}</p> : null}

          <DialogFooter className="flex flex-col gap-2 border-t border-valhora-light-purple/22 pt-4 sm:flex-row sm:justify-end">
            {isEditing && onDelete ? (
              <Button
                type="button"
                variant="destructive"
                onClick={() => void onDelete()}
                disabled={isBusy}
                className="sm:mr-auto"
              >
                Eliminar tarea
              </Button>
            ) : null}
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isBusy}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={isBusy}
              className="bg-gradient-to-r from-primary to-secondary text-primary-foreground"
            >
              {isBusy ? "Guardando..." : isEditing ? "Guardar cambios" : "Crear tarea"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
