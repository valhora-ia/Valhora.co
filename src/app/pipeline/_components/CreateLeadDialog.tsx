import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CONTACT_METHOD_OPTIONS,
  LeadInsertInput,
  NEXT_ACTION_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  PIPELINE_STATES,
  PipelineLead,
  PipelineState,
  probabilityLevelToNumber,
  PROBABILITY_LEVEL_OPTIONS,
  type ProbabilityLevel,
} from "../_lib/types";
import { SELLER_OPTIONS } from "../_lib/sellers";
import { sanitizePlainText, simpleLeadCreateSchema } from "../_lib/validation";
import { SellerBadge } from "./SellerBadge";

interface CreateLeadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  existingLeads: PipelineLead[];
  onCreate: (payload: LeadInsertInput) => Promise<void>;
  isSubmitting?: boolean;
}

type DuplicateModalState =
  | { type: "match"; lead: PipelineLead }
  | { type: "name-only" };

interface LeadDraft {
  nombreNegocio: string;
  estado: PipelineState;
  contacto: LeadInsertInput["contacto"] | "";
  telefonoExtension: string;
  telefono: string;
  email: string;
  instagram: string;
  ciudad: string;
  pais: string;
  vendedor: string;
  fuenteLead: string;
  ticketEstimado: string;
  ticketFinal: string;
  metodoPago: LeadInsertInput["metodoPago"] | "";
  montoPagado: string;
  fechasClave: string;
  ultimoContacto: string;
  proximaAccion: string;
  probabilidad: ProbabilityLevel | "";
  notes: string;
}

const TOTAL_STEPS = 5;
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
  "border-valhora-light-purple/24 bg-[linear-gradient(150deg,rgba(10,16,50,0.97)_0%,rgba(8,13,39,0.98)_100%)] text-foreground shadow-[0_20px_54px_rgba(4,7,28,0.62),inset_0_1px_0_rgba(255,255,255,0.05)]";
const POPUP_FIELD_CLASS =
  "border-valhora-light-purple/22 !bg-[#111844]/78 text-foreground placeholder:text-muted-foreground/85 hover:border-valhora-light-purple/36 focus-visible:border-valhora-light-purple/45 focus-visible:ring-valhora-light-purple/30 [color-scheme:dark] [&:-webkit-autofill]:[-webkit-text-fill-color:#eef1ff] [&:-webkit-autofill]:[-webkit-box-shadow:0_0_0px_1000px_rgba(17,24,68,0.95)_inset] [&:-webkit-autofill]:[transition:background-color_9999s_ease-out_0s]";
const POPUP_SELECT_CONTENT_CLASS =
  "border-valhora-light-purple/25 bg-[linear-gradient(160deg,rgba(10,16,48,0.98)_0%,rgba(8,13,37,0.98)_100%)] text-foreground";

function parseOptionalNumber(value: string): number | undefined {
  const normalized = value.trim();
  if (!normalized) {
    return undefined;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toNullableDate(value: string): string | null | undefined {
  const normalized = value.trim();
  if (!normalized) {
    return undefined;
  }

  return normalized;
}

function toOptionalText(value: string, maxLength: number): string | undefined {
  const normalized = sanitizePlainText(value, maxLength);
  return normalized || undefined;
}

function toOptionalPhone(extension: string, number: string): string | undefined {
  const normalizedNumber = sanitizePlainText(number, 30);
  if (!normalizedNumber) {
    return undefined;
  }

  const selected = PHONE_EXTENSION_OPTIONS.includes(extension) ? extension : DEFAULT_PHONE_PREFIX;
  return `${selected} ${normalizedNumber}`.trim();
}

function normalizeName(value: string): string {
  return sanitizePlainText(value, 140).toLowerCase();
}

function normalizeEmail(value: string): string {
  return sanitizePlainText(value, 160).toLowerCase();
}

function normalizeInstagram(value: string): string {
  return sanitizePlainText(value, 120).replace(/^@+/, "").toLowerCase();
}

function normalizePhone(value: string): string {
  const digits = sanitizePlainText(value, 40).replace(/\D+/g, "");
  if (!digits) {
    return "";
  }

  return digits.length > 10 ? digits.slice(-10) : digits;
}

function isClosedLeadState(state: PipelineState): boolean {
  return state === "Cerrado Ganado" || state === "Cerrado Perdido";
}

function initialDraft(): LeadDraft {
  return {
    nombreNegocio: "",
    estado: "Contacto",
    contacto: "",
    telefonoExtension: DEFAULT_PHONE_PREFIX,
    telefono: "",
    email: "",
    instagram: "",
    ciudad: "",
    pais: "",
    vendedor: "",
    fuenteLead: "",
    ticketEstimado: "",
    ticketFinal: "",
    metodoPago: "",
    montoPagado: "",
    fechasClave: "",
    ultimoContacto: "",
    proximaAccion: "none",
    probabilidad: "",
    notes: "",
  };
}

export function CreateLeadDialog({ open, onOpenChange, existingLeads, onCreate, isSubmitting }: CreateLeadDialogProps) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<LeadDraft>(() => initialDraft());
  const [duplicateModal, setDuplicateModal] = useState<DuplicateModalState | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const reset = () => {
    setStep(0);
    setDraft(initialDraft());
    setDuplicateModal(null);
    setSubmitError(null);
  };

  const stepTitle = useMemo(() => {
    switch (step) {
      case 0:
        return "Datos obligatorios";
      case 1:
        return "Contacto";
      case 2:
        return "Ubicación y fuente";
      case 3:
        return "Ticket y pagos";
      case 4:
      default:
        return "Seguimiento";
    }
  }, [step]);

  const canContinue = useMemo(() => {
    if (step !== 0) {
      return true;
    }

    return draft.nombreNegocio.trim().length >= 2 && (SELLER_OPTIONS as readonly string[]).includes(draft.vendedor);
  }, [step, draft.nombreNegocio, draft.vendedor]);

  const handleNext = () => {
    if (!canContinue) {
      return;
    }

    if (step >= TOTAL_STEPS - 1) {
      return;
    }

    setStep((current) => current + 1);
  };

  const handleBack = () => {
    setStep((current) => Math.max(0, current - 1));
  };

  const handleSkip = () => {
    if (step === 0 || step >= TOTAL_STEPS - 1) {
      return;
    }

    setStep((current) => current + 1);
  };

  const handleSubmit = async () => {
    setSubmitError(null);

    const parsed = simpleLeadCreateSchema.parse({
      nombreNegocio: draft.nombreNegocio,
      estado: draft.estado,
      vendedor: draft.vendedor,
    });

    const sameNameLeads = existingLeads.filter(
      (lead) => normalizeName(lead.nombreNegocio) === normalizeName(parsed.nombreNegocio),
    );

    if (sameNameLeads.length > 0) {
      const candidatePhone = normalizePhone(toOptionalPhone(draft.telefonoExtension, draft.telefono) ?? "");
      const candidateEmail = normalizeEmail(toOptionalText(draft.email, 160) ?? "");
      const candidateInstagram = normalizeInstagram(toOptionalText(draft.instagram, 120) ?? "");

      const matchingLead = sameNameLeads.find((lead) => {
        const samePhone = candidatePhone && normalizePhone(lead.telefono) === candidatePhone;
        const sameEmail = candidateEmail && normalizeEmail(lead.email) === candidateEmail;
        const sameInstagram = candidateInstagram && normalizeInstagram(lead.instagram) === candidateInstagram;
        return samePhone || sameEmail || sameInstagram;
      });

      if (matchingLead) {
        setDuplicateModal({ type: "match", lead: matchingLead });
        return;
      }

      setDuplicateModal({ type: "name-only" });
      setStep(0);
      return;
    }

    const ticketEstimado = parseOptionalNumber(draft.ticketEstimado);
    const ticketFinal = parseOptionalNumber(draft.ticketFinal);
    const montoPagado = parseOptionalNumber(draft.montoPagado);

    if (parsed.estado === "Cerrado Ganado" && (!ticketFinal || ticketFinal <= 0)) {
      setSubmitError("Para cerrar como ganado debes definir Ticket final mayor a 0.");
      setStep(3);
      return;
    }

    if (parsed.estado === "MVP" && (!montoPagado || montoPagado <= 0)) {
      setSubmitError("Para pasar a MVP debes registrar un adelanto mayor a 0.");
      setStep(3);
      return;
    }

    const payload: LeadInsertInput = {
      nombreNegocio: parsed.nombreNegocio,
      estado: parsed.estado,
      contacto: draft.contacto || undefined,
      telefono: toOptionalPhone(draft.telefonoExtension, draft.telefono),
      email: toOptionalText(draft.email, 160),
      instagram: toOptionalText(draft.instagram, 120),
      ciudad: toOptionalText(draft.ciudad, 120),
      pais: toOptionalText(draft.pais, 120),
      vendedor: parsed.vendedor,
      fuenteLead: toOptionalText(draft.fuenteLead, 120),
      ticketEstimado,
      ticketFinal,
      metodoPago: draft.metodoPago || undefined,
      montoPagado,
      fechasClave: toNullableDate(draft.fechasClave),
      ultimoContacto: toNullableDate(draft.ultimoContacto),
      proximaAccion: draft.proximaAccion === "none" ? null : (draft.proximaAccion as LeadInsertInput["proximaAccion"]),
      probabilidad:
        isClosedLeadState(parsed.estado) || !draft.probabilidad
          ? undefined
          : probabilityLevelToNumber(draft.probabilidad),
      notes: toOptionalText(draft.notes, 2000),
    };

    await onCreate(payload);
    reset();
    onOpenChange(false);
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            reset();
          }
          onOpenChange(next);
        }}
      >
        <DialogContent className={`w-[95vw] max-h-[90vh] max-w-3xl overflow-y-auto p-0 ${POPUP_SURFACE_CLASS}`}>
        <div className="space-y-4 p-6">
        <DialogHeader>
          <DialogTitle className="font-michroma text-lg tracking-wide">Nuevo Lead</DialogTitle>
          <DialogDescription className="text-muted-foreground/90">
            Paso {step + 1} de {TOTAL_STEPS}. Los campos no obligatorios se pueden saltar por ahora.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-lg border border-valhora-light-purple/22 bg-[#0f173f]/70 px-3 py-2 text-sm">
            <span className="font-medium">{stepTitle}</span>
            <div className="flex gap-1">
              {Array.from({ length: TOTAL_STEPS }).map((_, index) => (
                <span
                  key={index}
                  className={`h-1.5 w-5 rounded-full ${index <= step ? "bg-[linear-gradient(90deg,rgba(165,122,229,0.95),rgba(92,115,202,0.88))]" : "bg-border/70"}`}
                />
              ))}
            </div>
          </div>

          {step === 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="lead-name">Nombre del negocio</Label>
                <Input
                  id="lead-name"
                  autoComplete="off"
                  value={draft.nombreNegocio}
                  onChange={(event) => setDraft((current) => ({ ...current, nombreNegocio: event.target.value }))}
                  placeholder="Ej: Clínica Aurora"
                  className={POPUP_FIELD_CLASS}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Estado inicial</Label>
                <Select
                  value={draft.estado}
                  onValueChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      estado: value as PipelineState,
                      probabilidad: isClosedLeadState(value as PipelineState) ? "" : current.probabilidad,
                    }))
                  }
                >
                  <SelectTrigger className={POPUP_FIELD_CLASS}>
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
                <Label>Vendedor</Label>
                <Select
                  value={draft.vendedor || "none"}
                  onValueChange={(value) =>
                    setDraft((current) => ({ ...current, vendedor: value === "none" ? "" : value }))
                  }
                >
                  <SelectTrigger id="lead-vendedor-obligatorio" className={POPUP_FIELD_CLASS}>
                    <SelectValue placeholder="Selecciona vendedor" />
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
            </div>
          ) : null}

          {step === 1 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Método de contacto</Label>
                <Select
                  value={draft.contacto || "none"}
                  onValueChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      contacto: value === "none" ? "" : (value as LeadDraft["contacto"]),
                    }))
                  }
                >
                  <SelectTrigger id="lead-contacto" className={POPUP_FIELD_CLASS}>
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
                <Label htmlFor="lead-telefono">Teléfono</Label>
                <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2">
                  <Select
                    value={draft.telefonoExtension}
                    onValueChange={(value) => setDraft((current) => ({ ...current, telefonoExtension: value }))}
                  >
                    <SelectTrigger id="lead-telefono-extension" className={POPUP_FIELD_CLASS}>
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
                    id="lead-telefono"
                    value={draft.telefono}
                    placeholder="3001234567"
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        telefono: sanitizePlainText(event.target.value, 30),
                      }))
                    }
                    className={POPUP_FIELD_CLASS}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-email">Email</Label>
                <Input
                  id="lead-email"
                  value={draft.email}
                  onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))}
                  className={POPUP_FIELD_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-instagram">Instagram</Label>
                <Input
                  id="lead-instagram"
                  value={draft.instagram}
                  onChange={(event) => setDraft((current) => ({ ...current, instagram: event.target.value }))}
                  className={POPUP_FIELD_CLASS}
                />
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lead-ciudad">Ciudad</Label>
                <Input
                  id="lead-ciudad"
                  value={draft.ciudad}
                  onChange={(event) => setDraft((current) => ({ ...current, ciudad: event.target.value }))}
                  className={POPUP_FIELD_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-pais">País</Label>
                <Input
                  id="lead-pais"
                  value={draft.pais}
                  onChange={(event) => setDraft((current) => ({ ...current, pais: event.target.value }))}
                  className={POPUP_FIELD_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-fuente">Fuente del lead</Label>
                <Input
                  id="lead-fuente"
                  value={draft.fuenteLead}
                  onChange={(event) => setDraft((current) => ({ ...current, fuenteLead: event.target.value }))}
                  className={POPUP_FIELD_CLASS}
                />
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lead-ticket-estimado">Ticket estimado (COP)</Label>
                <Input
                  id="lead-ticket-estimado"
                  type="number"
                  min={0}
                  value={draft.ticketEstimado}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      ticketEstimado: event.target.value,
                      ticketFinal: event.target.value.trim() ? "" : current.ticketFinal,
                    }))
                  }
                  className={POPUP_FIELD_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-ticket-final">Ticket final (COP)</Label>
                <Input
                  id="lead-ticket-final"
                  type="number"
                  min={0}
                  value={draft.ticketFinal}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      ticketFinal: event.target.value,
                      ticketEstimado: event.target.value.trim() ? "" : current.ticketEstimado,
                    }))
                  }
                  className={POPUP_FIELD_CLASS}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Método de pago</Label>
                <Select
                  value={draft.metodoPago || "none"}
                  onValueChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      metodoPago: value === "none" ? "" : (value as LeadDraft["metodoPago"]),
                    }))
                  }
                >
                  <SelectTrigger id="lead-metodo" className={POPUP_FIELD_CLASS}>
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
                <Label htmlFor="lead-monto-pagado">Monto pagado (COP)</Label>
                <Input
                  id="lead-monto-pagado"
                  type="number"
                  min={0}
                  value={draft.montoPagado}
                  onChange={(event) => setDraft((current) => ({ ...current, montoPagado: event.target.value }))}
                  className={POPUP_FIELD_CLASS}
                />
              </div>
              <div className="rounded-md border border-valhora-light-purple/22 bg-[#101945]/74 px-3 py-2 text-sm text-muted-foreground sm:col-span-2">
                El anticipo se marca automáticamente cuando <span className="font-medium text-foreground">Monto pagado</span> es mayor a 0.
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="lead-fechas-clave">Fecha clave</Label>
                <Input
                  id="lead-fechas-clave"
                  type="date"
                  value={draft.fechasClave}
                  onChange={(event) => setDraft((current) => ({ ...current, fechasClave: event.target.value }))}
                  className={`${POPUP_FIELD_CLASS} ${DATE_PICKER_ICON_CLASS}`}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lead-ultimo-contacto">Último contacto</Label>
                <Input
                  id="lead-ultimo-contacto"
                  type="date"
                  value={draft.ultimoContacto}
                  onChange={(event) => setDraft((current) => ({ ...current, ultimoContacto: event.target.value }))}
                  className={`${POPUP_FIELD_CLASS} ${DATE_PICKER_ICON_CLASS}`}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Próxima acción</Label>
                <Select
                  value={draft.proximaAccion}
                  onValueChange={(value) => setDraft((current) => ({ ...current, proximaAccion: value }))}
                >
                  <SelectTrigger className={POPUP_FIELD_CLASS}>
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
              {!isClosedLeadState(draft.estado) ? (
                <div className="space-y-1.5">
                  <Label>Probabilidad</Label>
                  <Select
                    value={draft.probabilidad || "none"}
                    onValueChange={(value) =>
                      setDraft((current) => ({
                        ...current,
                        probabilidad: value === "none" ? "" : (value as ProbabilityLevel),
                      }))
                    }
                  >
                    <SelectTrigger id="lead-probabilidad" className={POPUP_FIELD_CLASS}>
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
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="lead-notes">Notas</Label>
                <Textarea
                  id="lead-notes"
                  value={draft.notes}
                  onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
                  placeholder="Notas internas"
                  className={POPUP_FIELD_CLASS}
                />
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter className="flex w-full flex-col gap-2 border-t border-valhora-light-purple/22 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="border-valhora-light-purple/25 bg-[#111844]/72 hover:bg-[#1a2459]/78"
            >
              Cancelar
            </Button>
            {step > 0 ? (
              <Button
                variant="outline"
                onClick={handleBack}
                disabled={isSubmitting}
                className="gap-1 border-valhora-light-purple/25 bg-[#111844]/72 hover:bg-[#1a2459]/78"
              >
                <ChevronLeft className="h-4 w-4" />
                Atrás
              </Button>
            ) : null}
          </div>

          <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
            {step > 0 && step < TOTAL_STEPS - 1 ? (
              <Button variant="ghost" onClick={handleSkip} disabled={isSubmitting} className="hover:bg-[#1a2459]/58">
                Saltar por ahora
              </Button>
            ) : null}

            {submitError ? <p className="max-w-[280px] break-words text-xs text-destructive">{submitError}</p> : null}

            {step < TOTAL_STEPS - 1 ? (
              <Button
                onClick={handleNext}
                disabled={isSubmitting || !canContinue}
                className="gap-1 bg-[linear-gradient(135deg,rgba(159,122,227,0.8)_0%,rgba(95,116,201,0.78)_100%)] shadow-[0_8px_20px_rgba(85,95,172,0.32)] hover:brightness-105"
              >
                Siguiente
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                onClick={() => void handleSubmit()}
                disabled={isSubmitting || !canContinue}
                className="bg-[linear-gradient(135deg,rgba(159,122,227,0.8)_0%,rgba(95,116,201,0.78)_100%)] shadow-[0_8px_20px_rgba(85,95,172,0.32)] hover:brightness-105"
              >
                Crear lead
              </Button>
            )}
          </div>
        </DialogFooter>
        </div>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(duplicateModal)}
        onOpenChange={(next) => {
          if (!next) {
            setDuplicateModal(null);
          }
        }}
      >
        <AlertDialogContent className={`max-w-xl ${POPUP_SURFACE_CLASS}`}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {duplicateModal?.type === "match" ? "Lead duplicado detectado" : "Nombre ya existente"}
            </AlertDialogTitle>
            <AlertDialogDescription asChild className="text-muted-foreground/90">
              {duplicateModal?.type === "match" ? (
                <div className="space-y-1 rounded-lg border border-valhora-light-purple/22 bg-[#0f173f]/72 p-3 text-sm">
                  <p>Ya existe un lead con ese nombre y datos coincidentes.</p>
                  <p className="pt-2">
                    <span className="text-foreground">Negocio:</span> {duplicateModal.lead.nombreNegocio}
                  </p>
                  <p className="break-words">
                    <span className="text-foreground">Contacto:</span> {duplicateModal.lead.contacto || "-"}
                  </p>
                  <p className="break-words">
                    <span className="text-foreground">Telefono:</span> {duplicateModal.lead.telefono || "-"}
                  </p>
                  <p className="break-all">
                    <span className="text-foreground">Email:</span> {duplicateModal.lead.email || "-"}
                  </p>
                  <p className="break-all">
                    <span className="text-foreground">Instagram:</span> {duplicateModal.lead.instagram || "-"}
                  </p>
                  <p>
                    <span className="text-foreground">Estado:</span> {duplicateModal.lead.estado}
                  </p>
                </div>
              ) : (
                <p>
                  Ese nombre de negocio ya existe con datos de contacto diferentes. Agrega un diferenciador al nombre
                  para guardarlo.
                </p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => setDuplicateModal(null)}
              className="bg-[linear-gradient(135deg,rgba(159,122,227,0.8)_0%,rgba(95,116,201,0.78)_100%)] shadow-[0_8px_18px_rgba(85,95,172,0.3)] hover:brightness-105"
            >
              Aceptar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}



