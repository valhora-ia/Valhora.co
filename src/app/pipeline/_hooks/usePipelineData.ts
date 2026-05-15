import { useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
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
const FINANCE_EXCHANGE_RATE_KEY = ["pipeline", "finance-exchange-rate"] as const;
const FINANCE_MOVEMENTS_KEY = FINANCE_EXPENSES_KEY;
const TIMELINE_TASKS_STORAGE_KEY = "pipeline:timeline-team-tasks";
const DEV_TIMELINE_SEED_MARKER_KEY = "pipeline:timeline-team-tasks:dev-cases-v1";
const FINANCE_EXPENSES_STORAGE_KEY = "pipeline:finance:expenses";
const FINANCE_RESERVES_STORAGE_KEY = "pipeline:finance:reserves";
const FINANCE_HOSTING_STORAGE_KEY = "pipeline:finance:hosting";
const FINANCE_SETTINGS_STORAGE_KEY = "pipeline:finance:settings";
const FINANCE_DEFAULTS_MARKER_KEY = "pipeline:finance:defaults-v5";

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
      responsible: "Juan León",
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
      responsible: "Juan León",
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

function createId(): string {
  const now = new Date().toISOString();
  return typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : now;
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

function writeStoredJson(storageKey: string, value: unknown): void {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(value));
}

function readStoredFinanceExpenses(): PipelineFinanceExpense[] {
  const parsed = readStoredJson<unknown[]>(FINANCE_EXPENSES_STORAGE_KEY, []);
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
  const parsed = readStoredJson<unknown[]>(FINANCE_RESERVES_STORAGE_KEY, []);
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
  const parsed = readStoredJson<unknown[]>(FINANCE_HOSTING_STORAGE_KEY, []);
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

function buildFinanceExpenseRecord(
  ownerUserId: string,
  input: PipelineFinanceExpenseInsertInput,
): PipelineFinanceExpense {
  const now = new Date().toISOString();

  return {
    id: createId(),
    createdAt: now,
    updatedAt: now,
    ownerUserId,
    name: input.name,
    category: input.category,
    amount: input.amount,
    currency: input.currency,
    frequency: input.frequency,
    status: input.status,
    date: input.date,
    subscriptionStartDate: input.subscriptionStartDate ?? null,
    renewalDay: input.renewalDay ?? null,
    notes: input.notes?.trim() ?? "",
    relatedProjectId: input.relatedProjectId ?? null,
  };
}

function patchFinanceExpense(
  current: PipelineFinanceExpense,
  input: PipelineFinanceExpenseUpdateInput,
): PipelineFinanceExpense {
  return {
    ...current,
    name: input.name,
    category: input.category,
    amount: input.amount,
    currency: input.currency,
    frequency: input.frequency,
    status: input.status,
    date: input.date,
    subscriptionStartDate: input.subscriptionStartDate ?? null,
    renewalDay: input.renewalDay ?? null,
    notes: input.notes?.trim() ?? "",
    relatedProjectId: input.relatedProjectId ?? null,
    updatedAt: new Date().toISOString(),
  };
}

function buildFinanceReserveRecord(
  ownerUserId: string,
  input: PipelineFinanceReserveInsertInput,
): PipelineFinanceReserve {
  const now = new Date().toISOString();

  return {
    id: createId(),
    createdAt: now,
    updatedAt: now,
    ownerUserId,
    clientName: input.clientName,
    reserveType: input.reserveType,
    expenseId: input.expenseId ?? null,
    amount: input.amount,
    currency: input.currency,
    coverageStartDate: input.coverageStartDate ?? null,
    coverageMonths: input.coverageMonths ?? null,
    renewalDate: input.renewalDate ?? null,
    status: input.status,
    notes: input.notes?.trim() ?? "",
    relatedProjectId: input.relatedProjectId ?? null,
    history: input.history ?? [],
  };
}

function patchFinanceReserve(
  current: PipelineFinanceReserve,
  input: PipelineFinanceReserveUpdateInput,
): PipelineFinanceReserve {
  return {
    ...current,
    clientName: input.clientName,
    reserveType: input.reserveType,
    expenseId: input.expenseId ?? null,
    amount: input.amount,
    currency: input.currency,
    coverageStartDate: input.coverageStartDate ?? null,
    coverageMonths: input.coverageMonths ?? null,
    renewalDate: input.renewalDate ?? null,
    status: input.status,
    notes: input.notes?.trim() ?? "",
    relatedProjectId: input.relatedProjectId ?? null,
    history: input.history ?? current.history,
    updatedAt: new Date().toISOString(),
  };
}

function buildFinanceHostingRecord(
  ownerUserId: string,
  input: PipelineFinanceHostingInsertInput,
): PipelineFinanceHosting {
  const now = new Date().toISOString();

  return {
    id: createId(),
    createdAt: now,
    updatedAt: now,
    ownerUserId,
    clientName: input.clientName,
    plan: input.plan,
    amountCharged: input.amountCharged,
    currency: input.currency,
    startDate: input.startDate,
    renewalDate: input.renewalDate,
    paymentStatus: input.paymentStatus,
    notes: input.notes?.trim() ?? "",
    relatedProjectId: input.relatedProjectId ?? null,
  };
}

function patchFinanceHosting(
  current: PipelineFinanceHosting,
  input: PipelineFinanceHostingUpdateInput,
): PipelineFinanceHosting {
  return {
    ...current,
    clientName: input.clientName,
    plan: input.plan,
    amountCharged: input.amountCharged,
    currency: input.currency,
    startDate: input.startDate,
    renewalDate: input.renewalDate,
    paymentStatus: input.paymentStatus,
    notes: input.notes?.trim() ?? "",
    relatedProjectId: input.relatedProjectId ?? null,
    updatedAt: new Date().toISOString(),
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

const readStoredFinanceMovements = readStoredFinanceExpenses;
const writeStoredFinanceMovements = (movements: PipelineFinanceExpense[]) =>
  writeStoredJson(FINANCE_EXPENSES_STORAGE_KEY, movements);
const buildFinanceMovementRecord = buildFinanceExpenseRecord;
const patchFinanceMovement = patchFinanceExpense;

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
    queryFn: async () => readStoredFinanceExpenses(),
    enabled: Boolean(userQuery.data),
    staleTime: Number.POSITIVE_INFINITY,
  });

  const financeReservesQuery = useQuery({
    queryKey: FINANCE_RESERVES_KEY,
    queryFn: async () => readStoredFinanceReserves(),
    enabled: Boolean(userQuery.data),
    staleTime: Number.POSITIVE_INFINITY,
  });

  const financeHostingQuery = useQuery({
    queryKey: FINANCE_HOSTING_KEY,
    queryFn: async () => readStoredFinanceHosting(),
    enabled: Boolean(userQuery.data),
    staleTime: Number.POSITIVE_INFINITY,
  });

  const financeSettingsQuery = useQuery({
    queryKey: FINANCE_SETTINGS_KEY,
    queryFn: async () => readStoredFinanceSettings(),
    enabled: Boolean(userQuery.data),
    staleTime: Number.POSITIVE_INFINITY,
  });

  const financeExchangeRateQuery = useQuery({
    queryKey: FINANCE_EXCHANGE_RATE_KEY,
    queryFn: async () => fetchUsdCopExchangeRate(readStoredFinanceSettings().exchangeRateUsdToCop),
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
  const financeExpenses = useMemo(() => financeExpensesQuery.data ?? [], [financeExpensesQuery.data]);
  const financeReserves = useMemo(() => financeReservesQuery.data ?? [], [financeReservesQuery.data]);
  const financeHosting = useMemo(() => financeHostingQuery.data ?? [], [financeHostingQuery.data]);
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
    if (!userId || typeof window === "undefined") {
      return;
    }

    if (window.localStorage.getItem(FINANCE_DEFAULTS_MARKER_KEY) === "done") {
      return;
    }

    const nextSettings: PipelineFinanceSettings = { exchangeRateUsdToCop: FINANCE_DEFAULT_EXCHANGE_RATE };
    const seededExpenses = buildDefaultFinanceExpenses(userId);
    const seededPockets = buildDefaultFinancePockets(userId);
    const seededHosting: PipelineFinanceHosting[] = [];

    writeStoredJson(FINANCE_SETTINGS_STORAGE_KEY, nextSettings);
    writeStoredJson(FINANCE_EXPENSES_STORAGE_KEY, seededExpenses);
    writeStoredJson(FINANCE_RESERVES_STORAGE_KEY, seededPockets);
    writeStoredJson(FINANCE_HOSTING_STORAGE_KEY, seededHosting);

    queryClient.setQueryData(FINANCE_SETTINGS_KEY, nextSettings);
    queryClient.setQueryData(FINANCE_EXPENSES_KEY, seededExpenses);
    queryClient.setQueryData(FINANCE_RESERVES_KEY, seededPockets);
    queryClient.setQueryData(FINANCE_HOSTING_KEY, seededHosting);

    window.localStorage.setItem(FINANCE_DEFAULTS_MARKER_KEY, "done");
  }, [queryClient, userId]);

  useEffect(() => {
    if (!financeExchangeRateQuery.data || financeExchangeRateQuery.data.isFallback) {
      return;
    }

    const nextSettings: PipelineFinanceSettings = {
      exchangeRateUsdToCop: financeExchangeRateQuery.data.rate,
    };
    writeStoredJson(FINANCE_SETTINGS_STORAGE_KEY, nextSettings);
    queryClient.setQueryData(FINANCE_SETTINGS_KEY, nextSettings);
  }, [financeExchangeRateQuery.data, queryClient]);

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

  const createLeadMutation = useMutation({
    mutationFn: createLead,
    onSuccess: (created) => {
      queryClient.setQueryData<PipelineLead[]>(LEADS_KEY, (current = []) => [created, ...current]);
      toast({ title: "Lead creado", description: "El registro se guardó correctamente." });
    },
    onError: (error) => {
      toast({
        title: "Error al crear lead",
        description: getErrorMessage(error, "Revisa la sesión y los datos ingresados."),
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
        title: "Actualización masiva falló",
        description: getErrorMessage(error, "Se revirtieron los cambios."),
        variant: "destructive",
      });
    },
    onSuccess: (count) => {
      toast({ title: "Actualización masiva completada", description: `${count} leads actualizados.` });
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
        throw new Error("No hay sesiÃ³n activa para registrar el movimiento.");
      }

      const current = readStoredFinanceMovements();
      const created = buildFinanceMovementRecord(userId, input);
      writeStoredFinanceMovements([created, ...current]);
      return created;
    },
    onSuccess: (created) => {
      queryClient.setQueryData<PipelineFinanceMovement[]>(
        FINANCE_MOVEMENTS_KEY,
        (current = []) => [created, ...current],
      );
      toast({ title: "Movimiento registrado", description: "Valhora Finance actualizÃ³ la caja y el radar de pagos." });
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
      const current = readStoredFinanceMovements();
      const updatedItems = current.map((movement) =>
        movement.id === movementId ? patchFinanceMovement(movement, input) : movement,
      );
      const updated = updatedItems.find((movement) => movement.id === movementId);

      if (!updated) {
        throw new Error("No se encontrÃ³ el movimiento financiero.");
      }

      writeStoredFinanceMovements(updatedItems);
      return updated;
    },
    onMutate: async ({ movementId, input }) => {
      await queryClient.cancelQueries({ queryKey: FINANCE_MOVEMENTS_KEY });
      const previous = queryClient.getQueryData<PipelineFinanceMovement[]>(FINANCE_MOVEMENTS_KEY);

      queryClient.setQueryData<PipelineFinanceMovement[]>(
        FINANCE_MOVEMENTS_KEY,
        (current = []) =>
          current.map((movement) =>
            movement.id === movementId ? patchFinanceMovement(movement, input) : movement,
          ),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(FINANCE_MOVEMENTS_KEY, context.previous);
      }

      toast({
        title: "No se pudo editar el movimiento",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<PipelineFinanceMovement[]>(
        FINANCE_MOVEMENTS_KEY,
        (current = []) => current.map((movement) => (movement.id === updated.id ? updated : movement)),
      );
      toast({ title: "Movimiento actualizado", description: "La proyecciÃ³n financiera ya refleja el cambio." });
    },
  });

  const deleteFinanceMovementMutation = useMutation({
    mutationFn: async (movementId: string) => {
      const current = readStoredFinanceMovements();
      writeStoredFinanceMovements(current.filter((movement) => movement.id !== movementId));
      return movementId;
    },
    onMutate: async (movementId) => {
      await queryClient.cancelQueries({ queryKey: FINANCE_MOVEMENTS_KEY });
      const previous = queryClient.getQueryData<PipelineFinanceMovement[]>(FINANCE_MOVEMENTS_KEY);

      queryClient.setQueryData<PipelineFinanceMovement[]>(
        FINANCE_MOVEMENTS_KEY,
        (current = []) => current.filter((movement) => movement.id !== movementId),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(FINANCE_MOVEMENTS_KEY, context.previous);
      }

      toast({
        title: "No se pudo eliminar el movimiento",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const updateFinanceExpenseMutation = updateFinanceMovementMutation;
  const deleteFinanceExpenseMutation = deleteFinanceMovementMutation;

  const createFinanceReserveMutation = useMutation({
    mutationFn: async (input: PipelineFinanceReserveInsertInput) => {
      if (!userId) {
        throw new Error("No hay sesion activa para registrar la reserva.");
      }

      const current = readStoredFinanceReserves();
      const created = buildFinanceReserveRecord(userId, input);
      writeStoredJson(FINANCE_RESERVES_STORAGE_KEY, [created, ...current]);
      return created;
    },
    onSuccess: (created) => {
      queryClient.setQueryData<PipelineFinanceReserve[]>(FINANCE_RESERVES_KEY, (current = []) => [created, ...current]);
      toast({ title: "Reserva creada", description: "El dinero restringido ya quedo separado en el panel." });
    },
    onError: (error) => {
      toast({
        title: "No se pudo guardar la reserva",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const updateFinanceReserveMutation = useMutation({
    mutationFn: async ({ reserveId, input }: { reserveId: string; input: PipelineFinanceReserveUpdateInput }) => {
      const current = readStoredFinanceReserves();
      const updatedItems = current.map((reserve) => (reserve.id === reserveId ? patchFinanceReserve(reserve, input) : reserve));
      const updated = updatedItems.find((reserve) => reserve.id === reserveId);

      if (!updated) {
        throw new Error("No se encontro la reserva.");
      }

      writeStoredJson(FINANCE_RESERVES_STORAGE_KEY, updatedItems);
      return updated;
    },
    onMutate: async ({ reserveId, input }) => {
      await queryClient.cancelQueries({ queryKey: FINANCE_RESERVES_KEY });
      const previous = queryClient.getQueryData<PipelineFinanceReserve[]>(FINANCE_RESERVES_KEY);

      queryClient.setQueryData<PipelineFinanceReserve[]>(
        FINANCE_RESERVES_KEY,
        (current = []) => current.map((reserve) => (reserve.id === reserveId ? patchFinanceReserve(reserve, input) : reserve)),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(FINANCE_RESERVES_KEY, context.previous);
      }

      toast({
        title: "No se pudo editar la reserva",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<PipelineFinanceReserve[]>(
        FINANCE_RESERVES_KEY,
        (current = []) => current.map((reserve) => (reserve.id === updated.id ? updated : reserve)),
      );
      toast({ title: "Reserva actualizada", description: "La separacion de bolsillos ya quedo al dia." });
    },
  });

  const deleteFinanceReserveMutation = useMutation({
    mutationFn: async (reserveId: string) => {
      const current = readStoredFinanceReserves();
      writeStoredJson(FINANCE_RESERVES_STORAGE_KEY, current.filter((reserve) => reserve.id !== reserveId));
      return reserveId;
    },
    onMutate: async (reserveId) => {
      await queryClient.cancelQueries({ queryKey: FINANCE_RESERVES_KEY });
      const previous = queryClient.getQueryData<PipelineFinanceReserve[]>(FINANCE_RESERVES_KEY);

      queryClient.setQueryData<PipelineFinanceReserve[]>(
        FINANCE_RESERVES_KEY,
        (current = []) => current.filter((reserve) => reserve.id !== reserveId),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(FINANCE_RESERVES_KEY, context.previous);
      }

      toast({
        title: "No se pudo eliminar la reserva",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const createFinanceHostingMutation = useMutation({
    mutationFn: async (input: PipelineFinanceHostingInsertInput) => {
      if (!userId) {
        throw new Error("No hay sesion activa para registrar el hosting.");
      }

      const current = readStoredFinanceHosting();
      const created = buildFinanceHostingRecord(userId, input);
      writeStoredJson(FINANCE_HOSTING_STORAGE_KEY, [created, ...current]);
      return created;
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
      const current = readStoredFinanceHosting();
      const updatedItems = current.map((item) => (item.id === hostingId ? patchFinanceHosting(item, input) : item));
      const updated = updatedItems.find((item) => item.id === hostingId);

      if (!updated) {
        throw new Error("No se encontro el registro de hosting.");
      }

      writeStoredJson(FINANCE_HOSTING_STORAGE_KEY, updatedItems);
      return updated;
    },
    onMutate: async ({ hostingId, input }) => {
      await queryClient.cancelQueries({ queryKey: FINANCE_HOSTING_KEY });
      const previous = queryClient.getQueryData<PipelineFinanceHosting[]>(FINANCE_HOSTING_KEY);

      queryClient.setQueryData<PipelineFinanceHosting[]>(
        FINANCE_HOSTING_KEY,
        (current = []) => current.map((item) => (item.id === hostingId ? patchFinanceHosting(item, input) : item)),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(FINANCE_HOSTING_KEY, context.previous);
      }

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
      toast({ title: "Hosting actualizado", description: "La cobertura recurrente ya refleja el cambio." });
    },
  });

  const deleteFinanceHostingMutation = useMutation({
    mutationFn: async (hostingId: string) => {
      const current = readStoredFinanceHosting();
      writeStoredJson(FINANCE_HOSTING_STORAGE_KEY, current.filter((item) => item.id !== hostingId));
      return hostingId;
    },
    onMutate: async (hostingId) => {
      await queryClient.cancelQueries({ queryKey: FINANCE_HOSTING_KEY });
      const previous = queryClient.getQueryData<PipelineFinanceHosting[]>(FINANCE_HOSTING_KEY);

      queryClient.setQueryData<PipelineFinanceHosting[]>(
        FINANCE_HOSTING_KEY,
        (current = []) => current.filter((item) => item.id !== hostingId),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(FINANCE_HOSTING_KEY, context.previous);
      }

      toast({
        title: "No se pudo eliminar el hosting",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const updateFinanceSettingsMutation = useMutation({
    mutationFn: async (input: PipelineFinanceSettingsUpdateInput) => {
      const nextSettings: PipelineFinanceSettings = {
        exchangeRateUsdToCop: input.exchangeRateUsdToCop,
      };
      writeStoredJson(FINANCE_SETTINGS_STORAGE_KEY, nextSettings);
      return nextSettings;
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
    onSuccess: () => {
      toast({ title: "Tasa actualizada", description: "Los montos en COP ya usan la nueva referencia." });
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
    financeReserves,
    financeHosting,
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
      updateFinanceExpenseMutation.mutateAsync({ expenseId, input }),
    deleteFinanceExpense: (expenseId: string) => deleteFinanceExpenseMutation.mutateAsync(expenseId),
    createFinanceReserve: (input: PipelineFinanceReserveInsertInput) => createFinanceReserveMutation.mutateAsync(input),
    updateFinanceReserve: (reserveId: string, input: PipelineFinanceReserveUpdateInput) =>
      updateFinanceReserveMutation.mutateAsync({ reserveId, input }),
    deleteFinanceReserve: (reserveId: string) => deleteFinanceReserveMutation.mutateAsync(reserveId),
    createFinanceHosting: (input: PipelineFinanceHostingInsertInput) => createFinanceHostingMutation.mutateAsync(input),
    updateFinanceHosting: (hostingId: string, input: PipelineFinanceHostingUpdateInput) =>
      updateFinanceHostingMutation.mutateAsync({ hostingId, input }),
    deleteFinanceHosting: (hostingId: string) => deleteFinanceHostingMutation.mutateAsync(hostingId),
    updateFinanceSettings: (input: PipelineFinanceSettingsUpdateInput) => updateFinanceSettingsMutation.mutateAsync(input),
    createFinanceMovement: (input: PipelineFinanceMovementInsertInput) =>
      createFinanceExpenseMutation.mutateAsync(input),
    updateFinanceMovement: (movementId: string, input: PipelineFinanceMovementUpdateInput) =>
      updateFinanceExpenseMutation.mutateAsync({ expenseId: movementId, input }),
    deleteFinanceMovement: (movementId: string) => deleteFinanceExpenseMutation.mutateAsync(movementId),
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
      createFinanceReserveMutation.isPending ||
      updateFinanceReserveMutation.isPending ||
      deleteFinanceReserveMutation.isPending ||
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

