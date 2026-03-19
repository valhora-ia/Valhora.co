import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, History, Save, Trash2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fetchActivity } from "../_server/actions";
import { formatCurrency, formatDate, safeDateInput } from "../_lib/format";
import {
  CONTACT_METHOD_OPTIONS,
  NEXT_ACTION_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  PIPELINE_STATES,
  probabilityLevelToNumber,
  probabilityNumberToLevel,
  PROBABILITY_LEVEL_OPTIONS,
  type ProbabilityLevel,
  PROJECT_DEVELOPER_OPTIONS,
  PROJECT_STATES,
  PipelineLead,
  PipelinePostDelivery,
  PipelineProject,
  ProjectUpdateInput,
  isProjectDeveloper,
} from "../_lib/types";
import { isSellerName, SELLER_OPTIONS } from "../_lib/sellers";
import { sanitizePlainText } from "../_lib/validation";
import { ProjectStageIcon } from "./ProjectStageBadge";
import { SellerBadge } from "./SellerBadge";

export type DrawerEntity =
  | { type: "lead"; data: PipelineLead }
  | { type: "project"; data: PipelineProject }
  | { type: "post_delivery"; data: PipelinePostDelivery }
  | null;

interface DetailsDrawerProps {
  entity: DrawerEntity;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaveLead: (leadId: string, payload: Partial<PipelineLead>) => Promise<void>;
  onSaveProject: (projectId: string, payload: ProjectUpdateInput) => Promise<void>;
  onSavePostDelivery: (postId: string, payload: Partial<PipelinePostDelivery>) => Promise<void>;
  onDeleteLead: (leadId: string) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
  onDeletePostDelivery: (postDeliveryId: string) => Promise<void>;
  isSaving: boolean;
}

const DEFAULT_PHONE_PREFIX = "+57";
const PHONE_EXTENSION_OPTIONS = [
  "+57",
  "+1",
  "+52",
  "+54",
  "+56",
  "+51",
  "+58",
  "+593",
  "+591",
  "+595",
  "+507",
  "+506",
  "+502",
  "+503",
  "+34",
  "+44",
  "+49",
  "+33",
  "+39",
];
const DATE_PICKER_ICON_CLASS =
  "pipeline-date-input";
const POPUP_SURFACE_CLASS =
  "border-valhora-light-purple/24 bg-[linear-gradient(150deg,rgba(10,16,50,0.97)_0%,rgba(8,13,39,0.98)_100%)] text-foreground shadow-[0_24px_56px_rgba(4,7,28,0.62),inset_0_1px_0_rgba(255,255,255,0.05)]";
const POPUP_SELECT_CONTENT_CLASS =
  "border-valhora-light-purple/25 bg-[linear-gradient(160deg,rgba(10,16,48,0.98)_0%,rgba(8,13,37,0.98)_100%)] text-foreground";

function leadChecklist(state: PipelineLead["estado"]): Array<{ label: string; done: boolean }> {
  const order = PIPELINE_STATES;
  const index = order.indexOf(state);

  return [
    { label: "Contacto", done: index >= order.indexOf("Contacto") },
    { label: "Demo", done: index >= order.indexOf("Demo") },
    { label: "Brief + Cotizador", done: index >= order.indexOf("Brief + Cotizador Enviado") },
    { label: "MVP", done: index >= order.indexOf("MVP") },
    {
      label: "Cierre",
      done: index >= order.indexOf("Cerrado Ganado") || index >= order.indexOf("Cerrado Perdido"),
    },
  ];
}

function isClosedLeadState(state: PipelineLead["estado"] | undefined): boolean {
  return state === "Cerrado Ganado" || state === "Cerrado Perdido";
}

function setIfChanged<T, K extends keyof T>(patch: Partial<T>, current: T, draft: Partial<T>, key: K) {
  if (draft[key] !== current[key]) {
    patch[key] = draft[key] as T[K];
  }
}

function compareLeadDraft(current: PipelineLead, draft: Partial<PipelineLead>): Partial<PipelineLead> {
  const patch: Partial<PipelineLead> = {};
  const keys: Array<keyof PipelineLead> = [
    "nombreNegocio",
    "contacto",
    "telefono",
    "email",
    "instagram",
    "ciudad",
    "pais",
    "vendedor",
    "fuenteLead",
    "ticketEstimado",
    "ticketFinal",
    "metodoPago",
    "montoPagado",
    "fechasClave",
    "ultimoContacto",
    "proximaAccion",
    "probabilidad",
    "estado",
    "notes",
  ];

  for (const key of keys) {
    setIfChanged(patch, current, draft, key);
  }

  return patch;
}

function compareProjectDraft(current: PipelineProject, draft: Partial<PipelineProject>): ProjectUpdateInput {
  const patch: ProjectUpdateInput = {};
  const keys: Array<keyof ProjectUpdateInput> = [
    "cliente",
    "pais",
    "desarrolladorAsignado",
    "fechaInicio",
    "fechaEntregaEstimada",
    "estadoProduccion",
    "lovableUrl",
    "githubUrl",
  ];

  for (const key of keys) {
    if (draft[key] !== undefined && draft[key] !== current[key as keyof PipelineProject]) {
      patch[key] = draft[key] as ProjectUpdateInput[typeof key];
    }
  }

  return patch;
}

function comparePostDraft(
  current: PipelinePostDelivery,
  draft: Partial<PipelinePostDelivery>,
): Partial<PipelinePostDelivery> {
  const patch: Partial<PipelinePostDelivery> = {};
  const keys: Array<keyof PipelinePostDelivery> = [
    "cliente",
    "fechaEntrega",
    "fechaFollowUp",
    "resultado",
    "ofrecioMantenimiento",
    "aceptoMantenimiento",
  ];

  for (const key of keys) {
    setIfChanged(patch, current, draft, key);
  }

  return patch;
}

function parseOptionalNumber(value: string): number | null {
  const normalized = value.trim();
  if (!normalized) {
    return null;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function numberValue(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value);
}

function parsePhoneParts(value: string | null | undefined): { extension: string; number: string } {
  const normalized = sanitizePlainText(value ?? "", 40);
  if (!normalized) {
    return { extension: DEFAULT_PHONE_PREFIX, number: "" };
  }

  const match = normalized.match(/^(\+\d{1,4})\s*(.*)$/);
  if (!match) {
    return { extension: DEFAULT_PHONE_PREFIX, number: normalized };
  }

  const extension = PHONE_EXTENSION_OPTIONS.includes(match[1]) ? match[1] : DEFAULT_PHONE_PREFIX;
  const number = sanitizePlainText(match[2] ?? "", 30);
  return { extension, number };
}

function buildPhoneValue(extension: string, number: string): string {
  const selected = PHONE_EXTENSION_OPTIONS.includes(extension) ? extension : DEFAULT_PHONE_PREFIX;
  const normalizedNumber = sanitizePlainText(number, 30);
  return normalizedNumber ? `${selected} ${normalizedNumber}` : selected;
}

function getMutationErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
}

export function DetailsDrawer({
  entity,
  open,
  onOpenChange,
  onSaveLead,
  onSaveProject,
  onSavePostDelivery,
  onDeleteLead,
  onDeleteProject,
  onDeletePostDelivery,
  isSaving,
}: DetailsDrawerProps) {
  const [leadDraft, setLeadDraft] = useState<Partial<PipelineLead>>({});
  const [projectDraft, setProjectDraft] = useState<Partial<PipelineProject>>({});
  const [projectAbonoDraft, setProjectAbonoDraft] = useState<string>("");
  const [postDraft, setPostDraft] = useState<Partial<PipelinePostDelivery>>({});
  const [phoneExtension, setPhoneExtension] = useState<string>(DEFAULT_PHONE_PREFIX);
  const [phoneNumber, setPhoneNumber] = useState<string>("");
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!entity) {
      setLeadDraft({});
      setProjectDraft({});
      setProjectAbonoDraft("");
      setPostDraft({});
      setPhoneExtension(DEFAULT_PHONE_PREFIX);
      setPhoneNumber("");
      setConfirmDeleteOpen(false);
      setSaveError(null);
      return;
    }

    if (entity.type === "lead") {
      const parts = parsePhoneParts(entity.data.telefono);
      setLeadDraft({ ...entity.data });
      setPhoneExtension(parts.extension);
      setPhoneNumber(parts.number);
    }

    if (entity.type === "project") {
      setProjectDraft({ ...entity.data });
      setProjectAbonoDraft("");
    }

    if (entity.type === "post_delivery") {
      setPostDraft({ ...entity.data });
    }

    setSaveError(null);
  }, [entity]);

  const activityQuery = useQuery({
    queryKey: ["pipeline", "activity", entity?.type, entity?.data.id],
    queryFn: () => fetchActivity(entity!.type, entity!.data.id),
    enabled: Boolean(entity?.data.id) && open,
    staleTime: 1000 * 60,
  });

  const checklist = useMemo(() => {
    if (!entity || entity.type !== "lead") {
      return [];
    }

    return leadChecklist((leadDraft.estado as PipelineLead["estado"]) ?? entity.data.estado);
  }, [entity, leadDraft.estado]);

  const leadMontoPagadoPreview =
    entity && entity.type === "lead"
      ? Math.max(
          0,
          Number.isFinite(Number(leadDraft.montoPagado))
            ? Number(leadDraft.montoPagado)
            : Number(entity.data.montoPagado ?? 0),
        )
      : 0;
  const leadTicketFinalPreview =
    entity && entity.type === "lead"
      ? leadDraft.ticketFinal !== undefined
        ? (leadDraft.ticketFinal ?? null)
        : entity.data.ticketFinal
      : null;
  const leadPagoInicialAutomatico = leadMontoPagadoPreview > 0;
  const leadPagoFinalAutomatico =
    typeof leadTicketFinalPreview === "number" &&
    leadTicketFinalPreview > 0 &&
    leadMontoPagadoPreview >= leadTicketFinalPreview;

  const projectTicketFinalPreview =
    entity && entity.type === "project"
      ? Number.isFinite(Number(entity.data.leadTicketFinal))
        ? Number(entity.data.leadTicketFinal)
        : null
      : null;
  const projectMontoPagadoPreview =
    entity && entity.type === "project"
      ? Number.isFinite(Number(entity.data.leadMontoPagado))
        ? Number(entity.data.leadMontoPagado)
        : 0
      : 0;
  const projectSaldoPendientePreview =
    entity && entity.type === "project"
      ? typeof projectTicketFinalPreview === "number"
        ? Math.max(projectTicketFinalPreview - projectMontoPagadoPreview, 0)
        : null
      : null;
  const currentProjectState =
    entity && entity.type === "project"
      ? (String(
          projectDraft.estadoProduccion ?? entity.data.estadoProduccion,
        ) as PipelineProject["estadoProduccion"])
      : PROJECT_STATES[0];

  const handleSave = async () => {
    if (!entity) {
      return;
    }

    if (entity.type === "lead") {
      setSaveError(null);
      const patch = compareLeadDraft(entity.data, leadDraft);
      if (Object.keys(patch).length === 0) {
        onOpenChange(false);
        return;
      }

      const resultingEstado = (patch.estado as PipelineLead["estado"]) ?? entity.data.estado;
      const resultingTicketFinal =
        patch.ticketFinal !== undefined ? (patch.ticketFinal ?? null) : entity.data.ticketFinal;
      const resultingMontoPagado =
        patch.montoPagado !== undefined ? Math.max(0, Number(patch.montoPagado ?? 0)) : entity.data.montoPagado;
      const isTransitioningToWon =
        entity.data.estado !== "Cerrado Ganado" && resultingEstado === "Cerrado Ganado";
      const isEditingTicketFinalWhileWon =
        patch.ticketFinal !== undefined &&
        (entity.data.estado === "Cerrado Ganado" || resultingEstado === "Cerrado Ganado");

      if ((isTransitioningToWon || isEditingTicketFinalWhileWon) && (!resultingTicketFinal || resultingTicketFinal <= 0)) {
        setSaveError("Para cerrar como ganado debes definir Ticket final mayor a 0.");
        return;
      }

      if (resultingEstado === "MVP" && resultingMontoPagado <= 0) {
        setSaveError("Para pasar a MVP debes registrar un adelanto mayor a 0.");
        return;
      }

      try {
        await onSaveLead(entity.data.id, patch);
        onOpenChange(false);
      } catch (error) {
        setSaveError(getMutationErrorMessage(error, "No se pudo guardar cambios del lead."));
      }
      return;
    }

    if (entity.type === "project") {
      setSaveError(null);
      const patch = compareProjectDraft(entity.data, projectDraft);
      const parsedAbono = parseOptionalNumber(projectAbonoDraft);
      if (parsedAbono !== null && parsedAbono > 0) {
        patch.abonoMonto = parsedAbono;
      }

      if (Object.keys(patch).length === 0) {
        onOpenChange(false);
        return;
      }

      try {
        await onSaveProject(entity.data.id, patch);
        onOpenChange(false);
      } catch (error) {
        setSaveError(getMutationErrorMessage(error, "No se pudo guardar cambios del proyecto."));
      }
      return;
    }

    setSaveError(null);
    const patch = comparePostDraft(entity.data, postDraft);
    if (Object.keys(patch).length === 0) {
      onOpenChange(false);
      return;
    }

    try {
      await onSavePostDelivery(entity.data.id, patch);
      onOpenChange(false);
    } catch (error) {
      setSaveError(getMutationErrorMessage(error, "No se pudo guardar cambios post-entrega."));
    }
  };

  const handleDelete = async () => {
    if (!entity) {
      return;
    }
    setConfirmDeleteOpen(false);
    setSaveError(null);

    try {
      if (entity.type === "lead") {
        await onDeleteLead(entity.data.id);
        onOpenChange(false);
        return;
      }

      if (entity.type === "project") {
        await onDeleteProject(entity.data.id);
        onOpenChange(false);
        return;
      }

      await onDeletePostDelivery(entity.data.id);
      onOpenChange(false);
    } catch (error) {
      setSaveError(getMutationErrorMessage(error, "No se pudo eliminar el registro."));
    }
  };

  const entityLabel = !entity
    ? ""
    : entity.type === "lead"
      ? `el lead ${entity.data.nombreNegocio}`
      : entity.type === "project"
        ? `el proyecto ${entity.data.cliente}`
        : `el registro de ${entity.data.cliente}`;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className={`w-[96vw] max-h-[92vh] max-w-6xl overflow-hidden p-0 ${POPUP_SURFACE_CLASS}`}>
          {!entity ? null : (
            <>
              <DialogHeader className="border-b border-valhora-light-purple/22 px-6 py-4">
                <DialogTitle className="max-w-full truncate">
                  {entity.type === "lead"
                    ? entity.data.nombreNegocio
                    : entity.type === "project"
                      ? entity.data.cliente
                      : entity.data.cliente}
                </DialogTitle>
                <DialogDescription className="break-words">
                  {entity.type === "lead"
                    ? "Edición completa de oportunidad comercial"
                    : entity.type === "project"
                      ? "Edición completa de proyecto activo"
                      : "Edición completa de seguimiento post-entrega"}
                </DialogDescription>
              </DialogHeader>

            <div className="grid max-h-[72vh] gap-6 overflow-x-hidden overflow-y-auto px-6 py-5 lg:grid-cols-[2fr_1fr] [&_input]:border-valhora-light-purple/22 [&_input]:bg-[#111844]/78 [&_input]:text-foreground [&_input]:placeholder:text-muted-foreground/85 [&_input]:hover:border-valhora-light-purple/36 [&_input]:focus-visible:border-valhora-light-purple/45 [&_input]:focus-visible:ring-valhora-light-purple/30 [&_textarea]:border-valhora-light-purple/22 [&_textarea]:bg-[#111844]/78 [&_textarea]:text-foreground [&_textarea]:placeholder:text-muted-foreground/85 [&_textarea]:hover:border-valhora-light-purple/36 [&_textarea]:focus-visible:border-valhora-light-purple/45 [&_textarea]:focus-visible:ring-valhora-light-purple/30 [&_[role=combobox]]:border-valhora-light-purple/22 [&_[role=combobox]]:bg-[#111844]/78 [&_[role=combobox]]:text-foreground [&_[role=combobox]]:hover:border-valhora-light-purple/36 [&_[role=combobox]]:focus-visible:border-valhora-light-purple/45 [&_[role=combobox]]:focus-visible:ring-valhora-light-purple/30">
              <div className="space-y-6">
                {entity.type === "lead" ? (
                  <>
                    <section className="space-y-3 rounded-lg border border-valhora-light-purple/22 bg-[#0f173f]/72 p-4">
                      <h4 className="text-sm font-medium">Datos del negocio y contacto</h4>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5 sm:col-span-2">
                          <Label htmlFor="lead-nombre">Nombre negocio</Label>
                          <Input
                            id="lead-nombre"
                            value={String(leadDraft.nombreNegocio ?? "")}
                            onChange={(event) =>
                              setLeadDraft((current) => ({
                                ...current,
                                nombreNegocio: sanitizePlainText(event.target.value, 140),
                              }))
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Método de contacto</Label>
                          <Select
                            value={String(leadDraft.contacto ?? "") || "none"}
                            onValueChange={(value) =>
                              setLeadDraft((current) => ({
                                ...current,
                                contacto: value === "none" ? "" : (value as PipelineLead["contacto"]),
                              }))
                            }
                          >
                            <SelectTrigger id="lead-contacto">
                              <SelectValue placeholder="Selecciona método" />
                            </SelectTrigger>
                            <SelectContent className={POPUP_SELECT_CONTENT_CLASS}>
                              <SelectItem value="none">Sin definir</SelectItem>
                              {CONTACT_METHOD_OPTIONS.map((option) => (
                                <SelectItem key={option} value={option}>
                                  {option}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="lead-phone">Teléfono</Label>
                          <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2">
                            <Select
                              value={phoneExtension}
                              onValueChange={(value) => {
                                setPhoneExtension(value);
                                setLeadDraft((current) => ({
                                  ...current,
                                  telefono: buildPhoneValue(value, phoneNumber),
                                }));
                              }}
                            >
                              <SelectTrigger id="lead-phone-extension">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className={POPUP_SELECT_CONTENT_CLASS}>
                                {PHONE_EXTENSION_OPTIONS.map((extension) => (
                                  <SelectItem key={extension} value={extension}>
                                    {extension}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Input
                              id="lead-phone"
                              value={phoneNumber}
                              placeholder="3001234567"
                              onChange={(event) => {
                                const next = sanitizePlainText(event.target.value, 30);
                                setPhoneNumber(next);
                                setLeadDraft((current) => ({
                                  ...current,
                                  telefono: buildPhoneValue(phoneExtension, next),
                                }));
                              }}
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="lead-email">Email</Label>
                          <Input
                            id="lead-email"
                            value={String(leadDraft.email ?? "")}
                            onChange={(event) =>
                              setLeadDraft((current) => ({ ...current, email: sanitizePlainText(event.target.value, 160) }))
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="lead-instagram">Instagram</Label>
                          <Input
                            id="lead-instagram"
                            value={String(leadDraft.instagram ?? "")}
                            onChange={(event) =>
                              setLeadDraft((current) => ({ ...current, instagram: sanitizePlainText(event.target.value, 120) }))
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="lead-ciudad">Ciudad</Label>
                          <Input
                            id="lead-ciudad"
                            value={String(leadDraft.ciudad ?? "")}
                            onChange={(event) =>
                              setLeadDraft((current) => ({ ...current, ciudad: sanitizePlainText(event.target.value, 120) }))
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="lead-pais">País</Label>
                          <Input
                            id="lead-pais"
                            value={String(leadDraft.pais ?? "")}
                            onChange={(event) =>
                              setLeadDraft((current) => ({ ...current, pais: sanitizePlainText(event.target.value, 120) }))
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Vendedor</Label>
                          <Select
                            value={
                              isSellerName(String(leadDraft.vendedor ?? ""))
                                ? String(leadDraft.vendedor)
                                : "none"
                            }
                            onValueChange={(value) =>
                              setLeadDraft((current) => ({
                                ...current,
                                vendedor: value === "none" ? undefined : value,
                              }))
                            }
                          >
                            <SelectTrigger id="lead-vendedor">
                              <SelectValue placeholder="Selecciona vendedor" />
                            </SelectTrigger>
                            <SelectContent className={POPUP_SELECT_CONTENT_CLASS}>
                              <SelectItem value="none">Sin asignar</SelectItem>
                              {SELLER_OPTIONS.map((seller) => (
                                <SelectItem key={seller} value={seller}>
                                  <SellerBadge name={seller} />
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="lead-fuente">Fuente del lead</Label>
                          <Input
                            id="lead-fuente"
                            value={String(leadDraft.fuenteLead ?? "")}
                            onChange={(event) =>
                              setLeadDraft((current) => ({ ...current, fuenteLead: sanitizePlainText(event.target.value, 120) }))
                            }
                          />
                        </div>
                      </div>
                    </section>

                    <section className="space-y-3 rounded-lg border border-valhora-light-purple/22 bg-[#0f173f]/72 p-4">
                      <h4 className="text-sm font-medium">Estado, fechas y negociación</h4>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label>Estado</Label>
                          <Select
                            value={String(leadDraft.estado ?? entity.data.estado)}
                            onValueChange={(value) =>
                              setLeadDraft((current) => ({
                                ...current,
                                estado: value as PipelineLead["estado"],
                              }))
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className={POPUP_SELECT_CONTENT_CLASS}>
                              {PIPELINE_STATES.map((state) => (
                                <SelectItem key={state} value={state}>
                                  {state}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label>Próxima acción</Label>
                          <Select
                            value={String(leadDraft.proximaAccion ?? "none")}
                            onValueChange={(value) =>
                              setLeadDraft((current) => ({
                                ...current,
                                proximaAccion: value === "none" ? null : (value as PipelineLead["proximaAccion"]),
                              }))
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecciona" />
                            </SelectTrigger>
                            <SelectContent className={POPUP_SELECT_CONTENT_CLASS}>
                              <SelectItem value="none">Sin acción</SelectItem>
                              {NEXT_ACTION_OPTIONS.map((action) => (
                                <SelectItem key={action} value={action}>
                                  {action}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="lead-fecha">Fecha clave</Label>
                          <Input
                            id="lead-fecha"
                            type="date"
                            value={safeDateInput(leadDraft.fechasClave as string | null)}
                            onChange={(event) =>
                              setLeadDraft((current) => ({
                                ...current,
                                fechasClave: event.target.value || null,
                              }))
                            }
                            className={DATE_PICKER_ICON_CLASS}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="lead-ultimo-contacto">Último contacto</Label>
                          <Input
                            id="lead-ultimo-contacto"
                            type="date"
                            value={safeDateInput(leadDraft.ultimoContacto as string | null)}
                            onChange={(event) =>
                              setLeadDraft((current) => ({
                                ...current,
                                ultimoContacto: event.target.value || null,
                              }))
                            }
                            className={DATE_PICKER_ICON_CLASS}
                          />
                        </div>
                        {!isClosedLeadState((leadDraft.estado as PipelineLead["estado"]) ?? entity.data.estado) ? (
                          <div className="space-y-1.5">
                            <Label>Probabilidad</Label>
                            <Select
                              value={
                                probabilityNumberToLevel(
                                  Number(leadDraft.probabilidad ?? entity.data.probabilidad),
                                ) ?? "none"
                              }
                              onValueChange={(value) =>
                                setLeadDraft((current) => ({
                                  ...current,
                                  probabilidad:
                                    value === "none"
                                      ? entity.data.probabilidad
                                      : probabilityLevelToNumber(value as ProbabilityLevel),
                                }))
                              }
                            >
                              <SelectTrigger id="lead-probabilidad">
                                <SelectValue placeholder="Selecciona probabilidad" />
                              </SelectTrigger>
                              <SelectContent className={POPUP_SELECT_CONTENT_CLASS}>
                                <SelectItem value="none">Sin definir</SelectItem>
                                {PROBABILITY_LEVEL_OPTIONS.map((level) => (
                                  <SelectItem key={level} value={level}>
                                    {level}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        ) : null}
                      </div>
                    </section>

                    <section className="space-y-3 rounded-lg border border-valhora-light-purple/22 bg-[#0f173f]/72 p-4">
                      <h4 className="text-sm font-medium">Pagos</h4>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="lead-ticket">Ticket estimado (COP)</Label>
                          <Input
                            id="lead-ticket"
                            type="number"
                            min={0}
                            value={numberValue(leadDraft.ticketEstimado)}
                            onChange={(event) =>
                              setLeadDraft((current) => {
                                const nextTicketEstimado = parseOptionalNumber(event.target.value);
                                return {
                                  ...current,
                                  ticketEstimado: nextTicketEstimado,
                                  ticketFinal:
                                    typeof nextTicketEstimado === "number" && nextTicketEstimado > 0
                                      ? null
                                      : current.ticketFinal,
                                };
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="lead-ticket-final">Ticket final (COP)</Label>
                          <Input
                            id="lead-ticket-final"
                            type="number"
                            min={0}
                            value={numberValue(leadDraft.ticketFinal)}
                            onChange={(event) =>
                              setLeadDraft((current) => {
                                const nextTicketFinal = parseOptionalNumber(event.target.value);
                                return {
                                  ...current,
                                  ticketFinal: nextTicketFinal,
                                  ticketEstimado:
                                    typeof nextTicketFinal === "number" && nextTicketFinal > 0
                                      ? null
                                      : current.ticketEstimado,
                                };
                              })
                            }
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label>Método de pago</Label>
                          <Select
                            value={String(leadDraft.metodoPago ?? "") || "none"}
                            onValueChange={(value) =>
                              setLeadDraft((current) => ({
                                ...current,
                                metodoPago: value === "none" ? "" : (value as PipelineLead["metodoPago"]),
                              }))
                            }
                          >
                            <SelectTrigger id="lead-metodo-pago">
                              <SelectValue placeholder="Selecciona método" />
                            </SelectTrigger>
                            <SelectContent className={POPUP_SELECT_CONTENT_CLASS}>
                              <SelectItem value="none">Sin definir</SelectItem>
                              {PAYMENT_METHOD_OPTIONS.map((option) => (
                                <SelectItem key={option} value={option}>
                                  {option}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="lead-pagado">Monto pagado (COP)</Label>
                          <Input
                            id="lead-pagado"
                            type="number"
                            min={0}
                            value={numberValue(leadDraft.montoPagado)}
                            onChange={(event) =>
                              setLeadDraft((current) => ({
                                ...current,
                                montoPagado: Math.max(0, Number(event.target.value || 0)),
                              }))
                            }
                          />
                        </div>
                        <div className="space-y-2 rounded-md border border-valhora-light-purple/22 bg-[#101945]/74 px-3 py-2 sm:col-span-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium">Estado de cobro</p>
                            <div className="flex items-center gap-2">
                              <Badge variant={leadPagoInicialAutomatico ? "default" : "outline"}>
                                {leadPagoInicialAutomatico ? "Anticipo recibido" : "Sin pago"}
                              </Badge>
                              <Badge variant={leadPagoFinalAutomatico ? "default" : "outline"}>
                                {leadPagoFinalAutomatico ? "Pago final recibido" : "Pago final pendiente"}
                              </Badge>
                            </div>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Se calcula automáticamente desde Ticket final y Monto pagado.
                          </p>
                        </div>
                      </div>
                    </section>

                    <section className="space-y-3 rounded-lg border border-valhora-light-purple/22 bg-[#0f173f]/72 p-4">
                      <h4 className="text-sm font-medium">Notas</h4>
                      <Textarea
                        id="lead-notas"
                        value={String(leadDraft.notes ?? "")}
                        onChange={(event) =>
                          setLeadDraft((current) => ({ ...current, notes: sanitizePlainText(event.target.value, 2000) }))
                        }
                        placeholder="Notas internas del lead"
                      />
                    </section>
                  </>
                ) : null}

                {entity.type === "project" ? (
                  <section className="space-y-4 rounded-lg border border-valhora-light-purple/22 bg-[#0f173f]/72 p-4">
                    <h4 className="text-sm font-medium">Proyecto activo</h4>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>Cliente</Label>
                        <Input
                          value={String(projectDraft.cliente ?? "")}
                          onChange={(event) =>
                            setProjectDraft((current) => ({ ...current, cliente: sanitizePlainText(event.target.value, 140) }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>País</Label>
                        <Input
                          value={String(projectDraft.pais ?? "")}
                          onChange={(event) =>
                            setProjectDraft((current) => ({ ...current, pais: sanitizePlainText(event.target.value, 120) }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Desarrollador</Label>
                        <Select
                          value={
                            isProjectDeveloper(String(projectDraft.desarrolladorAsignado ?? ""))
                              ? String(projectDraft.desarrolladorAsignado)
                              : "none"
                          }
                          onValueChange={(value) =>
                            setProjectDraft((current) => ({
                              ...current,
                              desarrolladorAsignado:
                                value === "none"
                                  ? ""
                                  : (value as PipelineProject["desarrolladorAsignado"]),
                            }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecciona responsable" />
                          </SelectTrigger>
                          <SelectContent className={POPUP_SELECT_CONTENT_CLASS}>
                            <SelectItem value="none">Sin asignar</SelectItem>
                            {PROJECT_DEVELOPER_OPTIONS.map((developer) => (
                              <SelectItem key={developer} value={developer}>
                                <SellerBadge name={developer} />
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Estado producción</Label>
                        <Select
                          value={currentProjectState}
                          onValueChange={(value) =>
                            setProjectDraft((current) => ({
                              ...current,
                              estadoProduccion: value as PipelineProject["estadoProduccion"],
                            }))
                          }
                        >
                          <SelectTrigger>
                            <div className="flex min-w-0 items-center gap-2">
                              <ProjectStageIcon state={currentProjectState} />
                              <span className="truncate text-sm">{currentProjectState}</span>
                            </div>
                          </SelectTrigger>
                          <SelectContent className={POPUP_SELECT_CONTENT_CLASS}>
                            {PROJECT_STATES.map((state) => (
                              <SelectItem key={state} value={state}>
                                <span className="inline-flex items-center gap-2">
                                  <ProjectStageIcon state={state} />
                                  <span>{state}</span>
                                </span>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Fecha inicio</Label>
                        <Input
                          type="date"
                          value={safeDateInput(projectDraft.fechaInicio as string | null)}
                          onChange={(event) =>
                            setProjectDraft((current) => ({ ...current, fechaInicio: event.target.value || null }))
                          }
                          className={DATE_PICKER_ICON_CLASS}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Entrega estimada</Label>
                        <Input
                          type="date"
                          value={safeDateInput(projectDraft.fechaEntregaEstimada as string | null)}
                          onChange={(event) =>
                            setProjectDraft((current) => ({ ...current, fechaEntregaEstimada: event.target.value || null }))
                          }
                          className={DATE_PICKER_ICON_CLASS}
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor="project-lovable-url">Link Lovable</Label>
                        <Input
                          id="project-lovable-url"
                          placeholder="https://lovable.dev/projects/..."
                          value={String(projectDraft.lovableUrl ?? "")}
                          onChange={(event) =>
                            setProjectDraft((current) => ({
                              ...current,
                              lovableUrl: sanitizePlainText(event.target.value, 500),
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label htmlFor="project-github-url">Link GitHub</Label>
                        <Input
                          id="project-github-url"
                          placeholder="https://github.com/..."
                          value={String(projectDraft.githubUrl ?? "")}
                          onChange={(event) =>
                            setProjectDraft((current) => ({
                              ...current,
                              githubUrl: sanitizePlainText(event.target.value, 500),
                            }))
                          }
                        />
                      </div>
                      <div className="space-y-2 rounded-md border border-valhora-light-purple/22 bg-[#101945]/74 px-3 py-3 sm:col-span-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium">Cobros del proyecto</p>
                          <Badge variant={entity.data.pagoFinalRecibido ? "default" : "outline"} className="w-fit">
                            {entity.data.pagoFinalRecibido ? "Pago final recibido" : "Pago final pendiente"}
                          </Badge>
                        </div>
                        <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
                          <p>
                            <span className="font-medium text-foreground">Ticket final:</span>{" "}
                            {formatCurrency(projectTicketFinalPreview)}
                          </p>
                          <p>
                            <span className="font-medium text-foreground">Pagado:</span>{" "}
                            {formatCurrency(projectMontoPagadoPreview)}
                          </p>
                          <p>
                            <span className="font-medium text-foreground">Saldo:</span>{" "}
                            {formatCurrency(projectSaldoPendientePreview)}
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="project-abono">Registrar abono (COP)</Label>
                          <Input
                            id="project-abono"
                            type="number"
                            min={0}
                            value={projectAbonoDraft}
                            placeholder="0"
                            onChange={(event) => setProjectAbonoDraft(event.target.value)}
                          />
                          <p className="text-xs text-muted-foreground">
                            Se suma al monto pagado del lead vinculado.
                          </p>
                        </div>
                      </div>
                    </div>
                  </section>
                ) : null}

                {entity.type === "post_delivery" ? (
                  <section className="space-y-4 rounded-lg border border-valhora-light-purple/22 bg-[#0f173f]/72 p-4">
                    <h4 className="text-sm font-medium">Post-entrega</h4>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>Cliente</Label>
                        <Input
                          value={String(postDraft.cliente ?? "")}
                          onChange={(event) =>
                            setPostDraft((current) => ({ ...current, cliente: sanitizePlainText(event.target.value, 140) }))
                          }
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Fecha entrega</Label>
                        <Input
                          type="date"
                          value={safeDateInput(postDraft.fechaEntrega as string | null)}
                          onChange={(event) =>
                            setPostDraft((current) => ({ ...current, fechaEntrega: event.target.value || null }))
                          }
                          className={DATE_PICKER_ICON_CLASS}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Fecha follow-up</Label>
                        <Input
                          type="date"
                          value={safeDateInput(postDraft.fechaFollowUp as string | null)}
                          onChange={(event) =>
                            setPostDraft((current) => ({ ...current, fechaFollowUp: event.target.value || null }))
                          }
                          className={DATE_PICKER_ICON_CLASS}
                        />
                      </div>
                      <div className="flex items-center gap-2 rounded-md border border-valhora-light-purple/22 bg-[#101945]/74 px-3 py-2">
                        <Checkbox
                          checked={Boolean(postDraft.ofrecioMantenimiento)}
                          onCheckedChange={(checked) =>
                            setPostDraft((current) => ({ ...current, ofrecioMantenimiento: Boolean(checked) }))
                          }
                          id="post-ofrecio"
                        />
                        <Label htmlFor="post-ofrecio" className="cursor-pointer text-sm">
                          Ofreció mantenimiento
                        </Label>
                      </div>
                      <div className="flex items-center gap-2 rounded-md border border-valhora-light-purple/22 bg-[#101945]/74 px-3 py-2">
                        <Checkbox
                          checked={Boolean(postDraft.aceptoMantenimiento)}
                          onCheckedChange={(checked) =>
                            setPostDraft((current) => ({ ...current, aceptoMantenimiento: Boolean(checked) }))
                          }
                          id="post-acepto"
                        />
                        <Label htmlFor="post-acepto" className="cursor-pointer text-sm">
                          Aceptó mantenimiento
                        </Label>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label>Resultado</Label>
                      <Textarea
                        value={String(postDraft.resultado ?? "")}
                        onChange={(event) =>
                          setPostDraft((current) => ({ ...current, resultado: sanitizePlainText(event.target.value, 2000) }))
                        }
                        placeholder="Resumen del seguimiento"
                      />
                    </div>
                  </section>
                ) : null}
              </div>

              <aside className="space-y-4">
                {entity.type === "lead" ? (
                  <div className="space-y-2 rounded-lg border border-valhora-light-purple/22 bg-[#0f173f]/72 p-3">
                    <h4 className="text-sm font-medium">Checklist etapa</h4>
                    <div className="space-y-1.5">
                      {checklist.map((item) => (
                        <div key={item.label} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className={`h-4 w-4 ${item.done ? "text-primary" : "text-muted-foreground"}`} />
                          <span>{item.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="space-y-2 rounded-lg border border-valhora-light-purple/22 bg-[#0f173f]/72 p-3">
                  <div className="flex items-center gap-2">
                    <History className="h-4 w-4" />
                    <h4 className="text-sm font-medium">Historial de actividad</h4>
                  </div>
                  {activityQuery.isLoading ? (
                    <p className="text-sm text-muted-foreground">Cargando historial...</p>
                  ) : activityQuery.data && activityQuery.data.length > 0 ? (
                    <ul className="space-y-1.5 text-sm text-muted-foreground">
                      {activityQuery.data.map((entry) => (
                        <li key={entry.id} className="rounded-md border border-valhora-light-purple/20 bg-[#101945]/64 p-2">
                          <p className="break-words font-medium text-foreground">{entry.action}</p>
                          <p className="break-words">
                            {entry.fieldName ? `${entry.fieldName}: ` : ""}
                            {entry.oldValue ? `${entry.oldValue} -> ` : ""}
                            {entry.newValue ?? ""}
                          </p>
                          <p className="text-xs">{formatDate(entry.createdAt)}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">Sin eventos registrados.</p>
                  )}
                </div>
              </aside>
            </div>

              <div className="flex flex-col gap-3 border-t border-valhora-light-purple/22 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    variant="destructive"
                    onClick={() => setConfirmDeleteOpen(true)}
                    disabled={isSaving}
                    className="gap-2 border border-rose-400/35 bg-[linear-gradient(135deg,rgba(133,31,64,0.78)_0%,rgba(92,20,42,0.9)_100%)] text-rose-50 hover:brightness-105"
                  >
                    <Trash2 className="h-4 w-4" />
                    Eliminar registro
                  </Button>
                  {saveError ? <p className="max-w-[460px] break-words text-sm text-destructive">{saveError}</p> : null}
                </div>
                <Button
                  onClick={() => void handleSave()}
                  disabled={isSaving}
                  className="gap-2 bg-[linear-gradient(135deg,rgba(159,122,227,0.8)_0%,rgba(95,116,201,0.78)_100%)] shadow-[0_8px_20px_rgba(85,95,172,0.32)] hover:brightness-105"
                >
                  <Save className="h-4 w-4" />
                  Guardar cambios
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <AlertDialogContent className={`max-w-xl ${POPUP_SURFACE_CLASS}`}>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar eliminación</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground/90">
              {`Eliminar ${entityLabel}? Esta accion no se puede deshacer.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isSaving}
              className="border-valhora-light-purple/25 bg-[#111844]/72 hover:bg-[#1a2459]/78"
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleDelete()}
              disabled={isSaving}
              className="border border-rose-400/35 bg-[linear-gradient(135deg,rgba(133,31,64,0.78)_0%,rgba(92,20,42,0.9)_100%)] text-rose-50 hover:brightness-105"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}



