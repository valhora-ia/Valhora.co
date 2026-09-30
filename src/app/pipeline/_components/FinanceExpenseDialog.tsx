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
  FINANCE_CURRENCIES,
  FINANCE_EXPENSE_CATEGORIES,
  FINANCE_EXPENSE_FREQUENCIES,
  FINANCE_EXPENSE_STATUSES,
  PipelineFinanceExpense,
  PipelineFinanceExpenseInsertInput,
  PipelineProject,
} from "../_lib/types";
import { financeExpenseInsertSchema } from "../_lib/validation";

const SURFACE_CLASS =
  "border-[#223128] bg-[radial-gradient(circle_at_18%_12%,rgba(34,197,94,0.14)_0%,transparent_20%),linear-gradient(150deg,#0e1012_0%,#14171a_48%,#0d0f10_100%)] text-foreground shadow-[0_24px_64px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.06)] [&>button]:rounded-full [&>button]:border [&>button]:border-[#223128] [&>button]:bg-[#14181b] [&>button]:p-1 [&>button]:text-white [&>button]:opacity-100 [&>button[data-state=open]]:bg-[#1a1f22] [&>button[data-state=open]]:text-white [&>button:hover]:border-[#1ed760]/30 [&>button:hover]:bg-[#1a1f22] [&>button:hover]:text-white [&>button:focus-visible]:ring-2 [&>button:focus-visible]:ring-[#1ed760]/30 [&>button:focus-visible]:ring-offset-[#050607]";
const FIELD_CLASS =
  "border-[#223128] !bg-[linear-gradient(145deg,#171b1f_0%,#111416_100%)] text-foreground placeholder:text-white/36 hover:border-[#1ed760]/28 focus-visible:border-[#1ed760]/45 focus-visible:ring-[#1ed760]/20 focus-visible:ring-offset-[#050607] [color-scheme:dark]";
const SELECT_CONTENT_CLASS =
  "border-[#223128] bg-[linear-gradient(160deg,#13171a_0%,#0d1012_100%)] text-foreground [&_[data-highlighted]]:bg-[#1ed760]/12 [&_[data-highlighted]]:text-white [&_[data-state=checked]]:bg-[#1ed760]/10 [&_[role=option]]:text-white/82";
const SELECT_ITEM_CLASS = "data-[highlighted]:bg-[#1ed760]/12 data-[highlighted]:text-white focus:bg-[#1ed760]/12 focus:text-white";

interface FinanceExpenseDialogProps {
  open: boolean;
  projects: PipelineProject[];
  expenseToEdit?: PipelineFinanceExpense | null;
  isSubmitting?: boolean;
  onDelete?: (() => Promise<unknown>) | undefined;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: PipelineFinanceExpenseInsertInput) => Promise<unknown>;
}

interface DraftState {
  name: string;
  category: (typeof FINANCE_EXPENSE_CATEGORIES)[number];
  amount: string;
  currency: (typeof FINANCE_CURRENCIES)[number];
  frequency: (typeof FINANCE_EXPENSE_FREQUENCIES)[number];
  status: (typeof FINANCE_EXPENSE_STATUSES)[number];
  date: string;
  subscriptionStartDate: string;
  renewalDay: string;
  notes: string;
  relatedProjectId: string;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildInitialDraft(): DraftState {
  return {
    name: "",
    category: "Software",
    amount: "",
    currency: "USD",
    frequency: "monthly",
    status: "active",
    date: today(),
    subscriptionStartDate: today(),
    renewalDay: String(new Date().getDate()),
    notes: "",
    relatedProjectId: "none",
  };
}

function buildDraftFromExpense(expense: PipelineFinanceExpense): DraftState {
  return {
    name: expense.name,
    category: expense.category,
    amount: String(expense.amount),
    currency: expense.currency,
    frequency: expense.frequency,
    status: expense.status,
    date: expense.date,
    subscriptionStartDate: expense.subscriptionStartDate ?? "",
    renewalDay: expense.renewalDay ? String(expense.renewalDay) : "",
    notes: expense.notes,
    relatedProjectId: expense.relatedProjectId ?? "none",
  };
}

export function FinanceExpenseDialog({
  open,
  projects,
  expenseToEdit = null,
  isSubmitting = false,
  onDelete,
  onOpenChange,
  onSubmit,
}: FinanceExpenseDialogProps) {
  const [draft, setDraft] = useState<DraftState>(buildInitialDraft);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(expenseToEdit ? buildDraftFromExpense(expenseToEdit) : buildInitialDraft());
      setError("");
      setSubmitting(false);
    }
  }, [expenseToEdit, open]);

  const isEditing = Boolean(expenseToEdit);
  const isBusy = isSubmitting || submitting;
  const isSubscription = draft.frequency !== "one_time";

  const handleSubmit = async () => {
    const parsed = financeExpenseInsertSchema.safeParse({
      name: draft.name,
      category: draft.category,
      amount: Number(draft.amount),
      currency: draft.currency,
      frequency: draft.frequency,
      status: draft.status,
      date: draft.date,
      subscriptionStartDate: draft.frequency === "one_time" ? null : draft.subscriptionStartDate || null,
      renewalDay: draft.frequency === "one_time" || !draft.renewalDay ? null : Number(draft.renewalDay),
      notes: draft.notes || undefined,
      relatedProjectId: draft.relatedProjectId === "none" ? null : draft.relatedProjectId,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisa los datos del gasto.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      await onSubmit(parsed.data as PipelineFinanceExpenseInsertInput);
      onOpenChange(false);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "No se pudo guardar el gasto.");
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
              {isEditing ? "Editar gasto" : "Nuevo gasto"}
            </DialogTitle>
            <DialogDescription className="text-sm text-white/58">
              Registra suscripciones fijas o costos variables con fechas claras para controlar caja y cobertura.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="expense-name">Nombre del gasto</Label>
              <Input
                id="expense-name"
                value={draft.name}
                onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))}
                className={FIELD_CLASS}
                placeholder="Ej. Lovable, pauta o dominio Astrid"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-category">Categoria</Label>
              <Select
                value={draft.category}
                onValueChange={(value) => setDraft((current) => ({ ...current, category: value as DraftState["category"] }))}
              >
                <SelectTrigger id="expense-category" className={FIELD_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT_CLASS}>
                  {FINANCE_EXPENSE_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category} className={SELECT_ITEM_CLASS}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-amount">Monto</Label>
              <Input
                id="expense-amount"
                type="number"
                min={0}
                value={draft.amount}
                onChange={(event) => setDraft((current) => ({ ...current, amount: event.target.value }))}
                className={FIELD_CLASS}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-currency">Moneda</Label>
              <Select
                value={draft.currency}
                onValueChange={(value) => setDraft((current) => ({ ...current, currency: value as DraftState["currency"] }))}
              >
                <SelectTrigger id="expense-currency" className={FIELD_CLASS}>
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
              <Label htmlFor="expense-frequency">Tipo de gasto</Label>
              <Select
                value={draft.frequency}
                onValueChange={(value) => setDraft((current) => ({ ...current, frequency: value as DraftState["frequency"] }))}
              >
                <SelectTrigger id="expense-frequency" className={FIELD_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT_CLASS}>
                  <SelectItem value="monthly" className={SELECT_ITEM_CLASS}>Suscripcion mensual</SelectItem>
                  <SelectItem value="annual" className={SELECT_ITEM_CLASS}>Suscripcion anual</SelectItem>
                  <SelectItem value="one_time" className={SELECT_ITEM_CLASS}>Costo variable</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-status">Estado</Label>
              <Select
                value={draft.status}
                onValueChange={(value) => setDraft((current) => ({ ...current, status: value as DraftState["status"] }))}
              >
                <SelectTrigger id="expense-status" className={FIELD_CLASS}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT_CLASS}>
                  <SelectItem value="active" className={SELECT_ITEM_CLASS}>Activo</SelectItem>
                  <SelectItem value="pending" className={SELECT_ITEM_CLASS}>Pendiente</SelectItem>
                  <SelectItem value="paid" className={SELECT_ITEM_CLASS}>Pagado</SelectItem>
                  <SelectItem value="paused" className={SELECT_ITEM_CLASS}>Pausado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="expense-date">{isSubscription ? "Proxima renovacion / cobro" : "Fecha del costo"}</Label>
              <Input
                id="expense-date"
                type="date"
                value={draft.date}
                onChange={(event) => setDraft((current) => ({ ...current, date: event.target.value }))}
                className={FIELD_CLASS}
              />
            </div>

            {isSubscription ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="expense-start-date">Inicio de suscripcion</Label>
                  <Input
                    id="expense-start-date"
                    type="date"
                    value={draft.subscriptionStartDate}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, subscriptionStartDate: event.target.value }))
                    }
                    className={FIELD_CLASS}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expense-renewal-day">Renueva cada dia</Label>
                  <Input
                    id="expense-renewal-day"
                    type="number"
                    min={1}
                    max={31}
                    value={draft.renewalDay}
                    onChange={(event) => setDraft((current) => ({ ...current, renewalDay: event.target.value }))}
                    className={FIELD_CLASS}
                    placeholder="Ej. 12"
                  />
                </div>
              </>
            ) : null}

            <div className="space-y-2">
              <Label htmlFor="expense-project">Proyecto vinculado</Label>
              <Select
                value={draft.relatedProjectId}
                onValueChange={(value) => setDraft((current) => ({ ...current, relatedProjectId: value }))}
              >
                <SelectTrigger id="expense-project" className={FIELD_CLASS}>
                  <SelectValue placeholder="General" />
                </SelectTrigger>
                <SelectContent className={SELECT_CONTENT_CLASS}>
                  <SelectItem value="none" className={SELECT_ITEM_CLASS}>General</SelectItem>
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
              <Label htmlFor="expense-notes">Notas</Label>
              <Textarea
                id="expense-notes"
                value={draft.notes}
                onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
                className={`min-h-[96px] ${FIELD_CLASS}`}
                placeholder="Contexto o detalle interno"
              />
            </div>
          </div>

          {error ? <p className="text-sm text-rose-300">{error}</p> : null}

          <DialogFooter className="flex flex-col gap-2 border-t border-[#223128] pt-4 sm:flex-row sm:justify-end">
            {isEditing && onDelete ? (
              <Button type="button" variant="destructive" onClick={() => void onDelete()} disabled={isBusy} className="sm:mr-auto focus-visible:ring-rose-300/28 focus-visible:ring-offset-[#07161b]">
                Archivar gasto
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isBusy}
              className="border-[#223128] bg-[#14181b] text-white hover:border-[#1ed760]/28 hover:bg-[#1a1f22] hover:text-white focus-visible:ring-[#1ed760]/24 focus-visible:ring-offset-[#050607]"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={isBusy}
              className="border border-[#1ed760]/30 bg-[linear-gradient(135deg,#1ed760_0%,#16a34a_100%)] text-[#06110a] shadow-[0_10px_24px_rgba(30,215,96,0.22)] hover:brightness-105 focus-visible:ring-[#1ed760]/28 focus-visible:ring-offset-[#050607]"
            >
              {isBusy ? "Guardando..." : isEditing ? "Guardar cambios" : "Crear gasto"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
