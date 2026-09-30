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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  FINANCE_HOSTING_ANNUAL_MONTHLY_USD,
  FINANCE_HOSTING_MONTHLY_USD,
} from "../_lib/finance";
import {
  FINANCE_CURRENCIES,
  FINANCE_HOSTING_PAYMENT_STATUSES,
  FINANCE_HOSTING_PLANS,
  PipelineFinanceHosting,
  PipelineFinanceHostingInsertInput,
  PipelineProject,
} from "../_lib/types";
import { financeHostingInsertSchema } from "../_lib/validation";

const SURFACE_CLASS =
  "border-emerald-300/24 bg-[linear-gradient(150deg,rgba(12,35,35,0.98)_0%,rgba(10,29,33,0.98)_48%,rgba(9,24,31,0.99)_100%)] text-foreground shadow-[0_24px_64px_rgba(2,10,18,0.56),inset_0_1px_0_rgba(255,255,255,0.08)] [&>button]:rounded-full [&>button]:border [&>button]:border-emerald-300/22 [&>button]:bg-[#17353b] [&>button]:p-1 [&>button]:text-emerald-50 [&>button]:opacity-100 [&>button[data-state=open]]:bg-[#1d444b] [&>button[data-state=open]]:text-emerald-50 [&>button:hover]:bg-[#1d444b] [&>button:hover]:text-emerald-50 [&>button:focus-visible]:ring-2 [&>button:focus-visible]:ring-emerald-300/24 [&>button:focus-visible]:ring-offset-[#07161b]";
const FIELD_CLASS =
  "border-emerald-300/24 !bg-[linear-gradient(145deg,rgba(17,48,45,0.94)_0%,rgba(14,37,40,0.97)_100%)] text-foreground placeholder:text-emerald-100/52 hover:border-emerald-300/36 focus-visible:border-emerald-300/48 focus-visible:ring-emerald-300/22 focus-visible:ring-offset-[#07161b] [color-scheme:dark]";
const SELECT_CONTENT_CLASS =
  "border-emerald-300/24 bg-[linear-gradient(160deg,rgba(13,38,36,0.99)_0%,rgba(10,28,33,0.99)_100%)] text-foreground [&_[data-highlighted]]:bg-emerald-400/12 [&_[data-highlighted]]:text-emerald-50 [&_[data-state=checked]]:bg-emerald-400/8 [&_[role=option]]:text-emerald-100";
const SELECT_ITEM_CLASS = "data-[highlighted]:bg-emerald-400/12 data-[highlighted]:text-emerald-50 focus:bg-emerald-400/12 focus:text-emerald-50";

interface FinanceHostingDialogProps {
  open: boolean;
  projects: PipelineProject[];
  hostingToEdit?: PipelineFinanceHosting | null;
  isSubmitting?: boolean;
  onDelete?: (() => Promise<unknown>) | undefined;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: PipelineFinanceHostingInsertInput) => Promise<unknown>;
}

interface DraftState {
  clientName: string;
  plan: (typeof FINANCE_HOSTING_PLANS)[number];
  amountCharged: string;
  currency: (typeof FINANCE_CURRENCIES)[number];
  startDate: string;
  renewalDate: string;
  paymentStatus: (typeof FINANCE_HOSTING_PAYMENT_STATUSES)[number];
  notes: string;
  relatedProjectId: string;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function addYear(dateString: string): string {
  const date = new Date(`${dateString}T00:00:00`);
  date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
}

function buildInitialDraft(): DraftState {
  const startDate = today();
  return {
    clientName: "",
    plan: "monthly",
    amountCharged: String(FINANCE_HOSTING_MONTHLY_USD),
    currency: "USD",
    startDate,
    renewalDate: startDate,
    paymentStatus: "paid",
    notes: "",
    relatedProjectId: "none",
  };
}

function buildDraftFromHosting(hosting: PipelineFinanceHosting): DraftState {
  return {
    clientName: hosting.clientName,
    plan: hosting.plan,
    amountCharged: String(hosting.amountCharged),
    currency: hosting.currency,
    startDate: hosting.startDate,
    renewalDate: hosting.renewalDate,
    paymentStatus: hosting.paymentStatus,
    notes: hosting.notes,
    relatedProjectId: hosting.relatedProjectId ?? "none",
  };
}

export function FinanceHostingDialog({
  open,
  projects,
  hostingToEdit = null,
  isSubmitting = false,
  onDelete,
  onOpenChange,
  onSubmit,
}: FinanceHostingDialogProps) {
  const [draft, setDraft] = useState<DraftState>(buildInitialDraft);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(hostingToEdit ? buildDraftFromHosting(hostingToEdit) : buildInitialDraft());
      setError("");
      setSubmitting(false);
    }
  }, [hostingToEdit, open]);

  const isEditing = Boolean(hostingToEdit);
  const isBusy = isSubmitting || submitting;

  const handlePlanChange = (plan: DraftState["plan"]) => {
    setDraft((current) => ({
      ...current,
      plan,
      amountCharged:
        current.amountCharged.trim().length > 0
          ? current.amountCharged
          : String(plan === "annual" ? FINANCE_HOSTING_ANNUAL_MONTHLY_USD * 12 : FINANCE_HOSTING_MONTHLY_USD),
      renewalDate: plan === "annual" ? addYear(current.startDate) : current.startDate,
    }));
  };

  const handleSubmit = async () => {
    const parsed = financeHostingInsertSchema.safeParse({
      clientName: draft.clientName,
      plan: draft.plan,
      amountCharged: Number(draft.amountCharged),
      currency: draft.currency,
      startDate: draft.startDate,
      renewalDate: draft.renewalDate,
      paymentStatus: draft.paymentStatus,
      notes: draft.notes || undefined,
      relatedProjectId: draft.relatedProjectId === "none" ? null : draft.relatedProjectId,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos del hosting.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      await onSubmit(parsed.data as PipelineFinanceHostingInsertInput);
      onOpenChange(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo guardar el hosting.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={`w-[95vw] max-w-2xl p-0 ${SURFACE_CLASS}`}>
        <div className="space-y-5 px-5 py-5 sm:px-6">
          <DialogHeader className="space-y-2">
            <DialogTitle className="font-michroma text-base tracking-wide">
              {isEditing ? "Editar hosting" : "Nuevo cliente de hosting"}
            </DialogTitle>
            <DialogDescription className="text-sm text-emerald-100/68">
              Controla ingresos recurrentes, renovaciones y si el hosting realmente ayuda a cubrir el costo de Lovable.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="hosting-client">Cliente</Label>
              <Input
                id="hosting-client"
                value={draft.clientName}
                onChange={(event) => setDraft((current) => ({ ...current, clientName: event.target.value }))}
                className={FIELD_CLASS}
                placeholder="Ej. Jotamfit"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hosting-plan">Plan</Label>
              <Select value={draft.plan} onValueChange={(value) => handlePlanChange(value as DraftState["plan"])}>
                <SelectTrigger id="hosting-plan" className={FIELD_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT_CLASS}>
                  <SelectItem value="monthly" className={SELECT_ITEM_CLASS}>Mensual</SelectItem>
                  <SelectItem value="annual" className={SELECT_ITEM_CLASS}>Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hosting-amount">Monto cobrado</Label>
              <Input
                id="hosting-amount"
                type="number"
                min={0}
                value={draft.amountCharged}
                onChange={(event) => setDraft((current) => ({ ...current, amountCharged: event.target.value }))}
                className={FIELD_CLASS}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hosting-currency">Moneda</Label>
              <Select
                value={draft.currency}
                onValueChange={(value) => setDraft((current) => ({ ...current, currency: value as DraftState["currency"] }))}
              >
                <SelectTrigger id="hosting-currency" className={FIELD_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT_CLASS}>
                  {FINANCE_CURRENCIES.map((currency) => (
                    <SelectItem key={currency} value={currency} className={SELECT_ITEM_CLASS}>
                      {currency}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hosting-start">Fecha de inicio</Label>
              <Input
                id="hosting-start"
                type="date"
                value={draft.startDate}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    startDate: event.target.value,
                    renewalDate: current.plan === "annual" ? addYear(event.target.value) : event.target.value,
                  }))
                }
                className={FIELD_CLASS}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hosting-renewal">Fecha de renovacion</Label>
              <Input
                id="hosting-renewal"
                type="date"
                value={draft.renewalDate}
                onChange={(event) => setDraft((current) => ({ ...current, renewalDate: event.target.value }))}
                className={FIELD_CLASS}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hosting-status">Estado del pago</Label>
              <Select
                value={draft.paymentStatus}
                onValueChange={(value) =>
                  setDraft((current) => ({ ...current, paymentStatus: value as DraftState["paymentStatus"] }))
                }
              >
                <SelectTrigger id="hosting-status" className={FIELD_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT_CLASS}>
                  <SelectItem value="paid" className={SELECT_ITEM_CLASS}>Pagado</SelectItem>
                  <SelectItem value="pending" className={SELECT_ITEM_CLASS}>Pendiente</SelectItem>
                  <SelectItem value="overdue" className={SELECT_ITEM_CLASS}>Vencido</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hosting-project">Proyecto vinculado</Label>
              <Select
                value={draft.relatedProjectId}
                onValueChange={(value) => setDraft((current) => ({ ...current, relatedProjectId: value }))}
              >
                <SelectTrigger id="hosting-project" className={FIELD_CLASS}>
                  <SelectValue placeholder="Sin proyecto" />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT_CLASS}>
                  <SelectItem value="none" className={SELECT_ITEM_CLASS}>Sin proyecto</SelectItem>
                  {projects
                    .slice()
                    .sort((a, b) => a.cliente.localeCompare(b.cliente))
                    .map((project) => (
                      <SelectItem key={project.id} value={project.id} className={SELECT_ITEM_CLASS}>
                        {project.cliente}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="hosting-notes">Notas</Label>
              <Textarea
                id="hosting-notes"
                value={draft.notes}
                onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
                className={`min-h-[96px] ${FIELD_CLASS}`}
                placeholder="Detalle del plan o acuerdos de cobro"
              />
            </div>
          </div>

          {error ? <p className="text-sm text-rose-300">{error}</p> : null}

          <DialogFooter className="flex flex-col gap-2 border-t border-emerald-300/16 pt-4 sm:flex-row sm:justify-end">
            {isEditing && onDelete ? (
              <Button type="button" variant="destructive" onClick={() => void onDelete()} disabled={isBusy} className="sm:mr-auto focus-visible:ring-rose-300/28 focus-visible:ring-offset-[#07161b]">
                Eliminar hosting
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isBusy}
              className="border-emerald-300/18 bg-emerald-400/6 text-emerald-50 hover:bg-emerald-400/10 hover:text-emerald-50 focus-visible:ring-emerald-300/24 focus-visible:ring-offset-[#07161b]"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={isBusy}
              className="border border-emerald-300/18 bg-[linear-gradient(135deg,rgba(55,182,127,0.92)_0%,rgba(16,148,113,0.88)_54%,rgba(8,96,84,0.86)_100%)] text-primary-foreground shadow-[0_10px_24px_rgba(10,86,72,0.34)] hover:brightness-105 focus-visible:ring-emerald-300/28 focus-visible:ring-offset-[#07161b]"
            >
              {isBusy ? "Guardando..." : isEditing ? "Guardar cambios" : "Crear hosting"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
