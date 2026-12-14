import { useMemo, useState } from "react";
import {
  Archive,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  CircleAlert,
  HandCoins,
  Landmark,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDate } from "../_lib/format";
import {
  FinanceExchangeRateInfo,
  FinanceSnapshot,
  PipelineFinanceExpense,
  PipelineFinanceExpenseInsertInput,
  PipelineFinanceHosting,
  PipelineFinanceLog,
  PipelineFinanceReserve,
  PipelineFinanceReserveInsertInput,
  PipelineLead,
  PipelineProject,
} from "../_lib/types";
import { FinanceExpenseDialog } from "./FinanceExpenseDialog";
import { FinanceReserveDialog } from "./FinanceReserveDialog";

type FinanceSection = "overview" | "expenses" | "collections" | "variables" | "logs";

interface FinanceViewProps {
  leads: PipelineLead[];
  projects: PipelineProject[];
  expenses: PipelineFinanceExpense[];
  archivedExpenses: PipelineFinanceExpense[];
  reserves: PipelineFinanceReserve[];
  archivedReserves: PipelineFinanceReserve[];
  logs: PipelineFinanceLog[];
  hosting: PipelineFinanceHosting[];
  exchangeRateInfo: FinanceExchangeRateInfo;
  financeSnapshot?: FinanceSnapshot;
  section: FinanceSection;
  isSubmitting?: boolean;
  onCreateExpense: (payload: PipelineFinanceExpenseInsertInput) => Promise<unknown>;
  onUpdateExpense: (expenseId: string, payload: PipelineFinanceExpenseInsertInput) => Promise<unknown>;
  onDeleteExpense: (expenseId: string) => Promise<unknown>;
  onRestoreExpense: (expenseId: string) => Promise<unknown>;
  onCreateReserve: (payload: PipelineFinanceReserveInsertInput) => Promise<unknown>;
  onUpdateReserve: (reserveId: string, payload: PipelineFinanceReserveInsertInput) => Promise<unknown>;
  onDeleteReserve: (reserveId: string) => Promise<unknown>;
  onRestoreReserve: (reserveId: string) => Promise<unknown>;
  onRevertLog: (logId: string) => Promise<unknown>;
}

interface CollectionItem {
  id: string;
  clientName: string;
  kind: "pipeline" | "hosting";
  amountCop: number;
  dueDate: string | null;
  notes: string;
  ownerLabel: string;
  relatedProjectName: string | null;
}

const PAGE_PANEL_CLASS =
  "overflow-hidden rounded-[28px] border border-[#223128] bg-[linear-gradient(145deg,#101314_0%,#14191b_48%,#0d0f10_100%)] shadow-[0_22px_80px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.04)]";
const SECTION_CARD_CLASS =
  "rounded-[24px] border border-[#223128] bg-[linear-gradient(150deg,#171b1d_0%,#111416_45%,#161a1c_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]";
const METRIC_CARD_CLASS =
  "rounded-[22px] border border-[#223128] bg-[linear-gradient(148deg,#171b1d_0%,#101314_54%,#15191b_100%)] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]";
const INNER_CARD_CLASS =
  "rounded-[22px] border border-[#223128] bg-[linear-gradient(148deg,#14181a_0%,#0f1214_100%)] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]";
const PILL_BUTTON_CLASS =
  "border-[#223128] bg-[#121517] text-white hover:border-[#1ed760]/30 hover:bg-[#171b1d]";

const MOJIBAKE_REPLACEMENTS: Array<[string, string]> = [
  ["ÃƒÆ’Ã‚Â¡", "á"],
  ["ÃƒÆ’Ã‚Â©", "é"],
  ["ÃƒÆ’Ã‚Â­", "í"],
  ["ÃƒÆ’Ã‚Â³", "ó"],
  ["ÃƒÆ’Ã‚Âº", "ú"],
  ["ÃƒÆ’Ã‚Â±", "ñ"],
  ["ÃƒÆ’Ã¢â‚¬Å“", "Ó"],
  ["ÃƒÂ¡", "á"],
  ["ÃƒÂ©", "é"],
  ["ÃƒÂ­", "í"],
  ["ÃƒÂ³", "ó"],
  ["ÃƒÂº", "ú"],
  ["ÃƒÂ±", "ñ"],
  ["Ãƒâ€œ", "Ó"],
  ["Ã¡", "á"],
  ["Ã©", "é"],
  ["Ã­", "í"],
  ["Ã³", "ó"],
  ["Ãº", "ú"],
  ["Ã±", "ñ"],
  ["Ã“", "Ó"],
  ["Â¿", "¿"],
  ["Â¡", "¡"],
];

const EMPTY_FINANCE_SNAPSHOT: FinanceSnapshot = {
  freeCash: 0,
  totalCollected: 0,
  pipelineCollected: 0,
  hostingCollected: 0,
  pendingCollection: 0,
  restrictedMoney: 0,
  reservedDomain: 0,
  reservedHosting: 0,
  reservedLovable: 0,
  reservedChatgpt: 0,
  reservedOperations: 0,
  monthlyFixedExpenses: 0,
  estimatedProfit: 0,
  hostingIncomeMonthly: 0,
  hostingIncomeMonthlyUsd: 0,
  lovableCoverageRatio: 0,
  lovableCoverageGap: 0,
  upcomingCount: 0,
  activeAlertsCount: 0,
  fixedCostsCovered: true,
  activeRecurringClients: 0,
  expensesTrackedCount: 0,
  exchangeRateUsdToCop: 0,
  chatgptMonthlyCost: 0,
  lovableMonthlyCost: 0,
  lovableReservedMonths: 0,
  chatgptReservedMonths: 0,
  alerts: [],
  upcomingItems: [],
  statusCounts: [],
};

function formatMoneyByCurrency(amount: number, currency: "COP" | "USD"): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency,
    currencyDisplay: "code",
    minimumFractionDigits: currency === "USD" ? 2 : 0,
    maximumFractionDigits: currency === "USD" ? 2 : 0,
  })
    .format(amount)
    .replace(/\u00A0/g, " ");
}

function formatCompactDate(value: string | null | undefined): string {
  if (!value) {
    return "Sin fecha";
  }

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return "Sin fecha";
  }

  return new Intl.DateTimeFormat("es-CO", {
    day: "2-digit",
    month: "short",
  }).format(date);
}

function getDaysUntil(dateString: string | null | undefined): number | null {
  if (!dateString) {
    return null;
  }

  const current = new Date();
  current.setHours(0, 0, 0, 0);
  const target = new Date(`${dateString.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(target.getTime())) {
    return null;
  }

  return Math.round((target.getTime() - current.getTime()) / 86400000);
}

function addMonths(dateString: string, months: number): string | null {
  const base = new Date(`${dateString.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(base.getTime())) {
    return null;
  }

  base.setMonth(base.getMonth() + months);
  return base.toISOString().slice(0, 10);
}

function getReserveCoveredUntil(reserve: PipelineFinanceReserve): string | null {
  if (reserve.renewalDate) {
    return reserve.renewalDate;
  }

  if (reserve.coverageStartDate && reserve.coverageMonths) {
    return addMonths(reserve.coverageStartDate, reserve.coverageMonths);
  }

  return null;
}

function getExpenseMonthlyAmount(expense: PipelineFinanceExpense): number {
  if (expense.frequency === "annual") {
    return expense.amount / 12;
  }

  return expense.amount;
}

function convertBetweenCurrencies(
  amount: number,
  from: "COP" | "USD",
  to: "COP" | "USD",
  usdToCopRate: number,
): number {
  if (from === to) {
    return amount;
  }

  if (from === "USD" && to === "COP") {
    return amount * usdToCopRate;
  }

  if (from === "COP" && to === "USD") {
    return usdToCopRate > 0 ? amount / usdToCopRate : 0;
  }

  return amount;
}

function getCollectionTone(daysUntil: number | null): "critical" | "warning" | "neutral" {
  if (daysUntil === null) {
    return "neutral";
  }

  if (daysUntil < 0) {
    return "critical";
  }

  if (daysUntil <= 7) {
    return "warning";
  }

  return "neutral";
}

function StatusPill({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "critical" | "warning" | "positive";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium",
        tone === "critical" && "border-rose-400/28 bg-rose-500/10 text-rose-100",
        tone === "warning" && "border-amber-300/24 bg-amber-500/10 text-amber-100",
        tone === "positive" && "border-[#1ed760]/25 bg-[#1ed760]/12 text-[#a7f3bf]",
        tone === "neutral" && "border-[#223128] bg-[#111416] text-white/66",
      )}
    >
      {label}
    </span>
  );
}

function EmptyBlock({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-[22px] border border-dashed border-[#223128] bg-[#101314] px-4 py-5 text-sm text-white/58">
      <p className="font-medium text-white/84">{title}</p>
      <p className="mt-1">{description}</p>
    </div>
  );
}

function normalizeVisibleText(value: string): string {
  let normalized = value;
  let previous = "";

  while (normalized !== previous) {
    previous = normalized;
    for (const [from, to] of MOJIBAKE_REPLACEMENTS) {
      normalized = normalized.split(from).join(to);
    }
  }

  return normalized;
}

function getFinanceLogActionLabel(action: PipelineFinanceLog["action"]): string {
  switch (action) {
    case "create":
      return "Creado";
    case "update":
      return "Editado";
    case "archive":
      return "Archivado";
    case "restore":
      return "Restaurado";
    case "revert":
      return "Revertido";
    default:
      return "Cambio";
  }
}

function getFinanceLogEntityLabel(entityType: PipelineFinanceLog["entityType"]): string {
  switch (entityType) {
    case "expense":
      return "Gasto";
    case "reserve":
      return "Bolsillo";
    case "hosting":
      return "Hosting";
    case "settings":
      return "Configuracion";
    default:
      return "Operacion";
  }
}

function canRevertFinanceLog(log: PipelineFinanceLog): boolean {
  if (log.revertedAt) {
    return false;
  }

  if (!log.beforeData && !log.afterData) {
    return false;
  }

  return ["create", "update", "archive", "restore"].includes(log.action);
}

export function FinanceView({
  leads,
  projects,
  expenses,
  archivedExpenses,
  reserves,
  archivedReserves,
  logs,
  hosting,
  exchangeRateInfo,
  financeSnapshot,
  section,
  isSubmitting = false,
  onCreateExpense,
  onUpdateExpense,
  onDeleteExpense,
  onRestoreExpense,
  onCreateReserve,
  onUpdateReserve,
  onDeleteReserve,
  onRestoreReserve,
  onRevertLog,
}: FinanceViewProps) {
  const snapshot = financeSnapshot ?? EMPTY_FINANCE_SNAPSHOT;
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<PipelineFinanceExpense | null>(null);
  const [reserveDialogOpen, setReserveDialogOpen] = useState(false);
  const [reserveToEdit, setReserveToEdit] = useState<PipelineFinanceReserve | null>(null);
  const [expandedPocketIds, setExpandedPocketIds] = useState<Record<string, boolean>>({});
  const [monthsDraftByPocket, setMonthsDraftByPocket] = useState<Record<string, string>>({});
  const [archivedPanelOpen, setArchivedPanelOpen] = useState<Record<string, boolean>>({});

  const projectMap = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects]);
  const projectByLeadId = useMemo(() => new Map(projects.map((project) => [project.leadId, project])), [projects]);

  const subscriptionExpenses = useMemo(
    () =>
      expenses
        .filter((expense) => expense.frequency !== "one_time")
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name)),
    [expenses],
  );

  const variableExpenses = useMemo(
    () =>
      expenses
        .filter((expense) => expense.frequency === "one_time")
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name)),
    [expenses],
  );

  const pockets = useMemo(
    () =>
      reserves
        .slice()
        .sort((a, b) => {
          const aHasExpense = a.expenseId ? 0 : 1;
          const bHasExpense = b.expenseId ? 0 : 1;
          return aHasExpense - bHasExpense || a.clientName.localeCompare(b.clientName);
        }),
    [reserves],
  );

  const pocketByExpenseId = useMemo(() => {
    const map = new Map<string, PipelineFinanceReserve>();
    for (const reserve of pockets) {
      if (reserve.expenseId && !map.has(reserve.expenseId)) {
        map.set(reserve.expenseId, reserve);
      }
    }
    return map;
  }, [pockets]);

  const internalPockets = useMemo(() => pockets.filter((reserve) => !reserve.expenseId), [pockets]);
  const archivedExpenseIds = useMemo(() => new Set(archivedExpenses.map((expense) => expense.id)), [archivedExpenses]);
  const archivedSubscriptionExpenses = useMemo(
    () => archivedExpenses.filter((expense) => expense.frequency !== "one_time"),
    [archivedExpenses],
  );
  const archivedVariableExpenses = useMemo(
    () => archivedExpenses.filter((expense) => expense.frequency === "one_time"),
    [archivedExpenses],
  );
  const archivedVisibleReserves = useMemo(
    () =>
      archivedReserves.filter((reserve) => !reserve.expenseId || !archivedExpenseIds.has(reserve.expenseId)),
    [archivedExpenseIds, archivedReserves],
  );

  const dueSoonSubscriptions = useMemo(
    () =>
      subscriptionExpenses.filter((expense) => {
        if (expense.status === "paused") {
          return false;
        }

        const daysUntil = getDaysUntil(expense.date);
        return daysUntil !== null && daysUntil <= 30;
      }),
    [subscriptionExpenses],
  );

  const variableCostsThisMonth = useMemo(() => {
    const now = new Date();
    const month = now.getMonth();
    const year = now.getFullYear();
    return variableExpenses.reduce((acc, expense) => {
      const target = new Date(`${expense.date}T00:00:00`);
      if (Number.isNaN(target.getTime()) || target.getMonth() !== month || target.getFullYear() !== year) {
        return acc;
      }

      const amountCop =
        expense.currency === "COP" ? expense.amount : expense.amount * exchangeRateInfo.rate;
      return acc + amountCop;
    }, 0);
  }, [exchangeRateInfo.rate, variableExpenses]);

  const dueSoonPocketCount = useMemo(
    () =>
      pockets.filter((reserve) => {
        const daysUntil = getDaysUntil(getReserveCoveredUntil(reserve));
        return daysUntil !== null && daysUntil <= 30;
      }).length,
    [pockets],
  );

  const collectionItems = useMemo<CollectionItem[]>(() => {
    const leadItems: CollectionItem[] = leads
      .filter((lead) => lead.estado === "Cerrado Ganado" && (lead.saldoPendiente ?? 0) > 0)
      .map((lead) => {
        const relatedProject = projectByLeadId.get(lead.id) ?? null;
        return {
          id: `lead-${lead.id}`,
          clientName: lead.nombreNegocio,
          kind: "pipeline",
          amountCop: lead.saldoPendiente ?? 0,
          dueDate: relatedProject?.fechaEntregaEstimada ?? null,
          notes: lead.notes || "Cobro pendiente del pipeline comercial.",
          ownerLabel: lead.vendedor || "Sin responsable",
          relatedProjectName: relatedProject?.cliente ?? null,
        };
      });

    const hostingItems: CollectionItem[] = hosting
      .filter((item) => item.paymentStatus !== "paid")
      .map((item) => ({
        id: `hosting-${item.id}`,
        clientName: item.clientName,
        kind: "hosting",
        amountCop:
          item.currency === "COP" ? item.amountCharged : item.amountCharged * exchangeRateInfo.rate,
        dueDate: item.renewalDate,
        notes:
          item.paymentStatus === "overdue"
            ? "Hosting vencido y aun sin pago."
            : "Cobro de hosting programado pendiente.",
        ownerLabel: "Ingreso recurrente",
        relatedProjectName: item.relatedProjectId ? projectMap.get(item.relatedProjectId)?.cliente ?? null : null,
      }));

    return [...leadItems, ...hostingItems].sort((a, b) => (a.dueDate ?? "9999-12-31").localeCompare(b.dueDate ?? "9999-12-31"));
  }, [exchangeRateInfo.rate, hosting, leads, projectByLeadId, projectMap]);

  const overdueCollections = useMemo(
    () => collectionItems.filter((item) => (getDaysUntil(item.dueDate) ?? 999) < 0),
    [collectionItems],
  );
  const thisWeekCollections = useMemo(
    () =>
      collectionItems.filter((item) => {
        const daysUntil = getDaysUntil(item.dueDate);
        return daysUntil !== null && daysUntil >= 0 && daysUntil <= 7;
      }),
    [collectionItems],
  );
  const scheduledCollections = useMemo(
    () =>
      collectionItems.filter((item) => {
        const daysUntil = getDaysUntil(item.dueDate);
        return daysUntil !== null && daysUntil > 7;
      }),
    [collectionItems],
  );
  const undatedCollections = useMemo(
    () => collectionItems.filter((item) => !item.dueDate),
    [collectionItems],
  );

  const projectedCashAfterCommitted = useMemo(() => {
    const dueSoonCop = dueSoonSubscriptions.reduce((acc, expense) => {
      const amountCop = expense.currency === "COP" ? expense.amount : expense.amount * exchangeRateInfo.rate;
      return acc + amountCop;
    }, 0);
    return snapshot.freeCash - dueSoonCop;
  }, [dueSoonSubscriptions, exchangeRateInfo.rate, snapshot.freeCash]);

  const handleOpenNewSubscription = () => {
    setExpenseToEdit(null);
    setExpenseDialogOpen(true);
  };

  const handleOpenNewVariable = () => {
    setExpenseToEdit(null);
    setExpenseDialogOpen(true);
  };

  const handleOpenEditExpense = (expense: PipelineFinanceExpense) => {
    setExpenseToEdit(expense);
    setExpenseDialogOpen(true);
  };

  const handleOpenNewPocket = () => {
    setReserveToEdit(null);
    setReserveDialogOpen(true);
  };

  const handleOpenEditPocket = (reserve: PipelineFinanceReserve) => {
    setReserveToEdit(reserve);
    setReserveDialogOpen(true);
  };

  const handleDeleteExpenseDialog = async () => {
    if (!expenseToEdit) {
      return;
    }

    await onDeleteExpense(expenseToEdit.id);
    setExpenseDialogOpen(false);
    setExpenseToEdit(null);
  };

  const handleDeleteReserveDialog = async () => {
    if (!reserveToEdit) {
      return;
    }

    await onDeleteReserve(reserveToEdit.id);
    setReserveDialogOpen(false);
    setReserveToEdit(null);
  };

  const handleSaveExpense = async (payload: PipelineFinanceExpenseInsertInput) => {
    if (expenseToEdit) {
      await onUpdateExpense(expenseToEdit.id, payload);
      return;
    }

    await onCreateExpense(payload);
  };

  const handleSaveReserve = async (payload: PipelineFinanceReserveInsertInput) => {
    if (reserveToEdit) {
      await onUpdateReserve(reserveToEdit.id, payload);
      return;
    }

    await onCreateReserve(payload);
  };

  const handleTogglePocket = (reserveId: string) => {
    setExpandedPocketIds((current) => ({ ...current, [reserveId]: !current[reserveId] }));
  };

  const handleToggleArchivedPanel = (panelId: string) => {
    setArchivedPanelOpen((current) => ({ ...current, [panelId]: !current[panelId] }));
  };

  const handleAddPocketMonths = async (expense: PipelineFinanceExpense, months: number) => {
    const monthsToAdd = Math.max(1, Math.floor(months));
    const reserve = pocketByExpenseId.get(expense.id) ?? null;
    const coverageStartDate = expense.subscriptionStartDate ?? expense.date;
    if (!coverageStartDate) {
      return;
    }

    const monthlyAmount = getExpenseMonthlyAmount(expense);
    const reserveCurrency = reserve?.currency ?? expense.currency;
    const currentCoveredUntil = reserve ? getReserveCoveredUntil(reserve) : null;
    const entryStartDate = currentCoveredUntil ?? reserve?.coverageStartDate ?? coverageStartDate;
    const nextCoveredUntil = addMonths(entryStartDate, monthsToAdd);
    if (!nextCoveredUntil) {
      return;
    }

    const amountToAdd = convertBetweenCurrencies(monthlyAmount * monthsToAdd, expense.currency, reserveCurrency, exchangeRateInfo.rate);
    const historyEntry = {
      id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}`,
      createdAt: new Date().toISOString(),
      amount: Number(amountToAdd.toFixed(2)),
      currency: reserveCurrency,
      monthsAdded: monthsToAdd,
      coverageStartDate: entryStartDate,
      coverageEndDate: nextCoveredUntil,
      note: `Cobertura agregada por ${monthsToAdd} mes(es).`,
    };

    if (reserve) {
      await onUpdateReserve(reserve.id, {
        clientName: reserve.clientName,
        reserveType: reserve.reserveType,
        expenseId: reserve.expenseId,
        amount: Number((reserve.amount + amountToAdd).toFixed(2)),
        currency: reserve.currency,
        coverageStartDate,
        coverageMonths: (reserve.coverageMonths ?? 0) + monthsToAdd,
        renewalDate: nextCoveredUntil,
        status: reserve.status,
        notes: reserve.notes,
        relatedProjectId: reserve.relatedProjectId,
        history: [historyEntry, ...reserve.history],
      });
    } else {
      await onCreateReserve({
        clientName: expense.name,
        reserveType: "subscription",
        expenseId: expense.id,
        amount: Number(amountToAdd.toFixed(2)),
        currency: reserveCurrency,
        coverageStartDate,
        coverageMonths: monthsToAdd,
        renewalDate: nextCoveredUntil,
        status: "reserved",
        notes: expense.notes || `Cobertura para ${expense.name}.`,
        relatedProjectId: expense.relatedProjectId,
        history: [historyEntry],
      });
    }

    setMonthsDraftByPocket((current) => ({ ...current, [expense.id]: "" }));
  };

  const metrics = [
    {
      label: "Caja libre",
      value: formatCurrency(snapshot.freeCash),
      helper: snapshot.freeCash >= 0 ? "Disponible para operar" : "Presion de caja",
      tone: snapshot.freeCash >= 0 ? "text-[#71f2a0]" : "text-rose-300",
      icon: <WalletCards className="h-4 w-4" />,
    },
    {
      label: "Por cobrar",
      value: formatCurrency(snapshot.pendingCollection),
      helper: `${collectionItems.length} cuenta(s) abiertas`,
      tone: "text-white",
      icon: <HandCoins className="h-4 w-4" />,
    },
    {
      label: "Dinero protegido",
      value: formatCurrency(snapshot.restrictedMoney),
      helper: "Fuera de caja libre",
      tone: "text-[#a7f3bf]",
      icon: <ShieldCheck className="h-4 w-4" />,
    },
    {
      label: "Base fija mensual",
      value: formatCurrency(snapshot.monthlyFixedExpenses),
      helper: "Compromiso operativo actual",
      tone: "text-white",
      icon: <Landmark className="h-4 w-4" />,
    },
  ];

  const renderArchivedExpensesPanel = (
    panelId: string,
    title: string,
    description: string,
    items: PipelineFinanceExpense[],
  ) => {
    if (items.length === 0) {
      return null;
    }

    const isOpen = archivedPanelOpen[panelId] ?? false;

    return (
      <div className={`${SECTION_CARD_CLASS} mt-4 p-4 sm:p-5`}>
        <button
          type="button"
          onClick={() => handleToggleArchivedPanel(panelId)}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="rounded-full border border-[#223128] bg-[#121517] p-2 text-[#8fd4a6]">
                <Archive className="h-4 w-4" />
              </div>
              <p className="font-michroma text-sm tracking-[0.22em] text-[#d9ffe3]">{title}</p>
              <StatusPill label={`${items.length}`} tone="neutral" />
            </div>
            <p className="mt-2 text-sm text-white/54">{description}</p>
          </div>
          {isOpen ? <ChevronUp className="h-4 w-4 text-[#8fd4a6]" /> : <ChevronDown className="h-4 w-4 text-[#8fd4a6]" />}
        </button>

        {isOpen ? (
          <div className="mt-4 space-y-3">
            {items.map((expense) => {
              const relatedProject = expense.relatedProjectId ? projectMap.get(expense.relatedProjectId) ?? null : null;
              return (
                <div key={expense.id} className={`${INNER_CARD_CLASS} flex flex-wrap items-start justify-between gap-4`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-medium text-white">{expense.name}</p>
                      <StatusPill label={expense.frequency === "one_time" ? "Variable" : "Fijo"} tone="neutral" />
                      {relatedProject ? <StatusPill label={`Proyecto ${relatedProject.cliente}`} tone="neutral" /> : null}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 text-sm text-white/54">
                      <span>{formatMoneyByCurrency(expense.amount, expense.currency)}</span>
                      <span>{expense.frequency === "one_time" ? `Fecha ${formatCompactDate(expense.date)}` : `Renueva ${formatCompactDate(expense.date)}`}</span>
                      <span>Archivado {formatDate(expense.archivedAt ?? expense.updatedAt)}</span>
                    </div>
                  </div>
                  <Button type="button" variant="outline" className={PILL_BUTTON_CLASS} disabled={isSubmitting} onClick={() => void onRestoreExpense(expense.id)}>
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Restaurar
                  </Button>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  };

  const renderArchivedReservesPanel = (
    panelId: string,
    title: string,
    description: string,
    items: PipelineFinanceReserve[],
  ) => {
    if (items.length === 0) {
      return null;
    }

    const isOpen = archivedPanelOpen[panelId] ?? false;

    return (
      <div className={`${SECTION_CARD_CLASS} mt-4 p-4 sm:p-5`}>
        <button
          type="button"
          onClick={() => handleToggleArchivedPanel(panelId)}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <div className="rounded-full border border-[#223128] bg-[#121517] p-2 text-[#8fd4a6]">
                <Archive className="h-4 w-4" />
              </div>
              <p className="font-michroma text-sm tracking-[0.22em] text-[#d9ffe3]">{title}</p>
              <StatusPill label={`${items.length}`} tone="neutral" />
            </div>
            <p className="mt-2 text-sm text-white/54">{description}</p>
          </div>
          {isOpen ? <ChevronUp className="h-4 w-4 text-[#8fd4a6]" /> : <ChevronDown className="h-4 w-4 text-[#8fd4a6]" />}
        </button>

        {isOpen ? (
          <div className="mt-4 space-y-3">
            {items.map((reserve) => {
              const relatedProject = reserve.relatedProjectId ? projectMap.get(reserve.relatedProjectId) ?? null : null;
              return (
                <div key={reserve.id} className={`${INNER_CARD_CLASS} flex flex-wrap items-start justify-between gap-4`}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate font-medium text-white">{reserve.clientName}</p>
                      <StatusPill label="Bolsillo" tone="neutral" />
                      {relatedProject ? <StatusPill label={`Proyecto ${relatedProject.cliente}`} tone="neutral" /> : null}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 text-sm text-white/54">
                      <span>{formatMoneyByCurrency(reserve.amount, reserve.currency)}</span>
                      <span>Hasta {formatCompactDate(getReserveCoveredUntil(reserve))}</span>
                      <span>Archivado {formatDate(reserve.archivedAt ?? reserve.updatedAt)}</span>
                    </div>
                  </div>
                  <Button type="button" variant="outline" className={PILL_BUTTON_CLASS} disabled={isSubmitting} onClick={() => void onRestoreReserve(reserve.id)}>
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Restaurar
                  </Button>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    );
  };

  const renderControlSection = () => (
    <section className={`${PAGE_PANEL_CLASS} p-5 sm:p-6`}>
      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <div className={`${SECTION_CARD_CLASS} p-5 sm:p-6`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <Badge className="border-[#1ed760]/30 bg-[#1ed760]/10 text-[#b7f7c9] hover:bg-[#1ed760]/10">
                Centro de control
              </Badge>
              <h2 className="mt-4 max-w-3xl text-3xl font-michroma leading-[1.35] tracking-wide text-[#d9ffe3]">
                Controla suscripciones, bolsillos y cobros sin perder de vista la caja real.
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-white/64">
                La lectura prioriza dinero utilizable, compromisos inmediatos, cobertura de herramientas y cobros que aun no han entrado. Todo lo protegido queda fuera de caja libre.
              </p>
            </div>

            <div className={`${INNER_CARD_CLASS} min-w-[260px] max-w-[320px]`}>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#8fd4a6]">Tasa USD / COP</p>
              <p className="mt-3 text-3xl font-semibold text-white">
                {Math.round(exchangeRateInfo.rate).toLocaleString("es-CO")}
              </p>
              <div className="mt-3 space-y-1 text-sm text-white/58">
                <p>{exchangeRateInfo.source}</p>
                <p>{exchangeRateInfo.date ? `Actualizada ${formatDate(exchangeRateInfo.date)}` : "Fecha no disponible"}</p>
                {exchangeRateInfo.isFallback ? <p>Usando referencia interna de respaldo.</p> : null}
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <div className={INNER_CARD_CLASS}>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#8fd4a6]">Presion operativa</p>
              <div className="mt-4 space-y-3">
                <div>
                  <p className="text-sm text-white/56">Caja despues de lo que vence en 30 dias</p>
                  <p className={cn("mt-1 text-2xl font-semibold", projectedCashAfterCommitted >= 0 ? "text-[#84f4ad]" : "text-rose-300")}>
                    {formatCurrency(projectedCashAfterCommitted)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-white/56">Variables registradas este mes</p>
                  <p className="mt-1 text-xl font-semibold text-white">{formatCurrency(variableCostsThisMonth)}</p>
                </div>
              </div>
            </div>

            <div className={INNER_CARD_CLASS}>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#8fd4a6]">Cobertura critica</p>
              <div className="mt-4 space-y-3 text-sm text-white/70">
                <div className="flex items-center justify-between gap-3">
                  <span>Lovable</span>
                  <span className="font-medium text-white">{snapshot.lovableReservedMonths.toFixed(1)} mes(es)</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>ChatGPT</span>
                  <span className="font-medium text-white">{snapshot.chatgptReservedMonths.toFixed(1)} mes(es)</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>Bolsillos que vencen pronto</span>
                  <span className="font-medium text-white">{dueSoonPocketCount}</span>
                </div>
              </div>
            </div>

            <div className={INNER_CARD_CLASS}>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#8fd4a6]">Pendientes inmediatos</p>
              <div className="mt-4 space-y-3 text-sm text-white/70">
                <div className="flex items-center justify-between gap-3">
                  <span>Suscripciones que vencen en 30 dias</span>
                  <span className="font-medium text-white">{dueSoonSubscriptions.length}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>Cobros esta semana</span>
                  <span className="font-medium text-white">{thisWeekCollections.length}</span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span>Alertas abiertas</span>
                  <span className="font-medium text-white">{snapshot.activeAlertsCount}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4">
          <div className={`${SECTION_CARD_CLASS} p-5`}>
            <div className="flex items-center gap-3">
              <div className="rounded-full border border-[#223128] bg-[#121517] p-3 text-[#8ff0b2]">
                <CircleAlert className="h-4 w-4" />
              </div>
              <div>
                <p className="font-michroma text-lg tracking-[0.22em] text-[#d9ffe3]">Alertas</p>
                <p className="text-sm text-white/56">Lo que hoy requiere accion o seguimiento.</p>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {snapshot.alerts.length === 0 ? (
                <EmptyBlock title="Sin alertas activas" description="La lectura financiera no detecta presiones urgentes en este momento." />
              ) : (
                snapshot.alerts.slice(0, 4).map((alert) => (
                  <div key={alert.id} className={`${INNER_CARD_CLASS} space-y-2`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusPill
                        label={alert.tone === "critical" ? "Critica" : alert.tone === "warning" ? "Seguimiento" : "Info"}
                        tone={alert.tone === "critical" ? "critical" : alert.tone === "warning" ? "warning" : "neutral"}
                      />
                      <p className="font-medium text-white">{alert.title}</p>
                    </div>
                    <p className="text-sm leading-6 text-white/62">{alert.description}</p>
                    {alert.amount ? <p className="text-sm font-medium text-white">{formatCurrency(alert.amount)}</p> : null}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className={`${SECTION_CARD_CLASS} p-5`}>
            <div className="flex items-center gap-3">
              <div className="rounded-full border border-[#223128] bg-[#121517] p-3 text-[#8ff0b2]">
                <CalendarDays className="h-4 w-4" />
              </div>
              <div>
                <p className="font-michroma text-lg tracking-[0.22em] text-[#d9ffe3]">Agenda</p>
                <p className="text-sm text-white/56">Vencimientos y renovaciones visibles de una vez.</p>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {snapshot.upcomingItems.length === 0 ? (
                <EmptyBlock title="Nada programado" description="Aun no hay hitos cercanos registrados para las siguientes semanas." />
              ) : (
                snapshot.upcomingItems.slice(0, 5).map((item) => (
                  <div key={item.id} className={`${INNER_CARD_CLASS} flex items-start justify-between gap-4`}>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusPill
                          label={item.kind === "expense" ? "Suscripcion" : item.kind === "reserve" ? "Bolsillo" : "Cobro hosting"}
                          tone={item.tone === "critical" ? "critical" : item.tone === "warning" ? "warning" : "neutral"}
                        />
                        <p className="font-medium text-white">{item.title}</p>
                      </div>
                      <p className="mt-2 text-sm text-white/58">{item.subtitle}</p>
                      <p className="mt-1 text-sm text-white/44">{formatDate(item.dueDate)}</p>
                    </div>
                    <p className="shrink-0 text-sm font-medium text-white">{formatCurrency(item.amount)}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );

  const renderSubscriptionsSection = () => (
    <section className={`${PAGE_PANEL_CLASS} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-michroma text-xl tracking-[0.24em] text-[#d9ffe3]">Gastos fijos</p>
          <p className="mt-2 text-sm text-white/58">
            Cada gasto fijo ya funciona como su propio bolsillo de cobertura, con meses cubiertos e historial dentro del mismo bloque.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleOpenNewSubscription}
          className="border border-[#1ed760]/30 bg-[linear-gradient(135deg,#1ed760_0%,#16a34a_100%)] text-[#06110a] hover:brightness-105"
        >
          <Plus className="mr-2 h-4 w-4" />
          Nuevo fijo
        </Button>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <div className={METRIC_CARD_CLASS}>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#8fd4a6]">Activas</p>
          <p className="mt-3 text-3xl font-semibold text-white">{subscriptionExpenses.filter((item) => item.status !== "paused").length}</p>
          <p className="mt-2 text-sm text-white/56">Suscripciones que hoy afectan la operacion.</p>
        </div>
        <div className={METRIC_CARD_CLASS}>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#8fd4a6]">Base mensual</p>
          <p className="mt-3 text-3xl font-semibold text-white">{formatCurrency(snapshot.monthlyFixedExpenses)}</p>
          <p className="mt-2 text-sm text-white/56">Equivalente mensual de todos los fijos.</p>
        </div>
        <div className={METRIC_CARD_CLASS}>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#8fd4a6]">Vence pronto</p>
          <p className="mt-3 text-3xl font-semibold text-white">{dueSoonSubscriptions.length}</p>
          <p className="mt-2 text-sm text-white/56">Renovaciones o cobros dentro de 30 dias.</p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {subscriptionExpenses.length === 0 ? (
          <EmptyBlock
            title="Sin suscripciones registradas"
            description="Crea primero los gastos fijos para empezar a controlar cobertura y renovaciones."
          />
        ) : (
          subscriptionExpenses.map((expense) => {
            const linkedPocket = pocketByExpenseId.get(expense.id) ?? null;
            const relatedProject = expense.relatedProjectId ? projectMap.get(expense.relatedProjectId) ?? null : null;
            const coveredUntil = linkedPocket ? getReserveCoveredUntil(linkedPocket) : null;
            const daysUntil = getDaysUntil(expense.date);
            const isExpanded = linkedPocket ? Boolean(expandedPocketIds[linkedPocket.id]) : false;
            const monthsDraft = monthsDraftByPocket[expense.id] ?? "";
            const pocketTone = getCollectionTone(getDaysUntil(coveredUntil));
            const monthlyAmount = getExpenseMonthlyAmount(expense);
            const protectedAmount = linkedPocket ? formatMoneyByCurrency(linkedPocket.amount, linkedPocket.currency) : formatMoneyByCurrency(0, expense.currency);

            return (
              <div key={expense.id} className={`${SECTION_CARD_CLASS} p-4 sm:p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-lg font-semibold text-white">{expense.name}</p>
                      <StatusPill
                        label={
                          expense.status === "active"
                            ? "Activa"
                            : expense.status === "pending"
                              ? "Pendiente"
                              : expense.status === "paid"
                                ? "Pagada"
                                : "Pausada"
                        }
                        tone={expense.status === "active" ? "positive" : expense.status === "pending" ? "warning" : "neutral"}
                      />
                      <StatusPill label={expense.frequency === "monthly" ? "Mensual" : "Anual"} tone="neutral" />
                      {relatedProject ? <StatusPill label={`Proyecto ${relatedProject.cliente}`} tone="neutral" /> : null}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/58">
                      <span>{formatMoneyByCurrency(expense.amount, expense.currency)}</span>
                      <span>Renueva {formatCompactDate(expense.date)}</span>
                      <span>Cobertura {formatCompactDate(coveredUntil)}</span>
                      <span>{linkedPocket?.coverageMonths ?? 0} mes(es)</span>
                      <span>Protegido {protectedAmount}</span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <StatusPill
                        label={
                          linkedPocket
                            ? pocketTone === "critical"
                              ? "Cobertura critica"
                              : pocketTone === "warning"
                                ? "Cobertura por revisar"
                                : "Cobertura vigente"
                            : "Sin cobertura todavia"
                        }
                        tone={
                          linkedPocket
                            ? pocketTone === "critical"
                              ? "critical"
                              : pocketTone === "warning"
                                ? "warning"
                                : "positive"
                            : "warning"
                        }
                      />
                      {daysUntil !== null ? (
                        <StatusPill
                          label={daysUntil < 0 ? `Vencio hace ${Math.abs(daysUntil)} dia(s)` : `Vence en ${daysUntil} dia(s)`}
                          tone={daysUntil < 0 ? "critical" : daysUntil <= 7 ? "warning" : "neutral"}
                        />
                      ) : null}
                    </div>
                  </div>

                  <div className="flex min-w-[320px] flex-col gap-3 rounded-2xl border border-[#223128] bg-[#101314] px-4 py-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.2em] text-[#8fd4a6]">Cobertura</p>
                        <p className="mt-2 text-sm text-white/58">
                          {expense.frequency === "annual"
                            ? `${formatMoneyByCurrency(monthlyAmount, expense.currency)} equivalentes por mes`
                            : "Cada carga cubre un mes del gasto fijo"}
                        </p>
                      </div>
                      <Button type="button" variant="outline" className={PILL_BUTTON_CLASS} onClick={() => handleOpenEditExpense(expense)}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Editar
                      </Button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button type="button" variant="outline" className={PILL_BUTTON_CLASS} disabled={isSubmitting} onClick={() => void handleAddPocketMonths(expense, 1)}>
                        +1 mes
                      </Button>
                      <Button type="button" variant="outline" className={PILL_BUTTON_CLASS} disabled={isSubmitting} onClick={() => void handleAddPocketMonths(expense, 3)}>
                        +3 meses
                      </Button>
                      {linkedPocket ? (
                        <Button type="button" variant="outline" className={PILL_BUTTON_CLASS} onClick={() => handleOpenEditPocket(linkedPocket)}>
                          Ajustar
                        </Button>
                      ) : null}
                    </div>

                    <div className="flex gap-2">
                      <Input
                        type="number"
                        min={1}
                        max={24}
                        value={monthsDraft}
                        onChange={(event) =>
                          setMonthsDraftByPocket((current) => ({ ...current, [expense.id]: event.target.value }))
                        }
                        className="border-[#223128] bg-[#111416] text-white [color-scheme:dark]"
                        placeholder="Meses"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        className={PILL_BUTTON_CLASS}
                        disabled={isSubmitting || !monthsDraft}
                        onClick={() => void handleAddPocketMonths(expense, Number(monthsDraft))}
                      >
                        Cubrir
                      </Button>
                    </div>

                    {linkedPocket ? (
                      <button
                        type="button"
                        onClick={() => handleTogglePocket(linkedPocket.id)}
                        className="inline-flex items-center gap-2 text-sm font-medium text-[#93f2b5] transition hover:text-[#c8f8d6]"
                      >
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        Historial
                      </button>
                    ) : null}
                  </div>
                </div>

                {linkedPocket && isExpanded ? (
                  <div className="mt-4 space-y-3 rounded-[22px] border border-[#223128] bg-[#0f1214] px-4 py-4">
                    {linkedPocket.history.length === 0 ? (
                      <EmptyBlock title="Sin historial todavia" description="Cuando agregues meses o ajustes el bolsillo, el rastro quedara aqui." />
                    ) : (
                      linkedPocket.history.map((entry) => (
                        <div key={entry.id} className="flex flex-wrap items-start justify-between gap-4 rounded-[18px] border border-[#223128] bg-[#101314] p-4">
                          <div>
                            <p className="font-medium text-white">
                              {formatMoneyByCurrency(entry.amount, entry.currency)}
                              {entry.monthsAdded ? ` - ${entry.monthsAdded} mes(es)` : ""}
                            </p>
                            <p className="mt-1 text-sm text-white/56">
                              {formatDate(entry.coverageStartDate)} a {formatDate(entry.coverageEndDate)}
                            </p>
                            <p className="mt-1 text-sm text-white/48">{entry.note || "Movimiento registrado."}</p>
                          </div>
                          <p className="text-sm text-white/44">{formatDate(entry.createdAt)}</p>
                        </div>
                      ))
                    )}
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
        {internalPockets.length > 0 ? (
          <div className={`${SECTION_CARD_CLASS} mt-4 p-4 sm:p-5`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-michroma text-sm tracking-[0.22em] text-[#d9ffe3]">Bolsillos manuales</p>
                <p className="mt-2 text-sm text-white/56">
                  Colchones, impuestos y otros destinos internos que no dependen de una suscripcion especifica.
                </p>
              </div>
              <Button type="button" variant="outline" className={PILL_BUTTON_CLASS} onClick={handleOpenNewPocket}>
                <Plus className="mr-2 h-4 w-4" />
                Nuevo bolsillo manual
              </Button>
            </div>

            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {internalPockets.map((reserve) => (
                <div key={reserve.id} className={`${INNER_CARD_CLASS} flex items-start justify-between gap-4`}>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-white">{reserve.clientName}</p>
                      <StatusPill label="Manual" tone="neutral" />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 text-sm text-white/56">
                      <span>{formatMoneyByCurrency(reserve.amount, reserve.currency)}</span>
                      <span>Hasta {formatCompactDate(getReserveCoveredUntil(reserve))}</span>
                    </div>
                  </div>
                  <Button type="button" variant="outline" className={PILL_BUTTON_CLASS} onClick={() => handleOpenEditPocket(reserve)}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Editar
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ) : null}

      {renderArchivedExpensesPanel(
        "fixed-expenses",
        "Fijos archivados",
        "Los gastos fijos archivados salen de caja y cobertura, pero siguen recuperables.",
        archivedSubscriptionExpenses,
      )}
      {renderArchivedReservesPanel(
        "archived-pockets",
        "Bolsillos archivados",
        "Bolsillos manuales o coberturas retiradas que puedes volver a activar despues.",
        archivedVisibleReserves,
      )}
    </section>
  );

  const renderCollectionsColumn = (title: string, description: string, items: CollectionItem[]) => (
    <div className={`${INNER_CARD_CLASS} h-full`}>
      <div className="mb-4">
        <p className="font-michroma text-sm tracking-[0.22em] text-[#d9ffe3]">{title}</p>
        <p className="mt-2 text-sm text-white/52">{description}</p>
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <EmptyBlock title="Sin items" description="No hay cuentas en esta bandeja." />
        ) : (
          items.map((item) => {
            const daysUntil = getDaysUntil(item.dueDate);
            const tone = getCollectionTone(daysUntil);

            return (
              <div key={item.id} className="rounded-[18px] border border-[#223128] bg-[#101314] p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-white">{item.clientName}</p>
                  <StatusPill label={item.kind === "hosting" ? "Hosting" : "Pipeline"} tone="neutral" />
                  {daysUntil !== null ? (
                    <StatusPill
                      label={daysUntil < 0 ? `${Math.abs(daysUntil)} dia(s) vencido` : `${daysUntil} dia(s)`}
                      tone={tone === "critical" ? "critical" : tone === "warning" ? "warning" : "neutral"}
                    />
                  ) : null}
                </div>
                <p className="mt-3 text-2xl font-semibold text-white">{formatCurrency(item.amountCop)}</p>
                <div className="mt-3 space-y-1 text-sm text-white/56">
                  <p>{item.relatedProjectName ? `Proyecto ${item.relatedProjectName}` : item.ownerLabel}</p>
                  <p>{item.dueDate ? `Fecha ${formatDate(item.dueDate)}` : "Sin fecha comprometida"}</p>
                  <p>{item.notes}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  const renderCollectionsSection = () => (
    <section className={`${PAGE_PANEL_CLASS} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-michroma text-xl tracking-[0.24em] text-[#d9ffe3]">Cobros</p>
          <p className="mt-2 text-sm text-white/58">
            Toda la cartera abierta organizada por urgencia para saber que dinero aun no ha entrado a caja.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusPill label={`${collectionItems.length} cuenta(s)`} tone="neutral" />
          <StatusPill label={snapshot.pendingCollection > 0 ? "Caja pendiente" : "Sin cartera"} tone={snapshot.pendingCollection > 0 ? "warning" : "positive"} />
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2 2xl:grid-cols-4">
        {renderCollectionsColumn("Vencidos", "Cobros que ya deberian haber entrado.", overdueCollections)}
        {renderCollectionsColumn("Esta semana", "Cobros que requieren seguimiento inmediato.", thisWeekCollections)}
        {renderCollectionsColumn("Programados", "Cobros con fecha futura clara.", scheduledCollections)}
        {renderCollectionsColumn("Sin fecha", "Cuentas abiertas sin compromiso definido.", undatedCollections)}
      </div>
    </section>
  );

  const renderVariableExpensesSection = () => (
    <section className={`${PAGE_PANEL_CLASS} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-michroma text-xl tracking-[0.24em] text-[#d9ffe3]">Costos variables</p>
          <p className="mt-2 text-sm text-white/58">
            Salidas puntuales, emergencias o pagos no recurrentes que igual deben quedar visibles para no desordenar la caja.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleOpenNewVariable}
          className="border border-[#1ed760]/30 bg-[linear-gradient(135deg,#1ed760_0%,#16a34a_100%)] text-[#06110a] hover:brightness-105"
        >
          <Plus className="mr-2 h-4 w-4" />
          Nuevo costo variable
        </Button>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        <div className={METRIC_CARD_CLASS}>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#8fd4a6]">Registrados</p>
          <p className="mt-3 text-3xl font-semibold text-white">{variableExpenses.length}</p>
          <p className="mt-2 text-sm text-white/56">Items puntuales cargados en el sistema.</p>
        </div>
        <div className={METRIC_CARD_CLASS}>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#8fd4a6]">Este mes</p>
          <p className="mt-3 text-3xl font-semibold text-white">{formatCurrency(variableCostsThisMonth)}</p>
          <p className="mt-2 text-sm text-white/56">Impacto variable detectado en el mes actual.</p>
        </div>
        <div className={METRIC_CARD_CLASS}>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#8fd4a6]">Pendientes</p>
          <p className="mt-3 text-3xl font-semibold text-white">{variableExpenses.filter((item) => item.status === "pending").length}</p>
          <p className="mt-2 text-sm text-white/56">Variables aun no marcados como pagados.</p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {variableExpenses.length === 0 ? (
          <EmptyBlock title="Sin costos variables" description="Registra aqui pagos puntuales para que no se pierdan entre los gastos fijos." />
        ) : (
          variableExpenses.map((expense) => {
            const relatedProject = expense.relatedProjectId ? projectMap.get(expense.relatedProjectId) ?? null : null;
            return (
              <div key={expense.id} className={`${SECTION_CARD_CLASS} p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-xl font-semibold text-white">{expense.name}</p>
                      <StatusPill label={expense.category} tone="neutral" />
                      <StatusPill
                        label={
                          expense.status === "paid"
                            ? "Pagado"
                            : expense.status === "pending"
                              ? "Pendiente"
                              : expense.status === "active"
                                ? "Activo"
                                : "Pausado"
                        }
                        tone={expense.status === "paid" ? "positive" : expense.status === "pending" ? "warning" : "neutral"}
                      />
                      {relatedProject ? <StatusPill label={`Proyecto ${relatedProject.cliente}`} tone="neutral" /> : null}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4 text-sm text-white/58">
                      <span>Fecha {formatDate(expense.date)}</span>
                      <span>{expense.relatedProjectId ? "Vinculado a proyecto" : "General"}</span>
                    </div>
                    {expense.notes ? <p className="mt-4 text-sm leading-6 text-white/52">{expense.notes}</p> : null}
                  </div>

                  <div className="flex min-w-[180px] flex-col items-end gap-3">
                    <p className="text-2xl font-semibold text-white">{formatMoneyByCurrency(expense.amount, expense.currency)}</p>
                    <Button type="button" variant="outline" className={PILL_BUTTON_CLASS} onClick={() => handleOpenEditExpense(expense)}>
                      <Pencil className="mr-2 h-4 w-4" />
                      Editar
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {renderArchivedExpensesPanel(
        "variable-expenses",
        "Variables archivados",
        "Movimientos puntuales retirados de la lectura principal, pero listos para restaurar.",
        archivedVariableExpenses,
      )}
    </section>
  );

  const renderLogsSection = () => (
    <section className={`${PAGE_PANEL_CLASS} p-5 sm:p-6`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-michroma text-xl tracking-[0.24em] text-[#d9ffe3]">Logs operativos</p>
          <p className="mt-2 text-sm text-white/58">
            Historial de cambios que afectaron caja, gastos, bolsillos y control financiero.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusPill label={`${logs.length} evento(s)`} tone="neutral" />
          <StatusPill
            label={`${logs.filter((log) => canRevertFinanceLog(log)).length} reversibles`}
            tone="positive"
          />
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {logs.length === 0 ? (
          <EmptyBlock
            title="Sin logs todavia"
            description="Cuando empieces a crear, editar, archivar o restaurar elementos, el rastro operativo aparecera aqui."
          />
        ) : (
          logs.map((log) => (
            <div key={log.id} className={`${SECTION_CARD_CLASS} p-4 sm:p-5`}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="rounded-full border border-[#223128] bg-[#121517] p-2 text-[#8fd4a6]">
                      <ClipboardList className="h-4 w-4" />
                    </div>
                    <p className="font-medium text-white">{normalizeVisibleText(log.title)}</p>
                    <StatusPill label={getFinanceLogEntityLabel(log.entityType)} tone="neutral" />
                    <StatusPill label={getFinanceLogActionLabel(log.action)} tone={log.action === "archive" ? "warning" : log.action === "restore" || log.action === "revert" ? "positive" : "neutral"} />
                    {log.revertedAt ? <StatusPill label="Ya revertido" tone="positive" /> : null}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-4 text-sm text-white/56">
                    <span>{formatDate(log.createdAt)}</span>
                    {log.amount !== null && log.currency ? (
                      <span>{formatMoneyByCurrency(log.amount, log.currency)}</span>
                    ) : null}
                  </div>

                  <p className="mt-3 text-sm leading-6 text-white/62">{normalizeVisibleText(log.description)}</p>
                </div>

                {canRevertFinanceLog(log) ? (
                  <Button
                    type="button"
                    variant="outline"
                    className={PILL_BUTTON_CLASS}
                    disabled={isSubmitting}
                    onClick={() => void onRevertLog(log.id)}
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Revertir
                  </Button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );

  return (
    <div className="space-y-4 pb-6">
      <section className="grid gap-4 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className={METRIC_CARD_CLASS}>
            <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.24em] text-[#8fd4a6]">
              {metric.icon}
              <span>{metric.label}</span>
            </div>
            <p className={cn("mt-3 text-3xl font-semibold", metric.tone)}>{metric.value}</p>
            <p className="mt-2 text-sm text-white/52">{metric.helper}</p>
          </div>
        ))}
      </section>

      {section === "overview" ? renderControlSection() : null}
      {section === "expenses" ? renderSubscriptionsSection() : null}
      {section === "collections" ? renderCollectionsSection() : null}
      {section === "variables" ? renderVariableExpensesSection() : null}
      {section === "logs" ? renderLogsSection() : null}

      <FinanceExpenseDialog
        open={expenseDialogOpen}
        projects={projects}
        expenseToEdit={expenseToEdit}
        isSubmitting={isSubmitting}
        onOpenChange={(open) => {
          setExpenseDialogOpen(open);
          if (!open) {
            setExpenseToEdit(null);
          }
        }}
        onDelete={expenseToEdit ? handleDeleteExpenseDialog : undefined}
        onSubmit={handleSaveExpense}
      />

      <FinanceReserveDialog
        open={reserveDialogOpen}
        expenses={expenses}
        projects={projects}
        reserveToEdit={reserveToEdit}
        isSubmitting={isSubmitting}
        onOpenChange={(open) => {
          setReserveDialogOpen(open);
          if (!open) {
            setReserveToEdit(null);
          }
        }}
        onDelete={reserveToEdit ? handleDeleteReserveDialog : undefined}
        onSubmit={handleSaveReserve}
      />
    </div>
  );
}

