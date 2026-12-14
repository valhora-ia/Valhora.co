import { useEffect, useMemo, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  bulkUpdateLeads,
  createLead,
  createPipelineTeamTask,
  deletePipelineDemoData,
  deleteLead,
  deletePipelineTeamTask,
  deletePostDelivery,
  deleteProject,
  fetchPipelineLeads,
  fetchPipelinePostDelivery,
  fetchPipelineProjects,
  fetchPipelineTeamTasks,
  getCurrentUser,
  seedPipelineDemoData,
  updateLead,
  updatePostDelivery,
  updateProject,
  updatePipelineTeamTask,
} from "../_server/actions";
import {
  buildFinanceSnapshot,
  FINANCE_CHATGPT_MONTHLY_USD,
  FINANCE_DEFAULT_EXCHANGE_RATE,
  FINANCE_LOVABLE_MONTHLY_USD,
} from "../_lib/finance";
import { computeKpis, filterLeads, filterPostDelivery, filterProjects } from "../_lib/filters";
import {
  BulkLeadPayload,
  FinanceExchangeRateInfo,
  FinanceSnapshot,
  LeadInsertInput,
  LeadUpdateInput,
  PipelineFinanceExpense,
  PipelineFinanceExpenseInsertInput,
  PipelineFinanceExpenseUpdateInput,
  PipelineFinanceHosting,
  PipelineFinanceHostingInsertInput,
  PipelineFinanceHostingUpdateInput,
  PipelineFinanceLog,
  PipelineFinanceMovement,
  PipelineFinanceMovementInsertInput,
  PipelineFinanceMovementUpdateInput,
  PipelineFinanceReserve,
  PipelineFinanceReserveInsertInput,
  PipelineFinanceReserveUpdateInput,
  PipelineFinanceSettings,
  PipelineFinanceSettingsUpdateInput,
  PipelineFilters,
  PipelineLead,
  PipelinePostDelivery,
  PipelineProject,
  PipelineTab,
  PipelineTeamTask,
  PipelineTeamTaskInsertInput,
  PipelineTeamTaskUpdateInput,
  PostDeliveryUpdateInput,
  ProjectUpdateInput,
} from "../_lib/types";

const LEADS_KEY = ["pipeline", "leads"] as const;
const PROJECTS_KEY = ["pipeline", "projects"] as const;
const POST_KEY = ["pipeline", "post-delivery"] as const;
const TEAM_TASKS_KEY = ["pipeline", "team-tasks"] as const;
const FINANCE_EXPENSES_KEY = ["pipeline", "finance-expenses"] as const;
const FINANCE_RESERVES_KEY = ["pipeline", "finance-reserves"] as const;
const FINANCE_HOSTING_KEY = ["pipeline", "finance-hosting"] as const;
const FINANCE_SETTINGS_KEY = ["pipeline", "finance-settings"] as const;
const FINANCE_LOGS_KEY = ["pipeline", "finance-logs"] as const;
const FINANCE_EXCHANGE_RATE_KEY = ["pipeline", "finance-exchange-rate"] as const;
const FINANCE_MOVEMENTS_KEY = FINANCE_EXPENSES_KEY;
const TIMELINE_TASKS_STORAGE_KEY = "pipeline:timeline-team-tasks";
const DEV_TIMELINE_SEED_MARKER_KEY = "pipeline:timeline-team-tasks:dev-cases-v1";
const FINANCE_EXPENSES_STORAGE_KEY = "pipeline:finance:expenses";
const FINANCE_RESERVES_STORAGE_KEY = "pipeline:finance:reserves";
const FINANCE_HOSTING_STORAGE_KEY = "pipeline:finance:hosting";
const FINANCE_SETTINGS_STORAGE_KEY = "pipeline:finance:settings";
type LooseSupabaseResponse = Promise<{ data: unknown; error: { message?: string } | null }>;
type LooseSupabaseQuery = LooseSupabaseResponse & {
  select: (...args: unknown[]) => LooseSupabaseQuery;
  insert: (...args: unknown[]) => LooseSupabaseQuery;
  update: (...args: unknown[]) => LooseSupabaseQuery;
  upsert: (...args: unknown[]) => LooseSupabaseQuery;
  delete: (...args: unknown[]) => LooseSupabaseQuery;
  order: (...args: unknown[]) => LooseSupabaseQuery;
  eq: (...args: unknown[]) => LooseSupabaseQuery;
  limit: (...args: unknown[]) => LooseSupabaseQuery;
  maybeSingle: () => LooseSupabaseResponse;
  single: () => LooseSupabaseResponse;
};
const financeDb = supabase as unknown as {
  from: (table: string) => LooseSupabaseQuery;
};

function normalizeFinanceCategoryFromRemote(category: string): PipelineFinanceExpense["category"] {
  switch (category) {
    case "Dominio":
      return "Dominios";
    case "Operaciones":
      return "Operacion";
    case "Infraestructura":
    case "Otro":
      return "Otros";
    default:
      return category as PipelineFinanceExpense["category"];
  }
}

function normalizeFinanceCategoryToRemote(category: PipelineFinanceExpense["category"]): string {
  switch (category) {
    case "Dominios":
      return "Dominio";
    case "Operacion":
    case "Administrativo":
    case "Retiros socios":
      return "Operaciones";
    case "Otros":
      return "Otro";
    default:
      return category;
  }
}

async function fetchUsdCopExchangeRate(
  fallbackRate: number,
): Promise<FinanceExchangeRateInfo> {
  try {
    const response = await fetch("https://api.frankfurter.dev/v2/rate/USD/COP");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = (await response.json()) as {
      rate?: number;
      date?: string;
      base?: string;
      quote?: string;
    };

    if (typeof payload.rate !== "number" || payload.rate <= 0) {
      throw new Error("Sin tasa valida");
    }

    return {
      rate: payload.rate,
      date: typeof payload.date === "string" ? payload.date : null,
      source: "Frankfurter",
      isFallback: false,
    };
  } catch {
    return {
      rate: fallbackRate,
      date: null,
      source: "Fallback local",
      isFallback: true,
    };
  }
}

function toIsoDateWithOffset(dayOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  return date.toISOString().slice(0, 10);
}

function buildDevTimelineTasks(ownerUserId: string, projects: PipelineProject[]): PipelineTeamTask[] {
  const now = new Date().toISOString();
  const findProjectId = (...clientNames: string[]) =>
    projects.find((project) => clientNames.some((clientName) => project.cliente === clientName))?.id ?? null;

  const jotamfitId = findProjectId("Jotamfit");
  const tierraVivaId = findProjectId("Tierra Viva by Astrid");

  return [
    {
      id: "dev-case-jl-active-linked",
      createdAt: now,
      updatedAt: now,
      ownerUserId,
      title: "Microajustes home",
      responsible: "Juan LeÃƒÆ’Ã‚Â³n",
      startDate: toIsoDateWithOffset(-1),
      endDate: toIsoDateWithOffset(2),
      projectId: jotamfitId,
    },
    {
      id: "dev-case-jl-future-general",
      createdAt: now,
      updatedAt: now,
      ownerUserId,
      title: "QA futura",
      responsible: "Juan LeÃƒÆ’Ã‚Â³n",
      startDate: toIsoDateWithOffset(5),
      endDate: toIsoDateWithOffset(7),
      projectId: null,
    },
    {
      id: "dev-case-sg-past-general",
      createdAt: now,
      updatedAt: now,
      ownerUserId,
      title: "Cierre de checklist",
      responsible: "Santiago Gordillo",
      startDate: toIsoDateWithOffset(-10),
      endDate: toIsoDateWithOffset(-7),
      projectId: null,
    },
    {
      id: "dev-case-cc-active-linked-a",
      createdAt: now,
      updatedAt: now,
      ownerUserId,
      title: "Soporte deploy",
      responsible: "Camilo Contreras",
      startDate: toIsoDateWithOffset(-2),
      endDate: toIsoDateWithOffset(1),
      projectId: tierraVivaId,
    },
    {
      id: "dev-case-cc-active-linked-b",
      createdAt: now,
      updatedAt: now,
      ownerUserId,
      title: "Ajuste comercial",
      responsible: "Camilo Contreras",
      startDate: toIsoDateWithOffset(-3),
      endDate: toIsoDateWithOffset(2),
      projectId: jotamfitId,
    },
    {
      id: "dev-case-cc-active-general",
      createdAt: now,
      updatedAt: now,
      ownerUserId,
      title: "Seguimiento interno",
      responsible: "Camilo Contreras",
      startDate: toIsoDateWithOffset(0),
      endDate: toIsoDateWithOffset(3),
      projectId: null,
    },
  ];
}

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function readStoredJson<T>(storageKey: string, fallback: T): T {
  if (!isBrowser()) {
    return fallback;
  }

  const raw = window.localStorage.getItem(storageKey);
  if (!raw) {
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function readStoredFinanceExpenses(): PipelineFinanceExpense[] {
  const parsed = readStoredJson<any[]>(FINANCE_EXPENSES_STORAGE_KEY, []);
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.filter((item): item is PipelineFinanceExpense => {
    return (
      typeof item?.id === "string" &&
      typeof item?.ownerUserId === "string" &&
      typeof item?.name === "string" &&
      typeof item?.category === "string" &&
      typeof item?.amount === "number" &&
      (item?.currency === "COP" || item?.currency === "USD") &&
      typeof item?.frequency === "string" &&
      typeof item?.status === "string" &&
      typeof item?.date === "string" &&
      (typeof item?.subscriptionStartDate === "string" || item?.subscriptionStartDate === null || item?.subscriptionStartDate === undefined) &&
      (typeof item?.renewalDay === "number" || item?.renewalDay === null || item?.renewalDay === undefined) &&
      typeof item?.notes === "string" &&
      (typeof item?.relatedProjectId === "string" || item?.relatedProjectId === null)
    );
  }).map((item) => ({
    ...item,
    subscriptionStartDate: item.subscriptionStartDate ?? null,
    renewalDay: item.renewalDay ?? null,
  }));
}

function readStoredFinanceReserves(): PipelineFinanceReserve[] {
  const parsed = readStoredJson<any[]>(FINANCE_RESERVES_STORAGE_KEY, []);
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.filter((item): item is PipelineFinanceReserve => {
    return (
      typeof item?.id === "string" &&
      typeof item?.ownerUserId === "string" &&
      typeof item?.clientName === "string" &&
      typeof item?.reserveType === "string" &&
      typeof item?.amount === "number" &&
      (item?.currency === "COP" || item?.currency === "USD") &&
      (typeof item?.expenseId === "string" || item?.expenseId === null || item?.expenseId === undefined) &&
      (typeof item?.coverageStartDate === "string" || item?.coverageStartDate === null || item?.coverageStartDate === undefined) &&
      (typeof item?.coverageMonths === "number" || item?.coverageMonths === null || item?.coverageMonths === undefined) &&
      (typeof item?.renewalDate === "string" || item?.renewalDate === null) &&
      typeof item?.status === "string" &&
      typeof item?.notes === "string" &&
      (typeof item?.relatedProjectId === "string" || item?.relatedProjectId === null) &&
      (Array.isArray(item?.history) || item?.history === undefined)
    );
  }).map((item) => ({
    ...item,
    expenseId: item.expenseId ?? null,
    history: Array.isArray(item.history)
      ? item.history.filter((entry): entry is PipelineFinanceReserve["history"][number] => {
          return (
            typeof entry?.id === "string" &&
            typeof entry?.createdAt === "string" &&
            typeof entry?.amount === "number" &&
            (entry?.currency === "COP" || entry?.currency === "USD") &&
            (typeof entry?.monthsAdded === "number" || entry?.monthsAdded === null || entry?.monthsAdded === undefined) &&
            (typeof entry?.coverageStartDate === "string" || entry?.coverageStartDate === null || entry?.coverageStartDate === undefined) &&
            (typeof entry?.coverageEndDate === "string" || entry?.coverageEndDate === null || entry?.coverageEndDate === undefined) &&
            typeof entry?.note === "string"
          );
        })
      : [],
  }));
}

function readStoredFinanceHosting(): PipelineFinanceHosting[] {
  const parsed = readStoredJson<any[]>(FINANCE_HOSTING_STORAGE_KEY, []);
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed.filter((item): item is PipelineFinanceHosting => {
    return (
      typeof item?.id === "string" &&
      typeof item?.ownerUserId === "string" &&
      typeof item?.clientName === "string" &&
      typeof item?.plan === "string" &&
      typeof item?.amountCharged === "number" &&
      (item?.currency === "COP" || item?.currency === "USD") &&
      typeof item?.startDate === "string" &&
      typeof item?.renewalDate === "string" &&
      typeof item?.paymentStatus === "string" &&
      typeof item?.notes === "string" &&
      (typeof item?.relatedProjectId === "string" || item?.relatedProjectId === null)
    );
  });
}

function readStoredFinanceSettings(): PipelineFinanceSettings {
  const parsed = readStoredJson<Partial<PipelineFinanceSettings>>(FINANCE_SETTINGS_STORAGE_KEY, {});
  return {
    exchangeRateUsdToCop:
      typeof parsed?.exchangeRateUsdToCop === "number" && parsed.exchangeRateUsdToCop > 0
        ? parsed.exchangeRateUsdToCop
        : FINANCE_DEFAULT_EXCHANGE_RATE,
  };
}

function buildDefaultFinanceExpenses(ownerUserId: string): PipelineFinanceExpense[] {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const renewalDay = Number(today.slice(8, 10));

  return [
    {
      id: "finance-default-lovable",
      createdAt: now,
      updatedAt: now,
      ownerUserId,
      name: "Lovable",
      category: "Software",
      amount: FINANCE_LOVABLE_MONTHLY_USD,
      currency: "USD",
      frequency: "monthly",
      status: "active",
      date: today,
      subscriptionStartDate: today,
      renewalDay,
      notes: "Costo base mensual de producto.",
      relatedProjectId: null,
    },
    {
      id: "finance-default-chatgpt",
      createdAt: now,
      updatedAt: now,
      ownerUserId,
      name: "ChatGPT",
      category: "Software",
      amount: FINANCE_CHATGPT_MONTHLY_USD,
      currency: "USD",
      frequency: "monthly",
      status: "active",
      date: today,
      subscriptionStartDate: today,
      renewalDay,
      notes: "Costo base mensual de IA.",
      relatedProjectId: null,
    },
  ];
}

function buildDefaultFinancePockets(ownerUserId: string): PipelineFinanceReserve[] {
  const now = new Date().toISOString();

  return [
    {
      id: "finance-pocket-lovable",
      createdAt: now,
      updatedAt: now,
      ownerUserId,
      clientName: "Bolsillo Lovable",
      reserveType: "subscription",
      expenseId: "finance-default-lovable",
      amount: 0,
      currency: "USD",
      coverageStartDate: null,
      coverageMonths: 0,
      renewalDate: null,
      status: "reserved",
      notes: "Bolsa destinada para cubrir Lovable por meses.",
      relatedProjectId: null,
      history: [],
    },
    {
      id: "finance-pocket-chatgpt",
      createdAt: now,
      updatedAt: now,
      ownerUserId,
      clientName: "Bolsillo ChatGPT",
      reserveType: "subscription",
      expenseId: "finance-default-chatgpt",
      amount: 0,
      currency: "USD",
      coverageStartDate: null,
      coverageMonths: 0,
      renewalDate: null,
      status: "reserved",
      notes: "Bolsa destinada para cubrir ChatGPT por meses.",
      relatedProjectId: null,
      history: [],
    },
  ];
}

function mapFinanceExpenseRow(row: Record<string, unknown>): PipelineFinanceExpense {
  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    archivedAt: row.archived_at ? String(row.archived_at) : null,
    ownerUserId: String(row.owner_user_id),
    name: String(row.name),
    category: normalizeFinanceCategoryFromRemote(String(row.category)),
    amount: Number(row.amount ?? 0),
    currency: String(row.currency) as PipelineFinanceExpense["currency"],
    frequency: String(row.frequency) as PipelineFinanceExpense["frequency"],
    status: String(row.status) as PipelineFinanceExpense["status"],
    date: row.date ? String(row.date) : "",
    subscriptionStartDate: row.subscription_start_date ? String(row.subscription_start_date) : null,
    renewalDay: typeof row.renewal_day === "number" ? row.renewal_day : row.renewal_day ? Number(row.renewal_day) : null,
    notes: String(row.notes ?? ""),
    relatedProjectId: row.related_project_id ? String(row.related_project_id) : null,
  };
}

function mapFinanceReserveRow(
  row: Record<string, unknown>,
  historyRows: Array<Record<string, unknown>>,
): PipelineFinanceReserve {
  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    archivedAt: row.archived_at ? String(row.archived_at) : null,
    ownerUserId: String(row.owner_user_id),
    clientName: String(row.client_name),
    reserveType: String(row.reserve_type) as PipelineFinanceReserve["reserveType"],
    expenseId: row.expense_id ? String(row.expense_id) : null,
    amount: Number(row.amount ?? 0),
    currency: String(row.currency) as PipelineFinanceReserve["currency"],
    coverageStartDate: row.coverage_start_date ? String(row.coverage_start_date) : null,
    coverageMonths:
      typeof row.coverage_months === "number"
        ? row.coverage_months
        : row.coverage_months !== null && row.coverage_months !== undefined
          ? Number(row.coverage_months)
          : null,
    renewalDate: row.renewal_date ? String(row.renewal_date) : null,
    status: String(row.status) as PipelineFinanceReserve["status"],
    notes: String(row.notes ?? ""),
    relatedProjectId: row.related_project_id ? String(row.related_project_id) : null,
    history: historyRows
      .filter((historyRow) => String(historyRow.reserve_id) === String(row.id))
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
      .map((historyRow) => ({
        id: String(historyRow.id),
        createdAt: String(historyRow.created_at),
        amount: Number(historyRow.amount ?? 0),
        currency: String(historyRow.currency) as PipelineFinanceReserve["currency"],
        monthsAdded:
          typeof historyRow.months_added === "number"
            ? historyRow.months_added
            : historyRow.months_added !== null && historyRow.months_added !== undefined
              ? Number(historyRow.months_added)
              : null,
        coverageStartDate: historyRow.coverage_start_date ? String(historyRow.coverage_start_date) : null,
        coverageEndDate: historyRow.coverage_end_date ? String(historyRow.coverage_end_date) : null,
        note: String(historyRow.note ?? ""),
      })),
  };
}

function mapFinanceHostingRow(row: Record<string, unknown>): PipelineFinanceHosting {
  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    archivedAt: row.archived_at ? String(row.archived_at) : null,
    ownerUserId: String(row.owner_user_id),
    clientName: String(row.client_name),
    plan: String(row.plan) as PipelineFinanceHosting["plan"],
    amountCharged: Number(row.amount_charged ?? 0),
    currency: String(row.currency) as PipelineFinanceHosting["currency"],
    startDate: String(row.start_date),
    renewalDate: String(row.renewal_date),
    paymentStatus: String(row.payment_status) as PipelineFinanceHosting["paymentStatus"],
    notes: String(row.notes ?? ""),
    relatedProjectId: row.related_project_id ? String(row.related_project_id) : null,
  };
}

function mapFinanceLogRow(row: Record<string, unknown>): PipelineFinanceLog {
  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    ownerUserId: String(row.owner_user_id),
    entityType: String(row.entity_type) as PipelineFinanceLog["entityType"],
    entityId: row.entity_id ? String(row.entity_id) : null,
    action: String(row.action) as PipelineFinanceLog["action"],
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
    amount:
      row.amount === null || row.amount === undefined
        ? null
        : Number(row.amount),
    currency: row.currency ? (String(row.currency) as PipelineFinanceLog["currency"]) : null,
    beforeData:
      row.before_data && typeof row.before_data === "object"
        ? (row.before_data as Record<string, unknown>)
        : null,
    afterData:
      row.after_data && typeof row.after_data === "object"
        ? (row.after_data as Record<string, unknown>)
        : null,
    revertedAt: row.reverted_at ? String(row.reverted_at) : null,
    revertedByLogId: row.reverted_by_log_id ? String(row.reverted_by_log_id) : null,
  };
}

function toFinanceExpensePayload(ownerUserId: string, input: PipelineFinanceExpenseInsertInput) {
  return {
    owner_user_id: ownerUserId,
    name: input.name,
    category: normalizeFinanceCategoryToRemote(input.category),
    amount: input.amount,
    currency: input.currency,
    frequency: input.frequency,
    status: input.status,
    date: input.date,
    subscription_start_date: input.subscriptionStartDate ?? null,
    renewal_day: input.renewalDay ?? null,
    notes: input.notes?.trim() ?? "",
    related_project_id: input.relatedProjectId ?? null,
  };
}

function toFinanceReservePayload(ownerUserId: string, input: PipelineFinanceReserveInsertInput) {
  return {
    owner_user_id: ownerUserId,
    client_name: input.clientName,
    reserve_type: input.reserveType,
    expense_id: input.expenseId ?? null,
    amount: input.amount,
    currency: input.currency,
    coverage_start_date: input.coverageStartDate ?? null,
    coverage_months: input.coverageMonths ?? null,
    renewal_date: input.renewalDate ?? null,
    status: input.status,
    notes: input.notes?.trim() ?? "",
    related_project_id: input.relatedProjectId ?? null,
  };
}

function toFinanceHistoryPayload(reserveId: string, history: NonNullable<PipelineFinanceReserveInsertInput["history"]>) {
  return history.map((entry) => ({
    id: entry.id,
    reserve_id: reserveId,
    created_at: entry.createdAt,
    amount: entry.amount,
    currency: entry.currency,
    months_added: entry.monthsAdded ?? null,
    coverage_start_date: entry.coverageStartDate ?? null,
    coverage_end_date: entry.coverageEndDate ?? null,
    note: entry.note,
  }));
}

function toFinanceHostingPayload(ownerUserId: string, input: PipelineFinanceHostingInsertInput) {
  return {
    owner_user_id: ownerUserId,
    client_name: input.clientName,
    plan: input.plan,
    amount_charged: input.amountCharged,
    currency: input.currency,
    start_date: input.startDate,
    renewal_date: input.renewalDate,
    payment_status: input.paymentStatus,
    notes: input.notes?.trim() ?? "",
    related_project_id: input.relatedProjectId ?? null,
  };
}

function toFinanceExpenseSnapshot(expense: PipelineFinanceExpense, linkedReserve: PipelineFinanceReserve | null = null) {
  return {
    expense,
    linkedReserve,
  };
}

function toFinanceReserveSnapshot(reserve: PipelineFinanceReserve) {
  return {
    reserve,
  };
}

function toFinanceLogPayload(ownerUserId: string, input: {
  entityType: PipelineFinanceLog["entityType"];
  entityId?: string | null;
  action: PipelineFinanceLog["action"];
  title: string;
  description: string;
  amount?: number | null;
  currency?: PipelineFinanceLog["currency"] | null;
  beforeData?: Record<string, unknown> | null;
  afterData?: Record<string, unknown> | null;
}) {
  return {
    owner_user_id: ownerUserId,
    entity_type: input.entityType,
    entity_id: input.entityId ?? null,
    action: input.action,
    title: input.title,
    description: input.description,
    amount: input.amount ?? null,
    currency: input.currency ?? null,
    before_data: input.beforeData ?? null,
    after_data: input.afterData ?? null,
  };
}

function expenseToUpdateInput(expense: PipelineFinanceExpense): PipelineFinanceExpenseUpdateInput {
  return {
    name: expense.name,
    category: expense.category,
    amount: expense.amount,
    currency: expense.currency,
    frequency: expense.frequency,
    status: expense.status,
    date: expense.date,
    subscriptionStartDate: expense.subscriptionStartDate,
    renewalDay: expense.renewalDay,
    notes: expense.notes,
    relatedProjectId: expense.relatedProjectId,
  };
}

function reserveToUpdateInput(reserve: PipelineFinanceReserve): PipelineFinanceReserveUpdateInput {
  return {
    clientName: reserve.clientName,
    reserveType: reserve.reserveType,
    expenseId: reserve.expenseId,
    amount: reserve.amount,
    currency: reserve.currency,
    coverageStartDate: reserve.coverageStartDate,
    coverageMonths: reserve.coverageMonths,
    renewalDate: reserve.renewalDate,
    status: reserve.status,
    notes: reserve.notes,
    relatedProjectId: reserve.relatedProjectId,
    history: reserve.history,
  };
}

function toFinanceExpenseSeedPayload(expense: Omit<PipelineFinanceExpense, "id">) {
  return {
    created_at: expense.createdAt,
    updated_at: expense.updatedAt,
    owner_user_id: expense.ownerUserId,
    name: expense.name,
    category: normalizeFinanceCategoryToRemote(expense.category),
    amount: expense.amount,
    currency: expense.currency,
    frequency: expense.frequency,
    status: expense.status,
    date: expense.date,
    subscription_start_date: expense.subscriptionStartDate,
    renewal_day: expense.renewalDay,
    notes: expense.notes,
    related_project_id: expense.relatedProjectId,
  };
}

function toFinanceReserveSeedPayload(reserve: Omit<PipelineFinanceReserve, "id">) {
  return {
    created_at: reserve.createdAt,
    updated_at: reserve.updatedAt,
    owner_user_id: reserve.ownerUserId,
    client_name: reserve.clientName,
    reserve_type: reserve.reserveType,
    expense_id: reserve.expenseId,
    amount: reserve.amount,
    currency: reserve.currency,
    coverage_start_date: reserve.coverageStartDate,
    coverage_months: reserve.coverageMonths,
    renewal_date: reserve.renewalDate,
    status: reserve.status,
    notes: reserve.notes,
    related_project_id: reserve.relatedProjectId,
  };
}

function toFinanceHostingSeedPayload(hosting: PipelineFinanceHosting) {
  return {
    id: hosting.id,
    created_at: hosting.createdAt,
    updated_at: hosting.updatedAt,
    owner_user_id: hosting.ownerUserId,
    client_name: hosting.clientName,
    plan: hosting.plan,
    amount_charged: hosting.amountCharged,
    currency: hosting.currency,
    start_date: hosting.startDate,
    renewal_date: hosting.renewalDate,
    payment_status: hosting.paymentStatus,
    notes: hosting.notes,
    related_project_id: hosting.relatedProjectId,
  };
}

async function fetchFinanceExpenses(): Promise<PipelineFinanceExpense[]> {
  const { data, error } = await financeDb
    .from("pipeline_finance_expenses")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("No se pudieron leer los gastos fijos.");
  }

  return ((data ?? []) as Array<Record<string, unknown>>).map(mapFinanceExpenseRow);
}

async function fetchFinanceReserves(): Promise<PipelineFinanceReserve[]> {
  const [{ data: reserveData, error: reserveError }, { data: historyData, error: historyError }] = await Promise.all([
    financeDb.from("pipeline_finance_reserves").select("*").order("created_at", { ascending: false }),
    financeDb.from("pipeline_finance_reserve_history").select("*").order("created_at", { ascending: false }),
  ]);

  if (reserveError || historyError) {
    throw new Error("No se pudieron leer los bolsillos.");
  }

  const historyRows = (historyData ?? []) as Array<Record<string, unknown>>;
  return ((reserveData ?? []) as Array<Record<string, unknown>>).map((row) => mapFinanceReserveRow(row, historyRows));
}

async function fetchFinanceReserveById(reserveId: string): Promise<PipelineFinanceReserve> {
  const [{ data: reserveData, error: reserveError }, { data: historyData, error: historyError }] = await Promise.all([
    financeDb.from("pipeline_finance_reserves").select("*").eq("id", reserveId).single(),
    financeDb.from("pipeline_finance_reserve_history").select("*").eq("reserve_id", reserveId).order("created_at", { ascending: false }),
  ]);

  if (reserveError || historyError || !reserveData) {
    throw new Error("No se pudo leer el bolsillo.");
  }

  return mapFinanceReserveRow(reserveData as Record<string, unknown>, (historyData ?? []) as Array<Record<string, unknown>>);
}

async function fetchFinanceHosting(): Promise<PipelineFinanceHosting[]> {
  const { data, error } = await financeDb
    .from("pipeline_finance_hosting")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error("No se pudieron leer los registros de hosting.");
  }

  return ((data ?? []) as Array<Record<string, unknown>>).map(mapFinanceHostingRow);
}

async function fetchFinanceSettings(): Promise<PipelineFinanceSettings> {
  const { data, error } = await financeDb
    .from("pipeline_finance_settings")
    .select("*")
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error("No se pudo leer la configuracion financiera.");
  }

  return {
    exchangeRateUsdToCop:
      data && Number((data as Record<string, unknown>).exchange_rate_usd_to_cop) > 0
        ? Number((data as Record<string, unknown>).exchange_rate_usd_to_cop)
        : FINANCE_DEFAULT_EXCHANGE_RATE,
  };
}

async function fetchFinanceLogs(): Promise<PipelineFinanceLog[]> {
  const { data, error } = await financeDb
    .from("pipeline_finance_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    const message = (error.message ?? "").toLowerCase();
    if (message.includes("pipeline_finance_logs") || message.includes("does not exist") || message.includes("not found")) {
      return [];
    }

    throw new Error("No se pudieron leer los logs financieros.");
  }

  return ((data ?? []) as Array<Record<string, unknown>>).map(mapFinanceLogRow);
}

async function createFinanceLogEntry(
  ownerUserId: string,
  input: Parameters<typeof toFinanceLogPayload>[1],
): Promise<PipelineFinanceLog | null> {
  const { data, error } = await financeDb
    .from("pipeline_finance_logs")
    .insert(toFinanceLogPayload(ownerUserId, input))
    .select("*")
    .single();

  if (error) {
    const message = (error.message ?? "").toLowerCase();
    if (message.includes("pipeline_finance_logs") || message.includes("does not exist") || message.includes("not found")) {
      console.warn("Finance logs table is not available yet.");
      return null;
    }

    console.warn("Finance log insert failed", error);
    return null;
  }

  return mapFinanceLogRow(data as Record<string, unknown>);
}

async function ensureFinanceBootstrap(userId: string): Promise<boolean> {
  const [
    { data: settingsRow, error: settingsError },
    { data: expenseRows, error: expenseError },
    { data: reserveRows, error: reserveError },
    { data: hostingRows, error: hostingError },
  ] = await Promise.all([
    financeDb.from("pipeline_finance_settings").select("id, owner_user_id").eq("owner_user_id", userId).maybeSingle(),
    financeDb.from("pipeline_finance_expenses").select("id, name"),
    financeDb.from("pipeline_finance_reserves").select("id"),
    financeDb.from("pipeline_finance_hosting").select("id"),
  ]);

  if (settingsError || expenseError || reserveError || hostingError) {
    throw new Error("No se pudo preparar Valhora Finance en Supabase.");
  }

  let didMutate = false;
  const expenseIdBySeedKey = new Map<string, string>();

  for (const row of (expenseRows ?? []) as Array<Record<string, unknown>>) {
    const expenseId = String(row.id ?? "");
    const expenseName = String(row.name ?? "");
    if (!expenseId) {
      continue;
    }

    if (expenseName === "Lovable") {
      expenseIdBySeedKey.set("finance-default-lovable", expenseId);
    }

    if (expenseName === "ChatGPT") {
      expenseIdBySeedKey.set("finance-default-chatgpt", expenseId);
    }
  }

  if (!settingsRow) {
    const localSettings = readStoredFinanceSettings();
    const { error } = await financeDb.from("pipeline_finance_settings").insert({
      owner_user_id: userId,
      exchange_rate_usd_to_cop: localSettings.exchangeRateUsdToCop,
    });
    if (error) {
      throw new Error("No se pudo crear la configuracion inicial de Finance.");
    }
    didMutate = true;
  }

  if (((expenseRows ?? []) as unknown[]).length === 0) {
    const seededExpenses = buildDefaultFinanceExpenses(userId);

    if (seededExpenses.length > 0) {
      const { data: insertedExpenses, error } = await financeDb
        .from("pipeline_finance_expenses")
        .insert(
          seededExpenses.map(({ id: _id, ...expense }) => ({
            ...toFinanceExpenseSeedPayload(expense),
          })),
        )
        .select("id, name");
      if (error) {
        throw new Error("No se pudieron crear los gastos base de Finance.");
      }

      for (const row of (insertedExpenses ?? []) as Array<Record<string, unknown>>) {
        const expenseId = String(row.id ?? "");
        const expenseName = String(row.name ?? "");
        if (!expenseId) {
          continue;
        }

        if (expenseName === "Lovable") {
          expenseIdBySeedKey.set("finance-default-lovable", expenseId);
        }

        if (expenseName === "ChatGPT") {
          expenseIdBySeedKey.set("finance-default-chatgpt", expenseId);
        }
      }

      didMutate = true;
    }
  }

  if (((reserveRows ?? []) as unknown[]).length === 0) {
    const seededReserves = buildDefaultFinancePockets(userId);

    if (seededReserves.length > 0) {
      const { error } = await financeDb
        .from("pipeline_finance_reserves")
        .insert(
          seededReserves.map(({ id: _id, expenseId, ...reserve }) => ({
            ...toFinanceReserveSeedPayload({
              ...reserve,
              expenseId: expenseId ? expenseIdBySeedKey.get(expenseId) ?? null : null,
            }),
          })),
        );
      if (error) {
        throw new Error("No se pudieron crear los bolsillos base de Finance.");
      }

      const historyEntries = seededReserves.flatMap((reserve) =>
        reserve.history.map((entry) => ({
          id: entry.id,
          reserve_id: reserve.id,
          created_at: entry.createdAt,
          amount: entry.amount,
          currency: entry.currency,
          months_added: entry.monthsAdded,
          coverage_start_date: entry.coverageStartDate,
          coverage_end_date: entry.coverageEndDate,
          note: entry.note,
        })),
      );

      if (historyEntries.length > 0) {
        const { error: historyError } = await financeDb
          .from("pipeline_finance_reserve_history")
          .insert(historyEntries);
        if (historyError) {
          throw new Error("No se pudo crear el historial base de bolsillos.");
        }
      }

      didMutate = true;
    }
  }

  if (((hostingRows ?? []) as unknown[]).length === 0) {
    void hostingRows;
  }

  return didMutate;
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
}

function patchLead(current: PipelineLead, patch: LeadUpdateInput): PipelineLead {
  const hasOwn = (key: keyof LeadUpdateInput) => Object.prototype.hasOwnProperty.call(patch, key);
  const nextMontoPagado =
    hasOwn("montoPagado")
      ? Math.max(0, patch.montoPagado ?? 0)
      : current.montoPagado;

  const nextTicketEstimado = hasOwn("ticketEstimado")
    ? (patch.ticketEstimado ?? null)
    : current.ticketEstimado;
  const nextTicketFinal = hasOwn("ticketFinal") ? (patch.ticketFinal ?? null) : current.ticketFinal;

  const next: PipelineLead = {
    ...current,
    nombreNegocio: hasOwn("nombreNegocio") ? (patch.nombreNegocio ?? current.nombreNegocio) : current.nombreNegocio,
    contacto: hasOwn("contacto") ? (patch.contacto ?? "") : current.contacto,
    telefono: hasOwn("telefono") ? (patch.telefono ?? "") : current.telefono,
    email: hasOwn("email") ? (patch.email ?? "") : current.email,
    instagram: hasOwn("instagram") ? (patch.instagram ?? "") : current.instagram,
    ciudad: hasOwn("ciudad") ? (patch.ciudad ?? "") : current.ciudad,
    pais: hasOwn("pais") ? (patch.pais ?? "") : current.pais,
    vendedor: hasOwn("vendedor") ? (patch.vendedor ?? "") : current.vendedor,
    fuenteLead: hasOwn("fuenteLead") ? (patch.fuenteLead ?? "") : current.fuenteLead,
    ticketEstimado: nextTicketEstimado,
    ticketFinal: nextTicketFinal,
    metodoPago: hasOwn("metodoPago") ? (patch.metodoPago ?? "") : current.metodoPago,
    pagoInicialRecibido: nextMontoPagado > 0,
    montoPagado: nextMontoPagado,
    fechasClave: hasOwn("fechasClave") ? (patch.fechasClave ?? null) : current.fechasClave,
    ultimoContacto: hasOwn("ultimoContacto") ? (patch.ultimoContacto ?? null) : current.ultimoContacto,
    proximaAccion: hasOwn("proximaAccion") ? (patch.proximaAccion ?? null) : current.proximaAccion,
    prioridad: hasOwn("prioridad") ? (patch.prioridad ?? current.prioridad) : current.prioridad,
    probabilidad: hasOwn("probabilidad") ? (patch.probabilidad ?? current.probabilidad) : current.probabilidad,
    estado: hasOwn("estado") ? (patch.estado ?? current.estado) : current.estado,
    notes: hasOwn("notes") ? (patch.notes ?? "") : current.notes,
    updatedAt: new Date().toISOString(),
  };

  if (typeof next.ticketFinal === "number" && next.ticketFinal > 0) {
    next.ticketEstimado = null;
  } else if (typeof next.ticketEstimado === "number" && next.ticketEstimado > 0) {
    next.ticketFinal = null;
  }

  if (next.estado === "Cerrado Ganado") {
    next.probabilidad = 100;
  }

  if (next.estado === "Cerrado Perdido") {
    next.ticketEstimado = 0;
    next.ticketFinal = null;
  }

  next.saldoPendiente =
    next.ticketFinal === null ? null : Math.max((next.ticketFinal ?? 0) - (next.montoPagado ?? 0), 0);

  return next;
}

function patchProject(current: PipelineProject, patch: ProjectUpdateInput): PipelineProject {
  const abonoMonto = patch.abonoMonto && patch.abonoMonto > 0 ? patch.abonoMonto : 0;
  const leadMontoActual = current.leadMontoPagado ?? 0;
  const leadTicketFinal = current.leadTicketFinal ?? null;
  const leadMontoPagado = abonoMonto > 0 ? leadMontoActual + abonoMonto : leadMontoActual;
  const leadSaldoPendiente =
    typeof leadTicketFinal === "number" && leadTicketFinal > 0
      ? Math.max(leadTicketFinal - leadMontoPagado, 0)
      : current.leadSaldoPendiente ?? null;
  const pagoFinalRecibido =
    typeof leadTicketFinal === "number" && leadTicketFinal > 0
      ? leadMontoPagado >= leadTicketFinal
      : current.pagoFinalRecibido;

  return {
    ...current,
    cliente: patch.cliente ?? current.cliente,
    pais: patch.pais ?? current.pais,
    desarrolladorAsignado: patch.desarrolladorAsignado ?? current.desarrolladorAsignado,
    fechaInicio: patch.fechaInicio ?? current.fechaInicio,
    fechaEntregaEstimada: patch.fechaEntregaEstimada ?? current.fechaEntregaEstimada,
    estadoProduccion: patch.estadoProduccion ?? current.estadoProduccion,
    lovableUrl: patch.lovableUrl ?? current.lovableUrl,
    githubUrl: patch.githubUrl ?? current.githubUrl,
    pagoFinalRecibido,
    leadTicketFinal,
    leadMontoPagado,
    leadSaldoPendiente,
    updatedAt: new Date().toISOString(),
  };
}

function patchPostDelivery(
  current: PipelinePostDelivery,
  patch: PostDeliveryUpdateInput,
): PipelinePostDelivery {
  return {
    ...current,
    cliente: patch.cliente ?? current.cliente,
    fechaEntrega: patch.fechaEntrega ?? current.fechaEntrega,
    fechaFollowUp: patch.fechaFollowUp ?? current.fechaFollowUp,
    resultado: patch.resultado ?? current.resultado,
    ofrecioMantenimiento: patch.ofrecioMantenimiento ?? current.ofrecioMantenimiento,
    aceptoMantenimiento: patch.aceptoMantenimiento ?? current.aceptoMantenimiento,
    updatedAt: new Date().toISOString(),
  };
}

function applyBulkLeadPatch(current: PipelineLead, payload: BulkLeadPayload): PipelineLead {
  if (!payload.leadIds.includes(current.id)) {
    return current;
  }

  const next = { ...current };

  if (payload.action === "change_state" && payload.estado) {
    next.estado = payload.estado;
    if (payload.estado === "Cerrado Ganado") {
      next.probabilidad = 100;
    }
    if (payload.estado === "Cerrado Perdido") {
      next.ticketEstimado = 0;
      next.ticketFinal = null;
      next.saldoPendiente = null;
    }
  }

  if (payload.action === "assign_seller" && payload.vendedor !== undefined) {
    next.vendedor = payload.vendedor;
  }

  if (payload.action === "set_next_action") {
    if (payload.proximaAccion) {
      next.proximaAccion = payload.proximaAccion;
    }
    if (payload.fechasClave !== undefined) {
      next.fechasClave = payload.fechasClave;
    }
  }

  if (payload.action === "mark_initial_payment" && payload.pagoInicialRecibido !== undefined) {
    next.pagoInicialRecibido = payload.pagoInicialRecibido;
  }

  next.updatedAt = new Date().toISOString();
  return next;
}

export function usePipelineData(
  tab: PipelineTab,
  filters: PipelineFilters,
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const financeBootstrapRef = useRef<string | null>(null);

  const userQuery = useQuery({
    queryKey: ["pipeline", "auth-user"],
    queryFn: getCurrentUser,
    staleTime: 1000 * 60 * 10,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const leadsQuery = useQuery({
    queryKey: LEADS_KEY,
    queryFn: fetchPipelineLeads,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 5,
  });

  const projectsQuery = useQuery({
    queryKey: PROJECTS_KEY,
    queryFn: fetchPipelineProjects,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 5,
  });

  const postDeliveryQuery = useQuery({
    queryKey: POST_KEY,
    queryFn: fetchPipelinePostDelivery,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 5,
  });

  const teamTasksQuery = useQuery({
    queryKey: TEAM_TASKS_KEY,
    queryFn: fetchPipelineTeamTasks,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 5,
  });

  const financeExpensesQuery = useQuery({
    queryKey: FINANCE_EXPENSES_KEY,
    queryFn: fetchFinanceExpenses,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 5,
  });

  const financeReservesQuery = useQuery({
    queryKey: FINANCE_RESERVES_KEY,
    queryFn: fetchFinanceReserves,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 5,
  });

  const financeHostingQuery = useQuery({
    queryKey: FINANCE_HOSTING_KEY,
    queryFn: fetchFinanceHosting,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 5,
  });

  const financeSettingsQuery = useQuery({
    queryKey: FINANCE_SETTINGS_KEY,
    queryFn: fetchFinanceSettings,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 5,
  });

  const financeLogsQuery = useQuery({
    queryKey: FINANCE_LOGS_KEY,
    queryFn: fetchFinanceLogs,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 2,
  });

  const financeExchangeRateQuery = useQuery({
    queryKey: FINANCE_EXCHANGE_RATE_KEY,
    queryFn: async () =>
      fetchUsdCopExchangeRate(financeSettingsQuery.data?.exchangeRateUsdToCop ?? FINANCE_DEFAULT_EXCHANGE_RATE),
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 60 * 6,
    refetchOnWindowFocus: false,
  });

  const financeMovementsQuery = financeExpensesQuery;

  const userId = userQuery.data?.id;

  const leads = useMemo(
    () => filterLeads(leadsQuery.data ?? [], filters),
    [leadsQuery.data, filters],
  );
  const allLeads = useMemo(() => leadsQuery.data ?? [], [leadsQuery.data]);

  const projects = useMemo(
    () => filterProjects(projectsQuery.data ?? [], filters),
    [projectsQuery.data, filters],
  );

  const postDelivery = useMemo(
    () => filterPostDelivery(postDeliveryQuery.data ?? [], filters),
    [postDeliveryQuery.data, filters],
  );

  const teamTasks = useMemo(() => teamTasksQuery.data ?? [], [teamTasksQuery.data]);
  const financeExpenses = useMemo(
    () => (financeExpensesQuery.data ?? []).filter((expense) => !expense.archivedAt),
    [financeExpensesQuery.data],
  );
  const archivedFinanceExpenses = useMemo(
    () =>
      (financeExpensesQuery.data ?? [])
        .filter((expense) => expense.archivedAt)
        .slice()
        .sort((a, b) => (b.archivedAt ?? "").localeCompare(a.archivedAt ?? "")),
    [financeExpensesQuery.data],
  );
  const financeReserves = useMemo(
    () => (financeReservesQuery.data ?? []).filter((reserve) => !reserve.archivedAt),
    [financeReservesQuery.data],
  );
  const archivedFinanceReserves = useMemo(
    () =>
      (financeReservesQuery.data ?? [])
        .filter((reserve) => reserve.archivedAt)
        .slice()
        .sort((a, b) => (b.archivedAt ?? "").localeCompare(a.archivedAt ?? "")),
    [financeReservesQuery.data],
  );
  const financeHosting = useMemo(
    () => (financeHostingQuery.data ?? []).filter((item) => !item.archivedAt),
    [financeHostingQuery.data],
  );
  const financeLogs = useMemo(() => financeLogsQuery.data ?? [], [financeLogsQuery.data]);
  const financeExchangeRateInfo = useMemo<FinanceExchangeRateInfo>(
    () =>
      financeExchangeRateQuery.data ?? {
        rate: financeSettingsQuery.data?.exchangeRateUsdToCop ?? FINANCE_DEFAULT_EXCHANGE_RATE,
        date: null,
        source: "Fallback local",
        isFallback: true,
      },
    [financeExchangeRateQuery.data, financeSettingsQuery.data?.exchangeRateUsdToCop],
  );
  const financeSettings = useMemo(
    () => ({
      exchangeRateUsdToCop: financeExchangeRateInfo.rate,
    }),
    [financeExchangeRateInfo.rate],
  );
  const financeMovements = financeExpenses;

  useEffect(() => {
    if (!import.meta.env.DEV || typeof window === "undefined" || !userId || projects.length === 0) {
      return;
    }

    const hostname = window.location.hostname;
    if (hostname !== "127.0.0.1" && hostname !== "localhost") {
      return;
    }

    if (window.localStorage.getItem(DEV_TIMELINE_SEED_MARKER_KEY) === "done") {
      return;
    }

    const seededTasks = buildDevTimelineTasks(userId, projects);
    const preservedTasks = teamTasks.filter((task) => !task.id.startsWith("dev-case-"));
    const mergedTasks = [...preservedTasks, ...seededTasks];

    window.localStorage.setItem(TIMELINE_TASKS_STORAGE_KEY, JSON.stringify(mergedTasks));
    window.localStorage.setItem(DEV_TIMELINE_SEED_MARKER_KEY, "done");
    queryClient.setQueryData<PipelineTeamTask[]>(TEAM_TASKS_KEY, mergedTasks);
  }, [projects, queryClient, teamTasks, userId]);

  useEffect(() => {
    if (!userId) {
      return;
    }

    if (financeBootstrapRef.current === userId) {
      return;
    }

    financeBootstrapRef.current = userId;

    void ensureFinanceBootstrap(userId)
      .then((didMutate) => {
        if (!didMutate) {
          return;
        }

        queryClient.invalidateQueries({ queryKey: FINANCE_EXPENSES_KEY });
        queryClient.invalidateQueries({ queryKey: FINANCE_RESERVES_KEY });
        queryClient.invalidateQueries({ queryKey: FINANCE_HOSTING_KEY });
        queryClient.invalidateQueries({ queryKey: FINANCE_SETTINGS_KEY });
      })
      .catch((error) => {
        console.error("Finance bootstrap failed", error);
      });
  }, [queryClient, toast, userId]);

  useEffect(() => {
    if (!userId || !financeExchangeRateQuery.data || financeExchangeRateQuery.data.isFallback) {
      return;
    }

    const liveRate = financeExchangeRateQuery.data.rate;
    const currentRate = financeSettingsQuery.data?.exchangeRateUsdToCop ?? 0;

    if (Math.abs(currentRate - liveRate) < 0.01) {
      return;
    }

    const nextSettings: PipelineFinanceSettings = { exchangeRateUsdToCop: liveRate };
    queryClient.setQueryData(FINANCE_SETTINGS_KEY, nextSettings);

    void financeDb.from("pipeline_finance_settings").upsert(
      {
        owner_user_id: userId,
        exchange_rate_usd_to_cop: liveRate,
      },
      { onConflict: "owner_user_id" },
    );
  }, [financeExchangeRateQuery.data, financeSettingsQuery.data?.exchangeRateUsdToCop, queryClient, userId]);

  const filteredKpis = useMemo(
    () => computeKpis(tab, leads, projects, postDelivery),
    [tab, leads, projects, postDelivery],
  );

  const globalCommercialMoneyKpis = useMemo(() => {
    const globalLeads = leadsQuery.data ?? [];
    const wonLeads = globalLeads.filter((lead) => lead.estado === "Cerrado Ganado");

    return {
      totalOpportunities: globalLeads.reduce((acc, lead) => acc + (lead.ticketEstimado ?? 0), 0),
      totalWon: wonLeads.reduce((acc, lead) => acc + (lead.montoPagado ?? 0), 0),
      totalPendingCollection: wonLeads.reduce((acc, lead) => {
        const saldo = lead.saldoPendiente ?? 0;
        return acc + (saldo > 0 ? saldo : 0);
      }, 0),
    };
  }, [leadsQuery.data]);

  const kpis = useMemo(
    () =>
      tab === "finance"
        ? filteredKpis
        : {
            ...filteredKpis,
            totalOpportunities: globalCommercialMoneyKpis.totalOpportunities,
            totalWon: globalCommercialMoneyKpis.totalWon,
            totalPendingCollection: globalCommercialMoneyKpis.totalPendingCollection,
          },
    [filteredKpis, globalCommercialMoneyKpis, tab],
  );

  const financeSnapshot = useMemo<FinanceSnapshot>(
    () =>
      buildFinanceSnapshot(
        leadsQuery.data ?? [],
        financeExpenses,
        financeReserves,
        financeHosting,
        financeSettings,
      ),
    [financeExpenses, financeHosting, financeReserves, financeSettings, leadsQuery.data],
  );

  const getExpenseFromCache = (expenseId: string) =>
    (queryClient.getQueryData<PipelineFinanceExpense[]>(FINANCE_EXPENSES_KEY) ?? []).find((item) => item.id === expenseId) ?? null;

  const getReserveFromCache = (reserveId: string) =>
    (queryClient.getQueryData<PipelineFinanceReserve[]>(FINANCE_RESERVES_KEY) ?? []).find((item) => item.id === reserveId) ?? null;

  const getReserveByExpenseIdFromCache = (expenseId: string) =>
    (queryClient.getQueryData<PipelineFinanceReserve[]>(FINANCE_RESERVES_KEY) ?? []).find((item) => item.expenseId === expenseId) ?? null;

  const applyExpenseSnapshot = async (expense: PipelineFinanceExpense) => {
    const { error } = await financeDb
      .from("pipeline_finance_expenses")
      .update({
        ...toFinanceExpensePayload(expense.ownerUserId, expenseToUpdateInput(expense)),
        archived_at: expense.archivedAt ?? null,
      })
      .eq("id", expense.id);

    if (error) {
      throw new Error("No se pudo restaurar el estado del gasto.");
    }
  };

  const applyReserveSnapshot = async (reserve: PipelineFinanceReserve) => {
    const { error } = await financeDb
      .from("pipeline_finance_reserves")
      .update({
        ...toFinanceReservePayload(reserve.ownerUserId, reserveToUpdateInput(reserve)),
        archived_at: reserve.archivedAt ?? null,
      })
      .eq("id", reserve.id);

    if (error) {
      throw new Error("No se pudo restaurar el estado del bolsillo.");
    }

    const { error: deleteHistoryError } = await financeDb
      .from("pipeline_finance_reserve_history")
      .delete()
      .eq("reserve_id", reserve.id);

    if (deleteHistoryError) {
      throw new Error("No se pudo restaurar el historial del bolsillo.");
    }

    if (reserve.history.length > 0) {
      const { error: historyError } = await financeDb
        .from("pipeline_finance_reserve_history")
        .insert(toFinanceHistoryPayload(reserve.id, reserve.history));

      if (historyError) {
        throw new Error("No se pudo reescribir el historial del bolsillo.");
      }
    }
  };

  const createLeadMutation = useMutation({
    mutationFn: createLead,
    onSuccess: (created) => {
      queryClient.setQueryData<PipelineLead[]>(LEADS_KEY, (current = []) => [created, ...current]);
      toast({ title: "Lead creado", description: "El registro se guardÃƒÆ’Ã‚Â³ correctamente." });
    },
    onError: (error) => {
      toast({
        title: "Error al crear lead",
        description: getErrorMessage(error, "Revisa la sesiÃƒÆ’Ã‚Â³n y los datos ingresados."),
        variant: "destructive",
      });
    },
  });

  const seedDemoMutation = useMutation({
    mutationFn: seedPipelineDemoData,
    onSuccess: (summary) => {
      toast({
        title: "Datos demo cargados",
        description: `${summary.leads} leads, ${summary.projects} proyectos y ${summary.postDelivery} registros post-entrega.`,
      });
      queryClient.invalidateQueries({ queryKey: LEADS_KEY });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
    },
    onError: (error) => {
      toast({
        title: "No se pudo cargar la demo",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const deleteDemoMutation = useMutation({
    mutationFn: deletePipelineDemoData,
    onSuccess: (summary) => {
      if (summary.leads === 0 && summary.projects === 0 && summary.postDelivery === 0) {
        toast({
          title: "No hay datos demo",
          description: "No se encontraron registros demo para eliminar.",
        });
      } else {
        toast({
          title: "Datos demo eliminados",
          description: `${summary.leads} leads, ${summary.projects} proyectos y ${summary.postDelivery} registros post-entrega eliminados.`,
        });
      }

      queryClient.invalidateQueries({ queryKey: LEADS_KEY });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
    },
    onError: (error) => {
      toast({
        title: "No se pudo borrar la demo",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const updateLeadMutation = useMutation({
    mutationFn: ({ leadId, input }: { leadId: string; input: LeadUpdateInput }) => updateLead(leadId, input),
    onMutate: async ({ leadId, input }) => {
      await queryClient.cancelQueries({ queryKey: LEADS_KEY });
      const previous = queryClient.getQueryData<PipelineLead[]>(LEADS_KEY);

      queryClient.setQueryData<PipelineLead[]>(LEADS_KEY, (current = []) =>
        current.map((lead) => (lead.id === leadId ? patchLead(lead, input) : lead)),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(LEADS_KEY, context.previous);
      }

      toast({
        title: "No se pudo actualizar",
        description: getErrorMessage(error, "Se revirtieron los cambios."),
        variant: "destructive",
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<PipelineLead[]>(LEADS_KEY, (current = []) =>
        current.map((lead) => (lead.id === updated.id ? updated : lead)),
      );
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
    },
  });

  const bulkLeadMutation = useMutation({
    mutationFn: bulkUpdateLeads,
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: LEADS_KEY });
      const previous = queryClient.getQueryData<PipelineLead[]>(LEADS_KEY);
      queryClient.setQueryData<PipelineLead[]>(LEADS_KEY, (current = []) =>
        current.map((lead) => applyBulkLeadPatch(lead, payload)),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(LEADS_KEY, context.previous);
      }

      toast({
        title: "ActualizaciÃƒÆ’Ã‚Â³n masiva fallÃƒÆ’Ã‚Â³",
        description: getErrorMessage(error, "Se revirtieron los cambios."),
        variant: "destructive",
      });
    },
    onSuccess: (count) => {
      toast({ title: "ActualizaciÃƒÆ’Ã‚Â³n masiva completada", description: `${count} leads actualizados.` });
      queryClient.invalidateQueries({ queryKey: LEADS_KEY });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: ({ projectId, input }: { projectId: string; input: ProjectUpdateInput }) =>
      updateProject(projectId, input),
    onMutate: async ({ projectId, input }) => {
      await queryClient.cancelQueries({ queryKey: PROJECTS_KEY });
      const previous = queryClient.getQueryData<PipelineProject[]>(PROJECTS_KEY);

      queryClient.setQueryData<PipelineProject[]>(PROJECTS_KEY, (current = []) =>
        current.map((project) => (project.id === projectId ? patchProject(project, input) : project)),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROJECTS_KEY, context.previous);
      }

      toast({
        title: "No se pudo actualizar proyecto",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<PipelineProject[]>(PROJECTS_KEY, (current = []) =>
        current.map((project) => (project.id === updated.id ? updated : project)),
      );
      queryClient.invalidateQueries({ queryKey: LEADS_KEY });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
    },
  });

  const updatePostDeliveryMutation = useMutation({
    mutationFn: ({ postDeliveryId, input }: { postDeliveryId: string; input: PostDeliveryUpdateInput }) =>
      updatePostDelivery(postDeliveryId, input),
    onMutate: async ({ postDeliveryId, input }) => {
      await queryClient.cancelQueries({ queryKey: POST_KEY });
      const previous = queryClient.getQueryData<PipelinePostDelivery[]>(POST_KEY);

      queryClient.setQueryData<PipelinePostDelivery[]>(POST_KEY, (current = []) =>
        current.map((row) => (row.id === postDeliveryId ? patchPostDelivery(row, input) : row)),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(POST_KEY, context.previous);
      }

      toast({
        title: "No se pudo actualizar post-entrega",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<PipelinePostDelivery[]>(POST_KEY, (current = []) =>
        current.map((row) => (row.id === updated.id ? updated : row)),
      );
    },
  });

  const createTeamTaskMutation = useMutation({
    mutationFn: createPipelineTeamTask,
    onSuccess: (created) => {
      queryClient.setQueryData<PipelineTeamTask[]>(TEAM_TASKS_KEY, (current = []) => [created, ...current]);
      toast({ title: "Tarea creada", description: "La tarea ya aparece en el timeline." });
    },
    onError: (error) => {
      toast({
        title: "No se pudo crear la tarea",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const updateTeamTaskMutation = useMutation({
    mutationFn: ({ taskId, input }: { taskId: string; input: PipelineTeamTaskUpdateInput }) =>
      updatePipelineTeamTask(taskId, input),
    onMutate: async ({ taskId, input }) => {
      await queryClient.cancelQueries({ queryKey: TEAM_TASKS_KEY });
      const previous = queryClient.getQueryData<PipelineTeamTask[]>(TEAM_TASKS_KEY);

      queryClient.setQueryData<PipelineTeamTask[]>(
        TEAM_TASKS_KEY,
        (current = []) =>
          current.map((task) =>
            task.id === taskId
              ? {
                  ...task,
                  title: input.title,
                  responsible: input.responsible,
                  startDate: input.startDate,
                  endDate: input.endDate,
                  projectId: input.projectId ?? null,
                  updatedAt: new Date().toISOString(),
                }
              : task,
          ),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(TEAM_TASKS_KEY, context.previous);
      }

      toast({
        title: "No se pudo editar la tarea",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<PipelineTeamTask[]>(
        TEAM_TASKS_KEY,
        (current = []) => current.map((task) => (task.id === updated.id ? updated : task)),
      );
      toast({ title: "Tarea actualizada", description: "Los cambios ya aparecen en el timeline." });
    },
  });

  const deleteTeamTaskMutation = useMutation({
    mutationFn: deletePipelineTeamTask,
    onMutate: async (taskId) => {
      await queryClient.cancelQueries({ queryKey: TEAM_TASKS_KEY });
      const previous = queryClient.getQueryData<PipelineTeamTask[]>(TEAM_TASKS_KEY);
      queryClient.setQueryData<PipelineTeamTask[]>(
        TEAM_TASKS_KEY,
        (current = []) => current.filter((task) => task.id !== taskId),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(TEAM_TASKS_KEY, context.previous);
      }

      toast({
        title: "No se pudo eliminar la tarea",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const createFinanceExpenseMutation = useMutation({
    mutationFn: async (input: PipelineFinanceMovementInsertInput) => {
      if (!userId) {
        throw new Error("No hay sesiÃƒÂ³n activa para registrar el movimiento.");
      }

      const { data, error } = await financeDb
        .from("pipeline_finance_expenses")
        .insert(toFinanceExpensePayload(userId, input))
        .select("*")
        .single();

      if (error || !data) {
        throw new Error("No se pudo guardar el movimiento financiero.");
      }

      return mapFinanceExpenseRow(data as Record<string, unknown>);
    },
    onSuccess: (created) => {
      queryClient.setQueryData<PipelineFinanceMovement[]>(
        FINANCE_MOVEMENTS_KEY,
        (current = []) => [created, ...current],
      );
      if (userId) {
        void createFinanceLogEntry(userId, {
          entityType: "expense",
          entityId: created.id,
          action: "create",
          title: `Gasto creado: ${created.name}`,
          description: `Se registrÃƒÂ³ ${created.name} en ${created.category}.`,
          amount: created.amount,
          currency: created.currency,
          beforeData: null,
          afterData: toFinanceExpenseSnapshot(created, null),
        }).then(() => {
          queryClient.invalidateQueries({ queryKey: FINANCE_LOGS_KEY });
        });
      }
      toast({
        title: "Movimiento registrado",
        description: "Valhora Finance actualizÃƒÂ³ la caja y el radar de pagos.",
        className:
          "finance-toast border-[#1ed760]/30 bg-[linear-gradient(135deg,#0d1911_0%,#12311c_55%,#0c1510_100%)] text-[#ecfff1] shadow-[0_18px_44px_rgba(6,18,10,0.42)]",
      });
    },
    onError: (error) => {
      toast({
        title: "No se pudo guardar el movimiento",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const updateFinanceMovementMutation = useMutation({
    mutationFn: async ({ movementId, input }: { movementId: string; input: PipelineFinanceMovementUpdateInput }) => {
      if (!userId) {
        throw new Error("No hay sesiÃƒÂ³n activa para editar el movimiento.");
      }

      const previousExpense = getExpenseFromCache(movementId);
      const previousLinkedReserve = getReserveByExpenseIdFromCache(movementId);

      const { data, error } = await financeDb
        .from("pipeline_finance_expenses")
        .update(toFinanceExpensePayload(userId, input))
        .eq("id", movementId)
        .select("*")
        .single();

      if (error || !data) {
        throw new Error("No se encontrÃƒÂ³ el movimiento financiero.");
      }

      return {
        updatedExpense: mapFinanceExpenseRow(data as Record<string, unknown>),
        previousExpense,
        previousLinkedReserve,
      };
    },
    onError: (error) => {
      toast({
        title: "No se pudo editar el movimiento",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: ({ updatedExpense, previousExpense, previousLinkedReserve }) => {
      queryClient.setQueryData<PipelineFinanceMovement[]>(
        FINANCE_MOVEMENTS_KEY,
        (current = []) => current.map((movement) => (movement.id === updatedExpense.id ? updatedExpense : movement)),
      );
      if (userId) {
        void createFinanceLogEntry(userId, {
          entityType: "expense",
          entityId: updatedExpense.id,
          action: "update",
          title: `Gasto editado: ${updatedExpense.name}`,
          description: `Se actualizaron datos de ${updatedExpense.name}.`,
          amount: updatedExpense.amount,
          currency: updatedExpense.currency,
          beforeData: previousExpense ? toFinanceExpenseSnapshot(previousExpense, previousLinkedReserve) : null,
          afterData: toFinanceExpenseSnapshot(updatedExpense, getReserveByExpenseIdFromCache(updatedExpense.id)),
        }).then(() => {
          queryClient.invalidateQueries({ queryKey: FINANCE_LOGS_KEY });
        });
      }
      toast({
        title: "Movimiento actualizado",
        description: "La proyecciÃƒÂ³n financiera ya refleja el cambio.",
        className:
          "finance-toast border-[#1ed760]/30 bg-[linear-gradient(135deg,#0d1911_0%,#12311c_55%,#0c1510_100%)] text-[#ecfff1] shadow-[0_18px_44px_rgba(6,18,10,0.42)]",
      });
    },
  });

  const deleteFinanceMovementMutation = useMutation({
    mutationFn: async (movementId: string) => {
      const previousExpense = getExpenseFromCache(movementId);
      const previousLinkedReserve = getReserveByExpenseIdFromCache(movementId);
      const archivedAt = new Date().toISOString();
      const { error } = await financeDb
        .from("pipeline_finance_expenses")
        .update({ archived_at: archivedAt })
        .eq("id", movementId);

      if (error) {
        throw new Error("No se pudo archivar el movimiento financiero.");
      }

      const { error: linkedReserveError } = await financeDb
        .from("pipeline_finance_reserves")
        .update({ archived_at: archivedAt })
        .eq("expense_id", movementId);

      if (linkedReserveError) {
        throw new Error("Se archivo el gasto, pero no su bolsillo vinculado.");
      }

      return { movementId, previousExpense, previousLinkedReserve };
    },
    onError: (error) => {
      toast({
        title: "No se pudo archivar el movimiento",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: async ({ movementId, previousExpense, previousLinkedReserve }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: FINANCE_EXPENSES_KEY }),
        queryClient.invalidateQueries({ queryKey: FINANCE_RESERVES_KEY }),
      ]);
      if (userId && previousExpense) {
        const archivedExpense = await fetchFinanceExpenses().then((items) => items.find((item) => item.id === movementId) ?? null).catch(() => null);
        const archivedReserve = previousLinkedReserve
          ? await fetchFinanceReserves().then((items) => items.find((item) => item.id === previousLinkedReserve.id) ?? null).catch(() => null)
          : null;
        void createFinanceLogEntry(userId, {
          entityType: "expense",
          entityId: movementId,
          action: "archive",
          title: `Gasto archivado: ${previousExpense.name}`,
          description: `Se archivÃƒÂ³ ${previousExpense.name} para sacarlo de la operaciÃƒÂ³n activa.`,
          amount: previousExpense.amount,
          currency: previousExpense.currency,
          beforeData: toFinanceExpenseSnapshot(previousExpense, previousLinkedReserve),
          afterData: archivedExpense ? toFinanceExpenseSnapshot(archivedExpense, archivedReserve) : null,
        }).then(() => {
          queryClient.invalidateQueries({ queryKey: FINANCE_LOGS_KEY });
        });
      }
      toast({
        title: "Movimiento archivado",
        description: "PodrÃƒÂ¡s restaurarlo despuÃƒÂ©s desde Finance.",
        className:
          "finance-toast border-[#1ed760]/30 bg-[linear-gradient(135deg,#0d1911_0%,#12311c_55%,#0c1510_100%)] text-[#ecfff1] shadow-[0_18px_44px_rgba(6,18,10,0.42)]",
      });
    },
  });

  const restoreFinanceMovementMutation = useMutation({
    mutationFn: async (movementId: string) => {
      const previousExpense = getExpenseFromCache(movementId);
      const previousLinkedReserve = getReserveByExpenseIdFromCache(movementId);
      const { data, error } = await financeDb
        .from("pipeline_finance_expenses")
        .update({ archived_at: null })
        .eq("id", movementId)
        .select("*")
        .single();

      if (error || !data) {
        throw new Error("No se pudo restaurar el movimiento financiero.");
      }

      const { error: linkedReserveError } = await financeDb
        .from("pipeline_finance_reserves")
        .update({ archived_at: null })
        .eq("expense_id", movementId);

      if (linkedReserveError) {
        throw new Error("Se restauro el gasto, pero no su bolsillo vinculado.");
      }

      return {
        restoredExpense: mapFinanceExpenseRow(data as Record<string, unknown>),
        previousExpense,
        previousLinkedReserve,
      };
    },
    onError: (error) => {
      toast({
        title: "No se pudo restaurar el movimiento",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: async ({ restoredExpense, previousExpense, previousLinkedReserve }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: FINANCE_EXPENSES_KEY }),
        queryClient.invalidateQueries({ queryKey: FINANCE_RESERVES_KEY }),
      ]);
      if (userId) {
        void createFinanceLogEntry(userId, {
          entityType: "expense",
          entityId: restoredExpense.id,
          action: "restore",
          title: `Gasto restaurado: ${restoredExpense.name}`,
          description: `Se devolviÃƒÆ’Ã‚Â³ ${restoredExpense.name} a la operaciÃƒÆ’Ã‚Â³n activa.`,
          amount: restoredExpense.amount,
          currency: restoredExpense.currency,
          beforeData: previousExpense ? toFinanceExpenseSnapshot(previousExpense, previousLinkedReserve) : null,
          afterData: toFinanceExpenseSnapshot(restoredExpense, getReserveByExpenseIdFromCache(restoredExpense.id)),
        }).then(() => {
          queryClient.invalidateQueries({ queryKey: FINANCE_LOGS_KEY });
        });
      }
      toast({
        title: "Movimiento restaurado",
        description: "VolviÃƒÂ³ a entrar en el control financiero.",
        className:
          "finance-toast border-[#1ed760]/30 bg-[linear-gradient(135deg,#0d1911_0%,#12311c_55%,#0c1510_100%)] text-[#ecfff1] shadow-[0_18px_44px_rgba(6,18,10,0.42)]",
      });
    },
  });

  const updateFinanceExpenseMutation = updateFinanceMovementMutation;
  const deleteFinanceExpenseMutation = deleteFinanceMovementMutation;
  const restoreFinanceExpenseMutation = restoreFinanceMovementMutation;

  const createFinanceReserveMutation = useMutation({
    mutationFn: async (input: PipelineFinanceReserveInsertInput) => {
      if (!userId) {
        throw new Error("No hay sesiÃƒÂ³n activa para registrar el bolsillo.");
      }

      const { data, error } = await financeDb
        .from("pipeline_finance_reserves")
        .insert(toFinanceReservePayload(userId, input))
        .select("*")
        .single();

      if (error || !data) {
        throw new Error("No se pudo guardar el bolsillo.");
      }

      if (input.history && input.history.length > 0) {
        const { error: historyError } = await financeDb
          .from("pipeline_finance_reserve_history")
          .insert(toFinanceHistoryPayload(String((data as Record<string, unknown>).id), input.history));
        if (historyError) {
          throw new Error("Se guardo el bolsillo, pero fallo el historial.");
        }
      }

      return fetchFinanceReserveById(String((data as Record<string, unknown>).id));
    },
    onSuccess: (created) => {
      queryClient.setQueryData<PipelineFinanceReserve[]>(FINANCE_RESERVES_KEY, (current = []) => [created, ...current]);
      if (userId) {
        void createFinanceLogEntry(userId, {
          entityType: "reserve",
          entityId: created.id,
          action: "create",
          title: `Bolsillo creado: ${created.clientName}`,
          description: `Se registrÃƒÂ³ un bolsillo para ${created.clientName}.`,
          amount: created.amount,
          currency: created.currency,
          beforeData: null,
          afterData: toFinanceReserveSnapshot(created),
        }).then(() => {
          queryClient.invalidateQueries({ queryKey: FINANCE_LOGS_KEY });
        });
      }
      toast({
        title: "Bolsillo creado",
        description: "El dinero restringido ya quedÃƒÂ³ separado en el panel.",
        className:
          "finance-toast border-[#1ed760]/30 bg-[linear-gradient(135deg,#0d1911_0%,#12311c_55%,#0c1510_100%)] text-[#ecfff1] shadow-[0_18px_44px_rgba(6,18,10,0.42)]",
      });
    },
    onError: (error) => {
      toast({
        title: "No se pudo guardar el bolsillo",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const updateFinanceReserveMutation = useMutation({
    mutationFn: async ({ reserveId, input }: { reserveId: string; input: PipelineFinanceReserveUpdateInput }) => {
      if (!userId) {
        throw new Error("No hay sesiÃƒÂ³n activa para editar el bolsillo.");
      }

      const previousReserve = getReserveFromCache(reserveId);

      const { error } = await financeDb
        .from("pipeline_finance_reserves")
        .update(toFinanceReservePayload(userId, input))
        .eq("id", reserveId);

      if (error) {
        throw new Error("No se encontro el bolsillo.");
      }

      const { error: deleteHistoryError } = await financeDb
        .from("pipeline_finance_reserve_history")
        .delete()
        .eq("reserve_id", reserveId);

      if (deleteHistoryError) {
        throw new Error("No se pudo actualizar el historial del bolsillo.");
      }

      if (input.history && input.history.length > 0) {
        const { error: historyError } = await financeDb
          .from("pipeline_finance_reserve_history")
          .insert(toFinanceHistoryPayload(reserveId, input.history));
        if (historyError) {
          throw new Error("No se pudo guardar el historial del bolsillo.");
        }
      }

      return {
        updatedReserve: await fetchFinanceReserveById(reserveId),
        previousReserve,
      };
    },
    onError: (error) => {
      toast({
        title: "No se pudo editar el bolsillo",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: ({ updatedReserve, previousReserve }) => {
      queryClient.setQueryData<PipelineFinanceReserve[]>(
        FINANCE_RESERVES_KEY,
        (current = []) => current.map((reserve) => (reserve.id === updatedReserve.id ? updatedReserve : reserve)),
      );
      if (userId) {
        void createFinanceLogEntry(userId, {
          entityType: "reserve",
          entityId: updatedReserve.id,
          action: "update",
          title: `Bolsillo editado: ${updatedReserve.clientName}`,
          description: `Se actualizaron datos del bolsillo ${updatedReserve.clientName}.`,
          amount: updatedReserve.amount,
          currency: updatedReserve.currency,
          beforeData: previousReserve ? toFinanceReserveSnapshot(previousReserve) : null,
          afterData: toFinanceReserveSnapshot(updatedReserve),
        }).then(() => {
          queryClient.invalidateQueries({ queryKey: FINANCE_LOGS_KEY });
        });
      }
      toast({
        title: "Bolsillo actualizado",
        description: "La separaciÃƒÂ³n de dinero ya quedÃƒÂ³ al dÃƒÂ­a.",
        className:
          "finance-toast border-[#1ed760]/30 bg-[linear-gradient(135deg,#0d1911_0%,#12311c_55%,#0c1510_100%)] text-[#ecfff1] shadow-[0_18px_44px_rgba(6,18,10,0.42)]",
      });
    },
  });

  const deleteFinanceReserveMutation = useMutation({
    mutationFn: async (reserveId: string) => {
      const previousReserve = getReserveFromCache(reserveId);
      const { error } = await financeDb
        .from("pipeline_finance_reserves")
        .update({ archived_at: new Date().toISOString() })
        .eq("id", reserveId);

      if (error) {
        throw new Error("No se pudo archivar el bolsillo.");
      }
      return { reserveId, previousReserve };
    },
    onError: (error) => {
      toast({
        title: "No se pudo archivar el bolsillo",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: async ({ reserveId, previousReserve }) => {
      await queryClient.invalidateQueries({ queryKey: FINANCE_RESERVES_KEY });
      if (userId && previousReserve) {
        const archivedReserve = await fetchFinanceReserves().then((items) => items.find((item) => item.id === reserveId) ?? null).catch(() => null);
        void createFinanceLogEntry(userId, {
          entityType: "reserve",
          entityId: reserveId,
          action: "archive",
          title: `Bolsillo archivado: ${previousReserve.clientName}`,
          description: `Se archivÃƒÂ³ el bolsillo ${previousReserve.clientName}.`,
          amount: previousReserve.amount,
          currency: previousReserve.currency,
          beforeData: toFinanceReserveSnapshot(previousReserve),
          afterData: archivedReserve ? toFinanceReserveSnapshot(archivedReserve) : null,
        }).then(() => {
          queryClient.invalidateQueries({ queryKey: FINANCE_LOGS_KEY });
        });
      }
      toast({
        title: "Bolsillo archivado",
        description: "PodrÃƒÂ¡s restaurarlo despuÃƒÂ©s cuando lo necesites.",
        className:
          "finance-toast border-[#1ed760]/30 bg-[linear-gradient(135deg,#0d1911_0%,#12311c_55%,#0c1510_100%)] text-[#ecfff1] shadow-[0_18px_44px_rgba(6,18,10,0.42)]",
      });
    },
  });

  const restoreFinanceReserveMutation = useMutation({
    mutationFn: async (reserveId: string) => {
      const previousReserve = getReserveFromCache(reserveId);
      const { data, error } = await financeDb
        .from("pipeline_finance_reserves")
        .update({ archived_at: null })
        .eq("id", reserveId)
        .select("*")
        .single();

      if (error || !data) {
        throw new Error("No se pudo restaurar el bolsillo.");
      }

      const restoredReserve = mapFinanceReserveRow(data as Record<string, unknown>, []);

      if (restoredReserve.expenseId) {
        const { error: expenseError } = await financeDb
          .from("pipeline_finance_expenses")
          .update({ archived_at: null })
          .eq("id", restoredReserve.expenseId);

        if (expenseError) {
          throw new Error("Se restauro el bolsillo, pero no el gasto vinculado.");
        }
      }

      return { reserveId, previousReserve };
    },
    onError: (error) => {
      toast({
        title: "No se pudo restaurar el bolsillo",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: async ({ reserveId, previousReserve }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: FINANCE_EXPENSES_KEY }),
        queryClient.invalidateQueries({ queryKey: FINANCE_RESERVES_KEY }),
      ]);
      if (userId) {
        const restoredReserve = await fetchFinanceReserveById(reserveId).catch(() => null);
        if (restoredReserve) {
          void createFinanceLogEntry(userId, {
            entityType: "reserve",
            entityId: reserveId,
            action: "restore",
            title: `Bolsillo restaurado: ${restoredReserve.clientName}`,
            description: `Se devolviÃƒÆ’Ã‚Â³ el bolsillo ${restoredReserve.clientName} a la operaciÃƒÆ’Ã‚Â³n activa.`,
            amount: restoredReserve.amount,
            currency: restoredReserve.currency,
            beforeData: previousReserve ? toFinanceReserveSnapshot(previousReserve) : null,
            afterData: toFinanceReserveSnapshot(restoredReserve),
          }).then(() => {
            queryClient.invalidateQueries({ queryKey: FINANCE_LOGS_KEY });
          });
        }
      }
      toast({
        title: "Bolsillo restaurado",
        description: "La cobertura ya volviÃƒÂ³ al tablero operativo.",
        className:
          "finance-toast border-[#1ed760]/30 bg-[linear-gradient(135deg,#0d1911_0%,#12311c_55%,#0c1510_100%)] text-[#ecfff1] shadow-[0_18px_44px_rgba(6,18,10,0.42)]",
      });
    },
  });

  const revertFinanceLogMutation = useMutation({
    mutationFn: async (logId: string) => {
      if (!userId) {
        throw new Error("No hay sesiÃƒÂ³n activa para revertir el cambio.");
      }

      const log = (queryClient.getQueryData<PipelineFinanceLog[]>(FINANCE_LOGS_KEY) ?? []).find((item) => item.id === logId) ?? null;
      if (!log) {
        throw new Error("No se encontro el log a revertir.");
      }

      if (log.revertedAt) {
        throw new Error("Este log ya fue revertido.");
      }

      if (log.entityType === "expense") {
        const beforeSnapshot = (log.beforeData ?? null) as { expense?: PipelineFinanceExpense; linkedReserve?: PipelineFinanceReserve | null } | null;
        const afterSnapshot = (log.afterData ?? null) as { expense?: PipelineFinanceExpense; linkedReserve?: PipelineFinanceReserve | null } | null;

        if (log.action === "create") {
          if (!afterSnapshot?.expense) {
            throw new Error("El log no tiene snapshot suficiente para revertir.");
          }

          await applyExpenseSnapshot({ ...afterSnapshot.expense, archivedAt: new Date().toISOString() });
          if (afterSnapshot.linkedReserve) {
            await applyReserveSnapshot({ ...afterSnapshot.linkedReserve, archivedAt: new Date().toISOString() });
          }
        } else {
          if (!beforeSnapshot?.expense) {
            throw new Error("El log no tiene estado anterior para restaurar.");
          }

          await applyExpenseSnapshot(beforeSnapshot.expense);

          if (beforeSnapshot.linkedReserve) {
            await applyReserveSnapshot(beforeSnapshot.linkedReserve);
          } else if (afterSnapshot?.linkedReserve) {
            await applyReserveSnapshot({ ...afterSnapshot.linkedReserve, archivedAt: new Date().toISOString() });
          }
        }
      } else if (log.entityType === "reserve") {
        const beforeSnapshot = (log.beforeData ?? null) as { reserve?: PipelineFinanceReserve } | null;
        const afterSnapshot = (log.afterData ?? null) as { reserve?: PipelineFinanceReserve } | null;

        if (log.action === "create") {
          if (!afterSnapshot?.reserve) {
            throw new Error("El log no tiene snapshot suficiente para revertir.");
          }

          await applyReserveSnapshot({ ...afterSnapshot.reserve, archivedAt: new Date().toISOString() });
        } else {
          if (!beforeSnapshot?.reserve) {
            throw new Error("El log no tiene estado anterior para restaurar.");
          }

          await applyReserveSnapshot(beforeSnapshot.reserve);
        }
      } else {
        throw new Error("Por ahora solo se pueden revertir gastos y bolsillos.");
      }

      const revertLog = await createFinanceLogEntry(userId, {
        entityType: log.entityType,
        entityId: log.entityId,
        action: "revert",
        title: `Reversion aplicada: ${log.title}`,
        description: `Se revirtio la operacion registrada el ${log.createdAt.slice(0, 10)}.`,
        amount: log.amount,
        currency: log.currency,
        beforeData: log.afterData,
        afterData: log.beforeData,
      });

      const { error: markError } = await financeDb
        .from("pipeline_finance_logs")
        .update({
          reverted_at: new Date().toISOString(),
          reverted_by_log_id: revertLog?.id ?? null,
        })
        .eq("id", logId);

      if (markError) {
        console.warn("Finance log revert marker failed", markError);
      }

      return logId;
    },
    onError: (error) => {
      toast({
        title: "No se pudo revertir el cambio",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: FINANCE_EXPENSES_KEY }),
        queryClient.invalidateQueries({ queryKey: FINANCE_RESERVES_KEY }),
        queryClient.invalidateQueries({ queryKey: FINANCE_LOGS_KEY }),
      ]);
      toast({ title: "Cambio revertido", description: "El estado anterior ya quedo restaurado en Finance." });
    },
  });

  const createFinanceHostingMutation = useMutation({
    mutationFn: async (input: PipelineFinanceHostingInsertInput) => {
      if (!userId) {
        throw new Error("No hay sesiÃƒÂ³n activa para registrar el hosting.");
      }

      const { data, error } = await financeDb
        .from("pipeline_finance_hosting")
        .insert(toFinanceHostingPayload(userId, input))
        .select("*")
        .single();

      if (error || !data) {
        throw new Error("No se pudo guardar el registro de hosting.");
      }

      return mapFinanceHostingRow(data as Record<string, unknown>);
    },
    onSuccess: (created) => {
      queryClient.setQueryData<PipelineFinanceHosting[]>(FINANCE_HOSTING_KEY, (current = []) => [created, ...current]);
      toast({ title: "Hosting agregado", description: "El ingreso recurrente ya se refleja en Finance." });
    },
    onError: (error) => {
      toast({
        title: "No se pudo guardar el hosting",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const updateFinanceHostingMutation = useMutation({
    mutationFn: async ({ hostingId, input }: { hostingId: string; input: PipelineFinanceHostingUpdateInput }) => {
      if (!userId) {
        throw new Error("No hay sesiÃƒÂ³n activa para editar el hosting.");
      }

      const { data, error } = await financeDb
        .from("pipeline_finance_hosting")
        .update(toFinanceHostingPayload(userId, input))
        .eq("id", hostingId)
        .select("*")
        .single();

      if (error || !data) {
        throw new Error("No se encontro el registro de hosting.");
      }

      return mapFinanceHostingRow(data as Record<string, unknown>);
    },
    onError: (error) => {
      toast({
        title: "No se pudo editar el hosting",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<PipelineFinanceHosting[]>(
        FINANCE_HOSTING_KEY,
        (current = []) => current.map((item) => (item.id === updated.id ? updated : item)),
      );
      toast({
        title: "Hosting actualizado",
        description: "La cobertura recurrente ya refleja el cambio.",
        className:
          "finance-toast border-[#1ed760]/30 bg-[linear-gradient(135deg,#0d1911_0%,#12311c_55%,#0c1510_100%)] text-[#ecfff1] shadow-[0_18px_44px_rgba(6,18,10,0.42)]",
      });
    },
  });

  const deleteFinanceHostingMutation = useMutation({
    mutationFn: async (hostingId: string) => {
      const { error } = await financeDb
        .from("pipeline_finance_hosting")
        .delete()
        .eq("id", hostingId);

      if (error) {
        throw new Error("No se pudo eliminar el hosting.");
      }
      return hostingId;
    },
    onError: (error) => {
      toast({
        title: "No se pudo eliminar el hosting",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: (hostingId) => {
      queryClient.setQueryData<PipelineFinanceHosting[]>(
        FINANCE_HOSTING_KEY,
        (current = []) => current.filter((item) => item.id !== hostingId),
      );
      toast({ title: "Hosting eliminado", description: "El ingreso recurrente ya no cuenta en Finance." });
    },
  });

  const updateFinanceSettingsMutation = useMutation({
    mutationFn: async (input: PipelineFinanceSettingsUpdateInput) => {
      if (!userId) {
        throw new Error("No hay sesiÃƒÂ³n activa para actualizar la tasa.");
      }

      const { data, error } = await financeDb
        .from("pipeline_finance_settings")
        .upsert(
          {
            owner_user_id: userId,
            exchange_rate_usd_to_cop: input.exchangeRateUsdToCop,
          },
          { onConflict: "owner_user_id" },
        )
        .select("*")
        .single();

      if (error || !data) {
        throw new Error("No se pudo actualizar la tasa.");
      }

      return {
        exchangeRateUsdToCop: Number((data as Record<string, unknown>).exchange_rate_usd_to_cop),
      };
    },
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: FINANCE_SETTINGS_KEY });
      const previous = queryClient.getQueryData<PipelineFinanceSettings>(FINANCE_SETTINGS_KEY);
      const nextSettings: PipelineFinanceSettings = {
        exchangeRateUsdToCop: input.exchangeRateUsdToCop,
      };
      queryClient.setQueryData(FINANCE_SETTINGS_KEY, nextSettings);
      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(FINANCE_SETTINGS_KEY, context.previous);
      }

      toast({
        title: "No se pudo actualizar la tasa",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: (nextSettings) => {
      queryClient.setQueryData(FINANCE_SETTINGS_KEY, nextSettings);
      toast({
        title: "Tasa actualizada",
        description: "Los montos en COP ya usan la nueva referencia.",
        className:
          "finance-toast border-[#1ed760]/30 bg-[linear-gradient(135deg,#0d1911_0%,#12311c_55%,#0c1510_100%)] text-[#ecfff1] shadow-[0_18px_44px_rgba(6,18,10,0.42)]",
      });
    },
  });

  const deleteLeadMutation = useMutation({
    mutationFn: (leadId: string) => deleteLead(leadId),
    onMutate: async (leadId) => {
      await queryClient.cancelQueries({ queryKey: LEADS_KEY });
      const previous = queryClient.getQueryData<PipelineLead[]>(LEADS_KEY);

      queryClient.setQueryData<PipelineLead[]>(
        LEADS_KEY,
        (current = []) => current.filter((lead) => lead.id !== leadId),
      );

      return { previous };
    },
    onError: (_, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(LEADS_KEY, context.previous);
      }

      toast({
        title: "No se pudo eliminar lead",
        description: "Se revirtieron los cambios.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      toast({ title: "Lead eliminado" });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (projectId: string) => deleteProject(projectId),
    onMutate: async (projectId) => {
      await queryClient.cancelQueries({ queryKey: PROJECTS_KEY });
      const previous = queryClient.getQueryData<PipelineProject[]>(PROJECTS_KEY);

      queryClient.setQueryData<PipelineProject[]>(
        PROJECTS_KEY,
        (current = []) => current.filter((project) => project.id !== projectId),
      );

      return { previous };
    },
    onError: (_, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROJECTS_KEY, context.previous);
      }

      toast({
        title: "No se pudo eliminar proyecto",
        description: "Se revirtieron los cambios.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      toast({ title: "Proyecto eliminado" });
    },
  });

  const deletePostDeliveryMutation = useMutation({
    mutationFn: (postDeliveryId: string) => deletePostDelivery(postDeliveryId),
    onMutate: async (postDeliveryId) => {
      await queryClient.cancelQueries({ queryKey: POST_KEY });
      const previous = queryClient.getQueryData<PipelinePostDelivery[]>(POST_KEY);

      queryClient.setQueryData<PipelinePostDelivery[]>(
        POST_KEY,
        (current = []) => current.filter((row) => row.id !== postDeliveryId),
      );

      return { previous };
    },
    onError: (_, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(POST_KEY, context.previous);
      }

      toast({
        title: "No se pudo eliminar registro post-entrega",
        description: "Se revirtieron los cambios.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      toast({ title: "Registro post-entrega eliminado" });
    },
  });

  const isLoading =
    userQuery.isLoading ||
    leadsQuery.isLoading ||
    projectsQuery.isLoading ||
    postDeliveryQuery.isLoading ||
    teamTasksQuery.isLoading ||
    financeMovementsQuery.isLoading;

  const isRefetching =
    leadsQuery.isFetching ||
    projectsQuery.isFetching ||
    postDeliveryQuery.isFetching ||
    teamTasksQuery.isFetching ||
    financeMovementsQuery.isFetching ||
    userQuery.isFetching;

  const error =
    userQuery.error ||
    leadsQuery.error ||
    projectsQuery.error ||
    postDeliveryQuery.error ||
    teamTasksQuery.error ||
    financeMovementsQuery.error;

  const activeRows =
    tab === "comercial" ? leads : tab === "proyectos" ? projects : tab === "post-entrega" ? postDelivery : [];

  const filterOptions = useMemo(() => {
    const leadRows = leadsQuery.data ?? [];
    const projectRows = projectsQuery.data ?? [];

    const vendedores = new Set<string>();
    const fuentes = new Set<string>();

    for (const lead of leadRows) {
      if (lead.vendedor) vendedores.add(lead.vendedor);
      if (lead.fuenteLead) fuentes.add(lead.fuenteLead);
    }

    for (const project of projectRows) {
      if (project.desarrolladorAsignado) vendedores.add(project.desarrolladorAsignado);
    }

    return {
      vendedores: Array.from(vendedores).sort((a, b) => a.localeCompare(b)),
      fuentes: Array.from(fuentes).sort((a, b) => a.localeCompare(b)),
    };
  }, [leadsQuery.data, projectsQuery.data]);

  return {
    user: userQuery.data,
    userId,
    isLoading,
    isRefetching,
    error,
    allLeads,
    leads,
    projects,
    postDelivery,
    teamTasks,
    financeExpenses,
    archivedFinanceExpenses,
    financeReserves,
    archivedFinanceReserves,
    financeHosting,
    financeLogs,
    financeSettings,
    financeExchangeRateInfo,
    financeMovements,
    activeRows,
    kpis,
    financeSnapshot,
    filterOptions,
    createLead: (input: LeadInsertInput) => createLeadMutation.mutateAsync(input),
    seedDemoData: () => seedDemoMutation.mutateAsync(),
    deleteDemoData: () => deleteDemoMutation.mutateAsync(),
    updateLead: (leadId: string, input: LeadUpdateInput) =>
      updateLeadMutation.mutateAsync({ leadId, input }),
    bulkUpdateLeads: (payload: BulkLeadPayload) => bulkLeadMutation.mutateAsync(payload),
    updateProject: (projectId: string, input: ProjectUpdateInput) =>
      updateProjectMutation.mutateAsync({ projectId, input }),
    updatePostDelivery: (postDeliveryId: string, input: PostDeliveryUpdateInput) =>
      updatePostDeliveryMutation.mutateAsync({ postDeliveryId, input }),
    createTeamTask: (input: PipelineTeamTaskInsertInput) => createTeamTaskMutation.mutateAsync(input),
    updateTeamTask: (taskId: string, input: PipelineTeamTaskUpdateInput) =>
      updateTeamTaskMutation.mutateAsync({ taskId, input }),
    deleteTeamTask: (taskId: string) => deleteTeamTaskMutation.mutateAsync(taskId),
    createFinanceExpense: (input: PipelineFinanceExpenseInsertInput) => createFinanceExpenseMutation.mutateAsync(input),
    updateFinanceExpense: (expenseId: string, input: PipelineFinanceExpenseUpdateInput) =>
      updateFinanceExpenseMutation.mutateAsync({ movementId: expenseId, input }),
    deleteFinanceExpense: (expenseId: string) => deleteFinanceExpenseMutation.mutateAsync(expenseId),
    restoreFinanceExpense: (expenseId: string) => restoreFinanceExpenseMutation.mutateAsync(expenseId),
    createFinanceReserve: (input: PipelineFinanceReserveInsertInput) => createFinanceReserveMutation.mutateAsync(input),
    updateFinanceReserve: (reserveId: string, input: PipelineFinanceReserveUpdateInput) =>
      updateFinanceReserveMutation.mutateAsync({ reserveId, input }),
    deleteFinanceReserve: (reserveId: string) => deleteFinanceReserveMutation.mutateAsync(reserveId),
    restoreFinanceReserve: (reserveId: string) => restoreFinanceReserveMutation.mutateAsync(reserveId),
    revertFinanceLog: (logId: string) => revertFinanceLogMutation.mutateAsync(logId),
    createFinanceHosting: (input: PipelineFinanceHostingInsertInput) => createFinanceHostingMutation.mutateAsync(input),
    updateFinanceHosting: (hostingId: string, input: PipelineFinanceHostingUpdateInput) =>
      updateFinanceHostingMutation.mutateAsync({ hostingId, input }),
    deleteFinanceHosting: (hostingId: string) => deleteFinanceHostingMutation.mutateAsync(hostingId),
    updateFinanceSettings: (input: PipelineFinanceSettingsUpdateInput) => updateFinanceSettingsMutation.mutateAsync(input),
    createFinanceMovement: (input: PipelineFinanceMovementInsertInput) =>
      createFinanceExpenseMutation.mutateAsync(input),
    updateFinanceMovement: (movementId: string, input: PipelineFinanceMovementUpdateInput) =>
      updateFinanceExpenseMutation.mutateAsync({ movementId, input }),
    deleteFinanceMovement: (movementId: string) => deleteFinanceExpenseMutation.mutateAsync(movementId),
    restoreFinanceMovement: (movementId: string) => restoreFinanceMovementMutation.mutateAsync(movementId),
    deleteLead: (leadId: string) => deleteLeadMutation.mutateAsync(leadId),
    deleteProject: (projectId: string) => deleteProjectMutation.mutateAsync(projectId),
    deletePostDelivery: (postDeliveryId: string) => deletePostDeliveryMutation.mutateAsync(postDeliveryId),
    isMutating:
      createLeadMutation.isPending ||
      seedDemoMutation.isPending ||
      deleteDemoMutation.isPending ||
      updateLeadMutation.isPending ||
      bulkLeadMutation.isPending ||
      updateProjectMutation.isPending ||
      updatePostDeliveryMutation.isPending ||
      createTeamTaskMutation.isPending ||
      updateTeamTaskMutation.isPending ||
      deleteTeamTaskMutation.isPending ||
      createFinanceExpenseMutation.isPending ||
      updateFinanceExpenseMutation.isPending ||
      deleteFinanceExpenseMutation.isPending ||
      restoreFinanceExpenseMutation.isPending ||
      createFinanceReserveMutation.isPending ||
      updateFinanceReserveMutation.isPending ||
      deleteFinanceReserveMutation.isPending ||
      restoreFinanceReserveMutation.isPending ||
      revertFinanceLogMutation.isPending ||
      createFinanceHostingMutation.isPending ||
      updateFinanceHostingMutation.isPending ||
      deleteFinanceHostingMutation.isPending ||
      updateFinanceSettingsMutation.isPending ||
      deleteLeadMutation.isPending ||
      deleteProjectMutation.isPending ||
      deletePostDeliveryMutation.isPending,
    isSeedingDemo: seedDemoMutation.isPending,
    isDeletingDemo: deleteDemoMutation.isPending,
    refetchAll: () => {
      queryClient.invalidateQueries({ queryKey: LEADS_KEY });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
      queryClient.invalidateQueries({ queryKey: TEAM_TASKS_KEY });
      queryClient.invalidateQueries({ queryKey: FINANCE_EXPENSES_KEY });
      queryClient.invalidateQueries({ queryKey: FINANCE_RESERVES_KEY });
      queryClient.invalidateQueries({ queryKey: FINANCE_HOSTING_KEY });
      queryClient.invalidateQueries({ queryKey: FINANCE_SETTINGS_KEY });
      queryClient.invalidateQueries({ queryKey: FINANCE_EXCHANGE_RATE_KEY });
    },
  };
}

