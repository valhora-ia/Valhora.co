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

export const PIPELINE_TABS = ["comercial", "proyectos", "post-entrega"] as const;

export const TAB_LABELS: Record<PipelineTab, string> = {
  comercial: "Comercial",
  proyectos: "Proyectos",
  "post-entrega": "Post-Entrega",
};

export const PIPELINE_VIEWS = ["tabla", "kanban", "calendario", "timeline"] as const;

export type PipelineState = (typeof PIPELINE_STATES)[number];
export type ProjectState = (typeof PROJECT_STATES)[number];
export type ProjectDeveloper = (typeof PROJECT_DEVELOPER_OPTIONS)[number];
export type ContactMethod = (typeof CONTACT_METHOD_OPTIONS)[number];
export type PaymentMethod = (typeof PAYMENT_METHOD_OPTIONS)[number];
export type ProbabilityLevel = (typeof PROBABILITY_LEVEL_OPTIONS)[number];
export type Priority = (typeof PRIORITY_OPTIONS)[number];
export type NextAction = (typeof NEXT_ACTION_OPTIONS)[number];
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

