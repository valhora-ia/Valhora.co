import { useEffect, useMemo, useState } from "react";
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
import { formatCurrency } from "../_lib/format";
import {
  FINANCE_CURRENCIES,
  FINANCE_RESERVE_STATUSES,
  FINANCE_RESERVE_TYPES,
  PipelineFinanceExpense,
  PipelineFinanceReserve,
  PipelineFinanceReserveInsertInput,
  PipelineProject,
} from "../_lib/types";
import { financeReserveInsertSchema } from "../_lib/validation";

const SURFACE_CLASS =
  "border-[#223128] bg-[radial-gradient(circle_at_18%_12%,rgba(34,197,94,0.14)_0%,transparent_20%),linear-gradient(150deg,#0e1012_0%,#14171a_48%,#0d0f10_100%)] text-foreground shadow-[0_24px_64px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.06)] [&>button]:rounded-full [&>button]:border [&>button]:border-[#223128] [&>button]:bg-[#14181b] [&>button]:p-1 [&>button]:text-white [&>button]:opacity-100 [&>button[data-state=open]]:bg-[#1a1f22] [&>button[data-state=open]]:text-white [&>button:hover]:border-[#1ed760]/30 [&>button:hover]:bg-[#1a1f22] [&>button:hover]:text-white [&>button:focus-visible]:ring-2 [&>button:focus-visible]:ring-[#1ed760]/30 [&>button:focus-visible]:ring-offset-[#050607]";
const FIELD_CLASS =
  "border-[#223128] !bg-[linear-gradient(145deg,#171b1f_0%,#111416_100%)] text-foreground placeholder:text-white/36 hover:border-[#1ed760]/28 focus-visible:border-[#1ed760]/45 focus-visible:ring-[#1ed760]/20 focus-visible:ring-offset-[#050607] [color-scheme:dark]";
const SELECT_CONTENT_CLASS =
  "border-[#223128] bg-[linear-gradient(160deg,#13171a_0%,#0d1012_100%)] text-foreground [&_[data-highlighted]]:bg-[#1ed760]/12 [&_[data-highlighted]]:text-white [&_[data-state=checked]]:bg-[#1ed760]/10 [&_[role=option]]:text-white/82";
const SELECT_ITEM_CLASS = "data-[highlighted]:bg-[#1ed760]/12 data-[highlighted]:text-white focus:bg-[#1ed760]/12 focus:text-white";

interface FinanceReserveDialogProps {
  open: boolean;
  expenses: PipelineFinanceExpense[];
  projects: PipelineProject[];
  reserveToEdit?: PipelineFinanceReserve | null;
  isSubmitting?: boolean;
  onDelete?: (() => Promise<unknown>) | undefined;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: PipelineFinanceReserveInsertInput) => Promise<unknown>;
}

interface DraftState {
  clientName: string;
  reserveType: (typeof FINANCE_RESERVE_TYPES)[number];
  expenseId: string;
  amount: string;
  currency: (typeof FINANCE_CURRENCIES)[number];
  coverageStartDate: string;
  coverageMonths: string;
  renewalDate: string;
  status: (typeof FINANCE_RESERVE_STATUSES)[number];
  notes: string;
  relatedProjectId: string;
}

function buildInitialDraft(): DraftState {
  return {
    clientName: "",
    reserveType: "subscription",
    expenseId: "none",
    amount: "",
    currency: "USD",
    coverageStartDate: "",
    coverageMonths: "",
    renewalDate: "",
    status: "reserved",
    notes: "",
    relatedProjectId: "none",
  };
}

function buildDraftFromReserve(reserve: PipelineFinanceReserve): DraftState {
  return {
    clientName: reserve.clientName,
    reserveType: reserve.reserveType,
    expenseId: reserve.expenseId ?? "none",
    amount: String(reserve.amount),
    currency: reserve.currency,
    coverageStartDate: reserve.coverageStartDate ?? "",
    coverageMonths: reserve.coverageMonths ? String(reserve.coverageMonths) : "",
    renewalDate: reserve.renewalDate ?? "",
    status: reserve.status,
    notes: reserve.notes,
    relatedProjectId: reserve.relatedProjectId ?? "none",
  };
}

function addMonths(dateString: string, months: number): string | null {
  const base = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(base.getTime())) {
    return null;
  }

  base.setMonth(base.getMonth() + months);
  return base.toISOString().slice(0, 10);
}

function getReserveTypeLabel(type: DraftState["reserveType"]): string {
  switch (type) {
    case "subscription":
      return "Suscripcion fija";
    case "domain":
      return "Dominio";
    case "hosting":
      return "Hosting";
    case "lovable":
      return "Lovable";
    case "chatgpt":
      return "ChatGPT";
    case "buffer":
      return "Colchon operativo";
    case "tax":
      return "Impuestos";
    default:
      return "Personalizada";
  }
}

export function FinanceReserveDialog({
  open,
  expenses,
  projects,
  reserveToEdit = null,
  isSubmitting = false,
  onDelete,
  onOpenChange,
  onSubmit,
}: FinanceReserveDialogProps) {
  const [draft, setDraft] = useState<DraftState>(buildInitialDraft);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(reserveToEdit ? buildDraftFromReserve(reserveToEdit) : buildInitialDraft());
      setError("");
      setSubmitting(false);
    }
  }, [open, reserveToEdit]);

  const isBusy = isSubmitting || submitting;
  const isEditing = Boolean(reserveToEdit);
  const linkedExpense = useMemo(
    () => expenses.find((expense) => expense.id === draft.expenseId) ?? null,
    [draft.expenseId, expenses],
  );
  const isSubscriptionPocket =
    draft.reserveType === "subscription" || draft.reserveType === "lovable" || draft.reserveType === "chatgpt";

  const autoEndDate = useMemo(() => {
    if (!draft.coverageStartDate || !draft.coverageMonths) {
      return null;
    }

    return addMonths(draft.coverageStartDate, Number(draft.coverageMonths));
  }, [draft.coverageMonths, draft.coverageStartDate]);

  const handleSubmit = async () => {
    const parsed = financeReserveInsertSchema.safeParse({
      clientName: draft.clientName,
      reserveType: draft.reserveType,
      expenseId: draft.expenseId === "none" ? null : draft.expenseId,
      amount: Number(draft.amount),
      currency: draft.currency,
      coverageStartDate: draft.coverageStartDate || null,
      coverageMonths: draft.coverageMonths ? Number(draft.coverageMonths) : null,
      renewalDate: draft.renewalDate || autoEndDate || null,
      status: draft.status,
      notes: draft.notes || undefined,
      relatedProjectId: draft.relatedProjectId === "none" ? null : draft.relatedProjectId,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos del bolsillo.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      await onSubmit(parsed.data as PipelineFinanceReserveInsertInput);
      onOpenChange(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo guardar el bolsillo.");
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
              {isEditing ? "Editar bolsillo destinado" : "Nuevo bolsillo destinado"}
            </DialogTitle>
            <DialogDescription className="text-sm text-white/58">
              Separa dinero para una suscripcion, un costo de cliente o un bolsillo interno sin mezclarlo con la caja libre.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="reserve-client">Nombre del bolsillo</Label>
              <Input
                id="reserve-client"
                value={draft.clientName}
                onChange={(event) => setDraft((current) => ({ ...current, clientName: event.target.value }))}
                className={FIELD_CLASS}
                placeholder="Ej. Bolsillo Lovable, Dominio Astrid o Colchon operativo"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reserve-type">Tipo de bolsillo</Label>
              <Select
                value={draft.reserveType}
                onValueChange={(value) =>
                  setDraft((current) => ({
                    ...current,
                    reserveType: value as DraftState["reserveType"],
                  }))
                }
              >
                <SelectTrigger id="reserve-type" className={FIELD_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT_CLASS}>
                  {FINANCE_RESERVE_TYPES.map((type) => (
                    <SelectItem key={type} value={type} className={SELECT_ITEM_CLASS}>
                      {getReserveTypeLabel(type)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {draft.reserveType === "subscription" ? (
              <div className="space-y-2">
                <Label htmlFor="reserve-expense">Suscripcion vinculada</Label>
                <Select
                  value={draft.expenseId}
                  onValueChange={(value) => setDraft((current) => ({ ...current, expenseId: value }))}
                >
                  <SelectTrigger id="reserve-expense" className={FIELD_CLASS}>
                    <SelectValue placeholder="Selecciona una suscripcion fija" />
                  </SelectTrigger>
                  <SelectContent className={SELECT_CONTENT_CLASS}>
                    <SelectItem value="none" className={SELECT_ITEM_CLASS}>Sin vincular</SelectItem>
                    {expenses
                      .filter((expense) => expense.frequency !== "one_time")
                      .slice()
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((expense) => (
                        <SelectItem key={expense.id} value={expense.id} className={SELECT_ITEM_CLASS}>
                          {expense.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="reserve-amount">Monto</Label>
              <Input
                id="reserve-amount"
                type="number"
                min={0}
                value={draft.amount}
                onChange={(event) => setDraft((current) => ({ ...current, amount: event.target.value }))}
                className={FIELD_CLASS}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reserve-currency">Moneda</Label>
              <Select
                value={draft.currency}
                onValueChange={(value) => setDraft((current) => ({ ...current, currency: value as DraftState["currency"] }))}
              >
                <SelectTrigger id="reserve-currency" className={FIELD_CLASS}>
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
              <Label htmlFor="reserve-status">Estado</Label>
              <Select
                value={draft.status}
                onValueChange={(value) => setDraft((current) => ({ ...current, status: value as DraftState["status"] }))}
              >
                <SelectTrigger id="reserve-status" className={FIELD_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT_CLASS}>
                  <SelectItem value="reserved" className={SELECT_ITEM_CLASS}>
                    Reservado
                  </SelectItem>
                  <SelectItem value="pending" className={SELECT_ITEM_CLASS}>
                    Pendiente
                  </SelectItem>
                  <SelectItem value="released" className={SELECT_ITEM_CLASS}>
                    Liberado
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reserve-project">Proyecto vinculado</Label>
              <Select
                value={draft.relatedProjectId}
                onValueChange={(value) => setDraft((current) => ({ ...current, relatedProjectId: value }))}
              >
                <SelectTrigger id="reserve-project" className={FIELD_CLASS}>
                  <SelectValue placeholder="Sin proyecto" />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT_CLASS}>
                  <SelectItem value="none" className={SELECT_ITEM_CLASS}>
                    Sin proyecto
                  </SelectItem>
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

            <div className="space-y-2">
              <Label htmlFor="reserve-start">Inicio de cobertura</Label>
              <Input
                id="reserve-start"
                type="date"
                value={draft.coverageStartDate}
                onChange={(event) => setDraft((current) => ({ ...current, coverageStartDate: event.target.value }))}
                className={FIELD_CLASS}
                placeholder="Opcional"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reserve-months">Meses cubiertos</Label>
              <Input
                id="reserve-months"
                type="number"
                min={1}
                max={60}
                value={draft.coverageMonths}
                onChange={(event) => setDraft((current) => ({ ...current, coverageMonths: event.target.value }))}
                className={FIELD_CLASS}
                placeholder={isSubscriptionPocket ? "Ej. 3" : "Opcional"}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="reserve-renewal">Fecha clave / vencimiento</Label>
              <Input
                id="reserve-renewal"
                type="date"
                value={draft.renewalDate}
                onChange={(event) => setDraft((current) => ({ ...current, renewalDate: event.target.value }))}
                className={FIELD_CLASS}
              />
            </div>

            <div className="rounded-2xl border border-[#223128] bg-[linear-gradient(145deg,#15191c_0%,#111416_100%)] px-4 py-3 text-sm text-white/72">
              <p className="text-[11px] uppercase tracking-[0.24em] text-white/42">Lectura rapida</p>
              <p className="mt-2 font-medium text-white">
                {draft.reserveType === "lovable" || draft.reserveType === "chatgpt"
                  ? `Esta reserva cubre ${draft.coverageMonths || "0"} mes(es) de ${getReserveTypeLabel(draft.reserveType)}.`
                  : `Esta reserva deja dinero fuera de caja libre para ${getReserveTypeLabel(draft.reserveType).toLowerCase()}.`}
              </p>
              <p className="mt-2 text-white/56">
                {autoEndDate ? `Fin estimado: ${autoEndDate}` : "Si defines inicio y meses, calculamos el fin estimado."}
              </p>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="reserve-notes">Notas</Label>
              <Textarea
                id="reserve-notes"
                value={draft.notes}
                onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
                className={`${FIELD_CLASS} min-h-[108px] resize-none`}
                placeholder="Contexto interno, renovacion, cobertura o responsable."
              />
            </div>
          </div>

          {linkedExpense ? (
            <div className="rounded-2xl border border-[#223128] bg-[linear-gradient(145deg,#171b1f_0%,#111416_100%)] px-4 py-4">
              <p className="text-[11px] uppercase tracking-[0.24em] text-white/42">Suscripcion vinculada</p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/78">
                <span>{linkedExpense.name}</span>
                <span>
                  {linkedExpense.frequency === "monthly"
                    ? "Mensual"
                    : linkedExpense.frequency === "annual"
                      ? "Anual"
                      : "Variable"}
                </span>
                <span>{formatCurrency(Number(draft.amount || 0))}</span>
              </div>
            </div>
          ) : null}

          {error ? (
            <div className="rounded-2xl border border-rose-300/30 bg-rose-500/12 px-4 py-3 text-sm text-rose-100">
              {error}
            </div>
          ) : null}

          <DialogFooter className="flex-col-reverse gap-2 border-t border-[#223128] pt-4 sm:flex-row sm:justify-between">
            <div>
              {isEditing && onDelete ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void onDelete()}
                  disabled={isBusy}
                  className="border-rose-300/28 bg-rose-500/10 text-rose-100 hover:bg-rose-500/16 hover:text-rose-50"
                >
                  Archivar
                </Button>
              ) : null}
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isBusy}
                className="border-[#223128] bg-[#14181b] text-white hover:border-[#1ed760]/28 hover:bg-[#1a1f22]"
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={isBusy}
                className="border border-[#1ed760]/30 bg-[linear-gradient(135deg,#1ed760_0%,#16a34a_100%)] text-[#06110a] hover:brightness-105"
              >
                {isBusy ? "Guardando..." : isEditing ? "Guardar cambios" : "Crear bolsillo"}
              </Button>
            </div>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
