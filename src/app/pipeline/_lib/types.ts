import type { SellerName } from "./sellers";

export const PIPELINE_STATES = [
  "Contacto",
  "Demo",
  "Brief + Cotizador Enviado",
  "MVP",
  "Cerrado Ganado",
  "Cerrado Perdido",
] as const;

export const PROJECT_STATES = [
  "Brief",
  "Diseño",
  "Desarrollo (Front-end)",
  "Desarrollo (Back-end)",
  "Iteración",
  "Esperando aprobación del cliente",
  "Desplegado",
] as const;

export const PROJECT_DEVELOPER_OPTIONS = [
  "Santiago Navarrete",
  "Juan Leon",
  "Juan Leon + Santiago Navarrete",
] as const;

export const CONTACT_METHOD_OPTIONS = [
  "Llamada",
  "Mensaje",
  "Correo",
  "Voz a voz",
  "Referido",
] as const;

export const PAYMENT_METHOD_OPTIONS = ["Transferencia", "Efectivo"] as const;

export const PROBABILITY_LEVEL_OPTIONS = ["Baja", "Media", "Alta"] as const;

export const PRIORITY_OPTIONS = ["Alta", "Media", "Baja"] as const;

export const NEXT_ACTION_OPTIONS = [
  "Llamar",
  "WhatsApp",
  "Email",
  "Demo",
  "Reunión",
  "Follow-up",
  "Cerrar",
] as const;

export const FINANCE_CURRENCIES = ["COP", "USD"] as const;

export const FINANCE_EXPENSE_CATEGORIES = [
  "Software",
  "Dominios",
  "Hosting",
  "Nomina",
  "Marketing",
  "Impuestos",
  "Operacion",
  "Administrativo",
  "Retiros socios",
  "Otros",
] as const;

export const FINANCE_EXPENSE_FREQUENCIES = ["monthly", "annual", "one_time"] as const;

export const FINANCE_EXPENSE_STATUSES = ["active", "pending", "paid", "paused"] as const;

export const FINANCE_RESERVE_TYPES = ["subscription", "domain", "hosting", "lovable", "chatgpt", "buffer", "tax", "custom"] as const;

export const FINANCE_RESERVE_STATUSES = ["reserved", "pending", "released"] as const;

export const FINANCE_HOSTING_PLANS = ["monthly", "annual"] as const;

export const FINANCE_HOSTING_PAYMENT_STATUSES = ["paid", "pending", "overdue"] as const;
export const FINANCE_LOG_ENTITY_TYPES = ["expense", "reserve", "hosting", "settings"] as const;
export const FINANCE_LOG_ACTIONS = ["create", "update", "archive", "restore", "revert"] as const;

export const PIPELINE_TABS = ["comercial", "proyectos", "post-entrega", "finance"] as const;

export const TAB_LABELS: Record<PipelineTab, string> = {
  comercial: "Comercial",
  proyectos: "Proyectos",
  "post-entrega": "Post-Entrega",
  finance: "Valhora Finance",
};

export const PIPELINE_VIEWS = ["tabla", "kanban", "calendario", "timeline", "panel"] as const;

export type PipelineState = (typeof PIPELINE_STATES)[number];
export type ProjectState = (typeof PROJECT_STATES)[number];
export type ProjectDeveloper = (typeof PROJECT_DEVELOPER_OPTIONS)[number];
export type ContactMethod = (typeof CONTACT_METHOD_OPTIONS)[number];
export type PaymentMethod = (typeof PAYMENT_METHOD_OPTIONS)[number];
export type ProbabilityLevel = (typeof PROBABILITY_LEVEL_OPTIONS)[number];
export type Priority = (typeof PRIORITY_OPTIONS)[number];
export type NextAction = (typeof NEXT_ACTION_OPTIONS)[number];
export type FinanceCurrency = (typeof FINANCE_CURRENCIES)[number];
export type FinanceExpenseCategory = (typeof FINANCE_EXPENSE_CATEGORIES)[number];
export type FinanceExpenseFrequency = (typeof FINANCE_EXPENSE_FREQUENCIES)[number];
export type FinanceExpenseStatus = (typeof FINANCE_EXPENSE_STATUSES)[number];
export type FinanceReserveType = (typeof FINANCE_RESERVE_TYPES)[number];
export type FinanceReserveStatus = (typeof FINANCE_RESERVE_STATUSES)[number];
export type FinanceHostingPlan = (typeof FINANCE_HOSTING_PLANS)[number];
export type FinanceHostingPaymentStatus = (typeof FINANCE_HOSTING_PAYMENT_STATUSES)[number];
export type FinanceLogEntityType = (typeof FINANCE_LOG_ENTITY_TYPES)[number];
export type FinanceLogAction = (typeof FINANCE_LOG_ACTIONS)[number];
export type PipelineTab = (typeof PIPELINE_TABS)[number];
export type PipelineView = (typeof PIPELINE_VIEWS)[number];

export interface PipelineLead {
  id: string;
  createdAt: string;
  updatedAt: string;
  ownerUserId: string;
  nombreNegocio: string;
  contacto: ContactMethod | "";
  telefono: string;
  email: string;
  instagram: string;
  ciudad: string;
  pais: string;
  vendedor: string;
  fuenteLead: string;
  ticketEstimado: number | null;
  ticketFinal: number | null;
  metodoPago: PaymentMethod | "";
  pagoInicialRecibido: boolean;
  montoPagado: number;
  saldoPendiente: number | null;
  fechasClave: string | null;
  ultimoContacto: string | null;
  proximaAccion: NextAction | null;
  prioridad: Priority;
  probabilidad: number;
  estado: PipelineState;
  notes: string;
}

export interface PipelineProject {
  id: string;
  createdAt: string;
  updatedAt: string;
  ownerUserId: string;
  leadId: string;
  cliente: string;
  pais: string;
  desarrolladorAsignado: string;
  fechaInicio: string | null;
  fechaEntregaEstimada: string | null;
  estadoProduccion: ProjectState;
  pagoFinalRecibido: boolean;
  lovableUrl: string;
  githubUrl: string;
  leadEstado?: PipelineState;
  leadCiudad?: string;
  leadPais?: string;
  leadTicketFinal?: number | null;
  leadMontoPagado?: number;
  leadSaldoPendiente?: number | null;
  leadNotes?: string;
}

export interface PipelinePostDelivery {
  id: string;
  createdAt: string;
  updatedAt: string;
  ownerUserId: string;
  leadId: string;
  cliente: string;
  fechaEntrega: string | null;
  fechaFollowUp: string | null;
  resultado: string;
  ofrecioMantenimiento: boolean;
  aceptoMantenimiento: boolean;
  leadNotes?: string;
}

export interface PipelineTeamTask {
  id: string;
  createdAt: string;
  updatedAt: string;
  ownerUserId: string;
  title: string;
  responsible: SellerName;
  startDate: string;
  endDate: string;
  projectId: string | null;
}

export interface PipelineFinanceExpense {
  id: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
  ownerUserId: string;
  name: string;
  category: FinanceExpenseCategory;
  amount: number;
  currency: FinanceCurrency;
  frequency: FinanceExpenseFrequency;
  status: FinanceExpenseStatus;
  date: string;
  subscriptionStartDate: string | null;
  renewalDay: number | null;
  notes: string;
  relatedProjectId: string | null;
}

export interface PipelineFinanceReserveHistoryEntry {
  id: string;
  createdAt: string;
  amount: number;
  currency: FinanceCurrency;
  monthsAdded: number | null;
  coverageStartDate: string | null;
  coverageEndDate: string | null;
  note: string;
}

export interface PipelineFinanceReserve {
  id: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
  ownerUserId: string;
  clientName: string;
  reserveType: FinanceReserveType;
  expenseId: string | null;
  amount: number;
  currency: FinanceCurrency;
  coverageStartDate: string | null;
  coverageMonths: number | null;
  renewalDate: string | null;
  status: FinanceReserveStatus;
  notes: string;
  relatedProjectId: string | null;
  history: PipelineFinanceReserveHistoryEntry[];
}

export interface PipelineFinanceHosting {
  id: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string | null;
  ownerUserId: string;
  clientName: string;
  plan: FinanceHostingPlan;
  amountCharged: number;
  currency: FinanceCurrency;
  startDate: string;
  renewalDate: string;
  paymentStatus: FinanceHostingPaymentStatus;
  notes: string;
  relatedProjectId: string | null;
}

export interface PipelineFinanceSettings {
  exchangeRateUsdToCop: number;
}

export interface PipelineFinanceLog {
  id: string;
  createdAt: string;
  ownerUserId: string;
  entityType: FinanceLogEntityType;
  entityId: string | null;
  action: FinanceLogAction;
  title: string;
  description: string;
  amount: number | null;
  currency: FinanceCurrency | null;
  beforeData: Record<string, unknown> | null;
  afterData: Record<string, unknown> | null;
  revertedAt: string | null;
  revertedByLogId: string | null;
}

export interface FinanceExchangeRateInfo {
  rate: number;
  date: string | null;
  source: string;
  isFallback: boolean;
}

export type SortDirection = "asc" | "desc";

export type PipelineSortBy =
  | "ticket_estimado"
  | "ticket_final"
  | "fechas_clave"
  | "updated_at"
  | "probabilidad"
  | "fecha_entrega_estimada"
  | "fecha_follow_up";

export interface PipelineFilters {
  search: string;
  vendedor: string;
  pais: string;
  ciudad: string;
  fuenteLead: string;
  estados: string[];
  dateFrom: string;
  dateTo: string;
  onlyMine: boolean;
  orderBy: PipelineSortBy;
  orderDirection: SortDirection;
}

export interface PipelineKpis {
  totalCount: number;
  totalOpportunities: number;
  totalWon: number;
  totalPendingCollection: number;
  statusCounts: Array<{ estado: string; count: number }>;
}

export interface FinanceSnapshot {
  freeCash: number;
  totalCollected: number;
  pipelineCollected: number;
  hostingCollected: number;
  pendingCollection: number;
  restrictedMoney: number;
  reservedDomain: number;
  reservedHosting: number;
  reservedLovable: number;
  reservedChatgpt: number;
  reservedOperations: number;
  monthlyFixedExpenses: number;
  estimatedProfit: number;
  hostingIncomeMonthly: number;
  hostingIncomeMonthlyUsd: number;
  lovableCoverageRatio: number;
  lovableCoverageGap: number;
  upcomingCount: number;
  activeAlertsCount: number;
  fixedCostsCovered: boolean;
  activeRecurringClients: number;
  expensesTrackedCount: number;
  exchangeRateUsdToCop: number;
  chatgptMonthlyCost: number;
  lovableMonthlyCost: number;
  lovableReservedMonths: number;
  chatgptReservedMonths: number;
  alerts: FinanceAlert[];
  upcomingItems: FinanceUpcomingItem[];
  statusCounts: Array<{ estado: string; count: number }>;
}

export interface FinanceAlert {
  id: string;
  tone: "critical" | "warning" | "info" | "positive";
  title: string;
  description: string;
  dueDate?: string | null;
  amount?: number;
}

export interface FinanceUpcomingItem {
  id: string;
  kind: "expense" | "reserve" | "hosting";
  title: string;
  subtitle: string;
  dueDate: string;
  amount: number;
  tone: "critical" | "warning" | "info";
}

export interface ActivityLog {
  id: string;
  ownerUserId: string;
  entityType: "lead" | "project" | "post_delivery";
  entityId: string;
  action: string;
  fieldName: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export interface ViewOption {
  value: PipelineView;
  label: string;
}

export type ComercialView = "tabla" | "kanban" | "calendario";
export type ProyectosView = "tabla" | "kanban" | "timeline" | "calendario";
export type PostEntregaView = "tabla" | "calendario";
export type FinanceView = "panel";

export const TAB_VIEWS: Record<PipelineTab, readonly ViewOption[]> = {
  comercial: [
    { value: "tabla", label: "Tabla" },
    { value: "kanban", label: "Kanban" },
    { value: "calendario", label: "Calendario" },
  ],
  proyectos: [
    { value: "tabla", label: "Tabla" },
    { value: "kanban", label: "Kanban" },
    { value: "timeline", label: "Timeline" },
    { value: "calendario", label: "Calendario" },
  ],
  "post-entrega": [
    { value: "tabla", label: "Tabla" },
    { value: "calendario", label: "Calendario" },
  ],
  finance: [{ value: "panel", label: "Panel" }],
};

export function isProjectDeveloper(value: string): value is ProjectDeveloper {
  return (PROJECT_DEVELOPER_OPTIONS as readonly string[]).includes(value);
}

export function isPipelineState(value: string): value is PipelineState {
  return (PIPELINE_STATES as readonly string[]).includes(value);
}

function normalizeComparable(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function normalizePipelineState(value: string | null | undefined): PipelineState {
  const raw = String(value ?? "").trim();
  if (!raw) {
    return "Contacto";
  }

  if (isPipelineState(raw)) {
    return raw;
  }

  const normalized = normalizeComparable(raw);
  if (normalized === "lead nuevo" || normalized === "contactado" || normalized === "contacto") {
    return "Contacto";
  }

  if (normalized === "acepto demo" || normalized === "demo enviada" || normalized === "demo") {
    return "Demo";
  }

  if (
    normalized === "encuesta recibida" ||
    normalized === "reunion agendada" ||
    normalized === "en negociacion" ||
    normalized === "brief + cotizador enviado" ||
    normalized === "brief y cotizador enviado" ||
    normalized === "brief cotizador enviado"
  ) {
    return "Brief + Cotizador Enviado";
  }

  if (normalized === "mvp") {
    return "MVP";
  }

  if (normalized === "cerrado ganado") {
    return "Cerrado Ganado";
  }

  if (normalized === "cerrado perdido") {
    return "Cerrado Perdido";
  }

  return "Contacto";
}

export function isProjectState(value: string): value is ProjectState {
  return (PROJECT_STATES as readonly string[]).includes(value);
}

export function normalizeProjectState(value: string | null | undefined): ProjectState {
  const raw = String(value ?? "").trim();
  if (!raw) {
    return "Brief";
  }

  if (isProjectState(raw)) {
    return raw;
  }

  const normalized = raw.toLowerCase();
  if (normalized === "diseno" || normalized === "diseño") {
    return "Diseño";
  }

  if (normalized === "desarrollo") {
    return "Desarrollo (Front-end)";
  }

  if (normalized === "qa") {
    return "Iteración";
  }

  if (normalized === "publicado") {
    return "Desplegado";
  }

  if (normalized === "briefing") {
    return "Brief";
  }

  return "Brief";
}

export interface LeadInsertInput {
  nombreNegocio: string;
  contacto?: ContactMethod | "";
  telefono?: string;
  email?: string;
  instagram?: string;
  ciudad?: string;
  pais?: string;
  vendedor?: string;
  fuenteLead?: string;
  ticketEstimado?: number | null;
  ticketFinal?: number | null;
  metodoPago?: PaymentMethod | "";
  pagoInicialRecibido?: boolean;
  montoPagado?: number;
  fechasClave?: string | null;
  ultimoContacto?: string | null;
  proximaAccion?: NextAction | null;
  prioridad?: Priority;
  probabilidad?: number;
  estado: PipelineState;
  notes?: string;
}

export type LeadUpdateInput = Partial<LeadInsertInput>;

export interface ProjectUpdateInput {
  cliente?: string;
  pais?: string;
  desarrolladorAsignado?: ProjectDeveloper | "";
  fechaInicio?: string | null;
  fechaEntregaEstimada?: string | null;
  estadoProduccion?: ProjectState;
  pagoFinalRecibido?: boolean;
  abonoMonto?: number;
  lovableUrl?: string;
  githubUrl?: string;
}

export interface PostDeliveryUpdateInput {
  cliente?: string;
  fechaEntrega?: string | null;
  fechaFollowUp?: string | null;
  resultado?: string;
  ofrecioMantenimiento?: boolean;
  aceptoMantenimiento?: boolean;
}

export interface PipelineTeamTaskInsertInput {
  title: string;
  responsible: SellerName;
  startDate: string;
  endDate: string;
  projectId?: string | null;
}

export type PipelineTeamTaskUpdateInput = PipelineTeamTaskInsertInput;

export interface PipelineFinanceExpenseInsertInput {
  name: string;
  category: FinanceExpenseCategory;
  amount: number;
  currency: FinanceCurrency;
  frequency: FinanceExpenseFrequency;
  status: FinanceExpenseStatus;
  date: string;
  subscriptionStartDate?: string | null;
  renewalDay?: number | null;
  notes?: string;
  relatedProjectId?: string | null;
}

export type PipelineFinanceExpenseUpdateInput = PipelineFinanceExpenseInsertInput;

export interface PipelineFinanceReserveInsertInput {
  clientName: string;
  reserveType: FinanceReserveType;
  expenseId?: string | null;
  amount: number;
  currency: FinanceCurrency;
  coverageStartDate?: string | null;
  coverageMonths?: number | null;
  renewalDate?: string | null;
  status: FinanceReserveStatus;
  notes?: string;
  relatedProjectId?: string | null;
  history?: PipelineFinanceReserveHistoryEntry[];
}

export type PipelineFinanceReserveUpdateInput = PipelineFinanceReserveInsertInput;

export interface PipelineFinanceHostingInsertInput {
  clientName: string;
  plan: FinanceHostingPlan;
  amountCharged: number;
  currency: FinanceCurrency;
  startDate: string;
  renewalDate: string;
  paymentStatus: FinanceHostingPaymentStatus;
  notes?: string;
  relatedProjectId?: string | null;
}

export type PipelineFinanceHostingUpdateInput = PipelineFinanceHostingInsertInput;

export interface PipelineFinanceSettingsUpdateInput {
  exchangeRateUsdToCop: number;
}

export type PipelineFinanceMovement = PipelineFinanceExpense;
export type PipelineFinanceMovementInsertInput = PipelineFinanceExpenseInsertInput;
export type PipelineFinanceMovementUpdateInput = PipelineFinanceExpenseUpdateInput;

export interface BulkLeadPayload {
  action: "change_state" | "assign_seller" | "set_next_action" | "mark_initial_payment";
  leadIds: string[];
  estado?: PipelineState;
  vendedor?: string;
  proximaAccion?: NextAction;
  fechasClave?: string | null;
  pagoInicialRecibido?: boolean;
}

export function probabilityLevelToNumber(level: ProbabilityLevel): number {
  if (level === "Alta") {
    return 80;
  }

  if (level === "Media") {
    return 55;
  }

  return 30;
}

export function probabilityNumberToLevel(value: number | null | undefined): ProbabilityLevel | null {
  if (value === null || value === undefined || value <= 0) {
    return null;
  }

  if (value >= 70) {
    return "Alta";
  }

  if (value >= 45) {
    return "Media";
  }

  return "Baja";
}

export function normalizeContactMethod(value: string | null | undefined): ContactMethod | "" {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (!normalized) {
    return "";
  }

  if (normalized === "llamada") {
    return "Llamada";
  }

  if (normalized === "mensaje" || normalized === "texto" || normalized === "whatsapp") {
    return "Mensaje";
  }

  if (normalized === "correo" || normalized === "email") {
    return "Correo";
  }

  if (normalized === "voz a voz" || normalized === "presencial") {
    return "Voz a voz";
  }

  if (normalized === "referido") {
    return "Referido";
  }

  return "";
}

export function normalizePaymentMethod(value: string | null | undefined): PaymentMethod | "" {
  const normalized = String(value ?? "").trim().toLowerCase();
  if (!normalized) {
    return "";
  }

  if (normalized === "transferencia") {
    return "Transferencia";
  }

  if (normalized === "efectivo") {
    return "Efectivo";
  }

  return "";
}

