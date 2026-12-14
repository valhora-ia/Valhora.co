import type { SupabaseClient, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import {
  mapActivityRow,
  mapLeadRow,
  mapPostDeliveryRow,
  mapProjectRow,
  mapTeamTaskRow,
  toLeadPayload,
  toPostDeliveryPayload,
  toProjectPayload,
  toTeamTaskPayload,
} from "../_lib/mappers";
import {
  ActivityLog,
  BulkLeadPayload,
  LeadInsertInput,
  LeadUpdateInput,
  normalizeContactMethod,
  normalizePaymentMethod,
  PipelineLead,
  PipelinePostDelivery,
  PipelineProject,
  PipelineTeamTask,
  PipelineTeamTaskInsertInput,
  PipelineTeamTaskUpdateInput,
  PostDeliveryUpdateInput,
  ProjectUpdateInput,
} from "../_lib/types";
import {
  bulkLeadSchema,
  leadInsertSchema,
  leadUpdateSchema,
  postDeliveryUpdateSchema,
  projectUpdateSchema,
  sanitizePlainText,
  teamTaskInsertSchema,
} from "../_lib/validation";
import { isAllowedPipelineEmail } from "../_lib/security";

const db: SupabaseClient = supabase as unknown as SupabaseClient;
const CLOSED_WON_STATE = "Cerrado Ganado";
const CLOSED_LOST_STATE = "Cerrado Perdido";
const MVP_STATE = "MVP";
const DEPLOYED_PROJECT_STATE = "Desplegado";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const LEGACY_DEMO_NAME_PREFIX = "[DEMO] ";
const DEMO_LEAD_EMAILS = [
  "aurora.demo@valhora.co",
  "nebula.demo@valhora.co",
  "faro.demo@valhora.co",
  "nova.demo@valhora.co",
  "prisma.demo@valhora.co",
  "horizonte.demo@valhora.co",
] as const;
const TIMELINE_TASKS_STORAGE_KEY = "pipeline:timeline-team-tasks";
const TEAM_TASKS_REMOTE_TIMEOUT_MS = 4500;

export interface PipelineSeedSummary {
  leads: number;
  projects: number;
  postDelivery: number;
}

function friendlyError(context: string): Error {
  return new Error(`No se pudo completar la operación (${context}).`);
}

function messageFromUnknown(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") {
      return message;
    }
  }

  return "";
}

function toMutationError(error: unknown, fallbackContext: string): Error {
  const raw = messageFromUnknown(error);
  const normalized = raw.toLowerCase();

  if (normalized.includes("ticket_final_required_for_closed_won")) {
    return new Error("Para cerrar como ganado debes definir Ticket final mayor a 0.");
  }

  if (normalized.includes("pipeline_leads_mvp_advance_check")) {
    return new Error("Para pasar a MVP debes registrar un adelanto mayor a 0.");
  }

  if (normalized.includes("forbidden") || normalized.includes("row-level security")) {
    return new Error("No tienes permisos para editar este registro en Supabase (RLS).");
  }

  if (normalized.includes("unauthorized")) {
    return new Error("Tu sesión expiró. Inicia sesión nuevamente.");
  }

  if (normalized.includes("not_found")) {
    return new Error("El registro no existe o no pertenece a este usuario.");
  }

  return friendlyError(fallbackContext);
}

function compactPayload(payload: Record<string, unknown>): Record<string, unknown> {
  const output: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(payload)) {
    if (value !== undefined) {
      output[key] = value;
    }
  }

  return output;
}

function hasOwn<T extends object>(input: T, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(input, key);
}

function isMissingRpcError(error: unknown, functionName: string): boolean {
  const message = messageFromUnknown(error).toLowerCase();
  const normalizedName = functionName.toLowerCase();
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : "";

  if (code === "PGRST202") {
    return true;
  }

  if (!message.includes(normalizedName)) {
    return false;
  }

  return (
    message.includes("does not exist") ||
    message.includes("not found") ||
    message.includes("schema cache")
  );
}

function isMissingTableError(error: unknown, tableName: string): boolean {
  const message = messageFromUnknown(error).toLowerCase();
  const normalizedName = tableName.toLowerCase();
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : "";

  if (code === "PGRST205" || code === "42P01") {
    return true;
  }

  if (!message.includes(normalizedName)) {
    return false;
  }

  return (
    message.includes("does not exist") ||
    message.includes("not found") ||
    message.includes("schema cache") ||
    message.includes("relation")
  );
}

function shouldUseLocalTeamTasksFallback(error: unknown): boolean {
  const message = messageFromUnknown(error).toLowerCase();

  if (error instanceof TeamTasksRemoteTimeoutError) {
    return true;
  }

  if (isMissingTableError(error, "pipeline_team_tasks")) {
    return true;
  }

  if (!message) {
    return false;
  }

  if (message.includes("team_tasks_remote_timeout")) {
    return true;
  }

  return (
    message.includes("pipeline_team_tasks") &&
    (
      message.includes("schema cache") ||
      message.includes("column") ||
      message.includes("does not exist") ||
      message.includes("not found") ||
      message.includes("forbidden") ||
      message.includes("row-level security") ||
      message.includes("permission denied")
    )
  );
}

class TeamTasksRemoteTimeoutError extends Error {
  constructor() {
    super("team_tasks_remote_timeout");
    this.name = "TeamTasksRemoteTimeoutError";
  }
}

async function withTeamTasksTimeout<T>(promise: PromiseLike<T>): Promise<T> {
  return await Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      globalThis.setTimeout(() => reject(new TeamTasksRemoteTimeoutError()), TEAM_TASKS_REMOTE_TIMEOUT_MS);
    }),
  ]);
}

function canUseBrowserStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function readLocalTimelineTasks(ownerUserId: string): PipelineTeamTask[] {
  if (!canUseBrowserStorage()) {
    return [];
  }

  const raw = window.localStorage.getItem(TIMELINE_TASKS_STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((item): item is PipelineTeamTask => {
        if (!item || typeof item !== "object") {
          return false;
        }

        const candidate = item as Record<string, unknown>;
        return (
          typeof candidate.id === "string" &&
          typeof candidate.createdAt === "string" &&
          typeof candidate.updatedAt === "string" &&
          typeof candidate.ownerUserId === "string" &&
          typeof candidate.title === "string" &&
          typeof candidate.responsible === "string" &&
          typeof candidate.startDate === "string" &&
          typeof candidate.endDate === "string" &&
          (candidate.projectId === null || typeof candidate.projectId === "string")
        );
      })
      .filter((item) => item.ownerUserId === ownerUserId);
  } catch {
    return [];
  }
}

function writeLocalTimelineTasks(tasks: PipelineTeamTask[]): void {
  if (!canUseBrowserStorage()) {
    return;
  }

  window.localStorage.setItem(TIMELINE_TASKS_STORAGE_KEY, JSON.stringify(tasks));
}

function unwrapRow<T>(data: unknown): T {
  if (Array.isArray(data)) {
    return (data[0] ?? null) as T;
  }

  return data as T;
}

function enforceWonProbabilityOnCreate(input: LeadInsertInput): LeadInsertInput {
  if (input.estado === CLOSED_WON_STATE) {
    return {
      ...input,
      probabilidad: 100,
    };
  }

  return input;
}

function enforceLostLeadNoFinalTicket<T extends LeadInsertInput | LeadUpdateInput>(input: T): T {
  if (input.estado === CLOSED_LOST_STATE) {
    return {
      ...input,
      ticketEstimado: 0,
      ticketFinal: null,
    };
  }

  return input;
}

function normalizePositiveAmount(value: number | undefined): number | undefined {
  if (value === undefined || Number.isNaN(value)) {
    return undefined;
  }

  return Math.max(0, value);
}

function toFiniteNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toNullableFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function ensureUuid(value: string, context: string): string {
  const normalized = value.trim();
  if (!UUID_RE.test(normalized)) {
    throw friendlyError(context);
  }

  return normalized;
}

function isLeadFullyPaid(ticketFinal: unknown, montoPagado: unknown): boolean {
  const ticketFinalNumber = toFiniteNumber(ticketFinal);
  if (ticketFinalNumber <= 0) {
    return false;
  }

  const montoPagadoNumber = Math.max(0, toFiniteNumber(montoPagado));
  return montoPagadoNumber >= ticketFinalNumber;
}

function formatDateForDb(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDaysToIsoDate(isoDate: string, days: number): string {
  const base = new Date(`${isoDate}T00:00:00.000Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return formatDateForDb(base);
}

function isPostDeliveryEligibleProjectRow(row: Record<string, unknown>): boolean {
  if (String(row.estado_produccion ?? "") !== DEPLOYED_PROJECT_STATE) {
    return false;
  }

  const lead = (row.lead as Record<string, unknown> | null) ?? null;
  return isLeadFullyPaid(lead?.ticket_final, lead?.monto_pagado);
}

async function syncPostDeliveryForLeadIfEligible(leadId: string): Promise<void> {
  const normalizedLeadId = leadId.trim();
  if (!normalizedLeadId) {
    return;
  }

  const { data: projectData, error: projectError } = await db
    .from("pipeline_projects")
    .select("id, owner_user_id, lead_id, cliente, estado_produccion, fecha_entrega_estimada")
    .eq("lead_id", normalizedLeadId)
    .maybeSingle();

  if (projectError) {
    throw toMutationError(projectError, "sincronizar post-entrega");
  }

  const projectRow = (projectData ?? null) as Record<string, unknown> | null;
  if (!projectRow || String(projectRow.estado_produccion ?? "") !== DEPLOYED_PROJECT_STATE) {
    return;
  }

  const { data: leadData, error: leadError } = await db
    .from("pipeline_leads")
    .select("ticket_final, monto_pagado")
    .eq("id", normalizedLeadId)
    .single();

  if (leadError) {
    throw toMutationError(leadError, "sincronizar post-entrega");
  }

  const leadRow = (leadData ?? null) as Record<string, unknown> | null;
  if (!isLeadFullyPaid(leadRow?.ticket_final, leadRow?.monto_pagado)) {
    return;
  }

  const { data: existingData, error: existingError } = await db
    .from("pipeline_post_delivery")
    .select("fecha_entrega, fecha_follow_up")
    .eq("lead_id", normalizedLeadId)
    .maybeSingle();

  if (existingError) {
    throw toMutationError(existingError, "sincronizar post-entrega");
  }

  const existingRow = (existingData ?? null) as Record<string, unknown> | null;
  const fallbackFechaEntrega =
    typeof projectRow.fecha_entrega_estimada === "string" && projectRow.fecha_entrega_estimada
      ? projectRow.fecha_entrega_estimada
      : formatDateForDb(new Date());

  const fechaEntrega =
    typeof existingRow?.fecha_entrega === "string" && existingRow.fecha_entrega
      ? existingRow.fecha_entrega
      : fallbackFechaEntrega;

  const fechaFollowUp =
    typeof existingRow?.fecha_follow_up === "string" && existingRow.fecha_follow_up
      ? existingRow.fecha_follow_up
      : addDaysToIsoDate(fechaEntrega, 7);

  const upsertPayload = {
    owner_user_id: String(projectRow.owner_user_id ?? ""),
    lead_id: normalizedLeadId,
    cliente: String(projectRow.cliente ?? ""),
    fecha_entrega: fechaEntrega,
    fecha_follow_up: fechaFollowUp,
  };

  if (!upsertPayload.owner_user_id || !upsertPayload.cliente) {
    return;
  }

  const { error: upsertError } = await db
    .from("pipeline_post_delivery")
    .upsert(upsertPayload, { onConflict: "lead_id", ignoreDuplicates: false });

  if (upsertError) {
    throw toMutationError(upsertError, "sincronizar post-entrega");
  }
}

async function ensureProjectForWonLead(
  lead: PipelineLead,
  options?: { resetExistingToBrief?: boolean },
): Promise<void> {
  if (!shouldCreateProjectForLeadState(lead.estado)) {
    return;
  }

  const safeLeadId = lead.id.trim();
  if (!UUID_RE.test(safeLeadId)) {
    return;
  }

  const { data: existingData, error: existingError } = await db
    .from("pipeline_projects")
    .select("id, estado_produccion")
    .eq("lead_id", safeLeadId)
    .order("created_at", { ascending: true })
    .limit(10);

  if (existingError) {
    throw toMutationError(existingError, "sincronizar proyecto");
  }

  const existingProjects = (existingData ?? []) as Array<{ id?: unknown; estado_produccion?: unknown }>;
  const primaryProject = existingProjects[0] ?? null;
  const existingId = String(primaryProject?.id ?? "");

  if (existingId) {
    if (options?.resetExistingToBrief) {
      const shouldResetAny = existingProjects.some(
        (project) => String(project.estado_produccion ?? "") !== "Brief",
      );
      if (shouldResetAny) {
        const idsToReset = existingProjects
          .map((project) => String(project.id ?? ""))
          .filter((id) => UUID_RE.test(id));

        if (idsToReset.length === 0) {
          return;
        }

        const { error: resetError } = await db
          .from("pipeline_projects")
          .update({ estado_produccion: "Brief" })
          .in("id", idsToReset);

        if (resetError) {
          throw toMutationError(resetError, "sincronizar proyecto");
        }
      }
    }
    return;
  }

  const { error: insertError } = await db.from("pipeline_projects").insert({
    owner_user_id: lead.ownerUserId,
    lead_id: safeLeadId,
    cliente: lead.nombreNegocio,
    pais: lead.pais || null,
    fecha_inicio: formatDateForDb(new Date()),
    estado_produccion: "Brief",
  });

  if (insertError) {
    const normalized = messageFromUnknown(insertError).toLowerCase();
    if (
      normalized.includes("duplicate key") ||
      normalized.includes("already exists") ||
      normalized.includes("23505")
    ) {
      return;
    }

    throw toMutationError(insertError, "sincronizar proyecto");
  }
}

async function runLeadSyncEffects(
  lead: PipelineLead,
  options?: { resetExistingToBrief?: boolean },
): Promise<void> {
  try {
    await ensureProjectForWonLead(lead, options);
  } catch {
    // Best-effort: no bloquear el guardado principal del lead.
  }

  try {
    await syncPostDeliveryForLeadIfEligible(lead.id);
  } catch {
    // Best-effort: no bloquear el guardado principal del lead.
  }
}

function normalizeUrlPatchValue(value: string | undefined): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  const normalized = value.trim();
  if (!normalized) {
    return null;
  }

  return normalized;
}

async function applyProjectLinkPatch(projectId: string, input: ProjectUpdateInput): Promise<void> {
  const lovable = normalizeUrlPatchValue(input.lovableUrl);
  const github = normalizeUrlPatchValue(input.githubUrl);

  const patch: Record<string, string | null> = {};
  if (lovable !== undefined) {
    patch.lovable_url = lovable;
  }
  if (github !== undefined) {
    patch.github_url = github;
  }

  if (Object.keys(patch).length === 0) {
    return;
  }

  const { error } = await db.from("pipeline_projects").update(patch).eq("id", projectId);
  if (error) {
    const normalized = messageFromUnknown(error).toLowerCase();
    if (normalized.includes("column") && (normalized.includes("lovable_url") || normalized.includes("github_url"))) {
      throw new Error(
        "Faltan columnas de links en Supabase (lovable_url/github_url). Ejecuta el SQL de actualización.",
      );
    }

    throw toMutationError(error, "guardar links de proyecto");
  }
}

function hasPositiveTicketFinal(value: number | null | undefined): boolean {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function hasPositiveAmount(value: number | null | undefined): boolean {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function shouldCreateProjectForLeadState(state: string): boolean {
  return state === MVP_STATE || state === CLOSED_WON_STATE;
}

function sanitizeOptionalTextForUpdate(
  input: LeadUpdateInput,
  key: keyof LeadUpdateInput,
  maxLength: number,
): string | null | undefined {
  if (!hasOwn(input, key)) {
    return undefined;
  }

  const raw = input[key];
  if (raw === undefined || raw === null) {
    return null;
  }

  return sanitizePlainText(String(raw), maxLength) || null;
}

function toLeadUpdatePayload(input: LeadUpdateInput): Record<string, unknown> {
  const payload: Record<string, unknown> = {};

  if (hasOwn(input, "nombreNegocio")) {
    payload.nombre_negocio = sanitizePlainText(input.nombreNegocio, 140) || null;
  }

  if (hasOwn(input, "contacto")) {
    payload.contacto = normalizeContactMethod(input.contacto) || null;
  }

  const telefono = sanitizeOptionalTextForUpdate(input, "telefono", 40);
  if (telefono !== undefined) payload.telefono = telefono;

  const email = sanitizeOptionalTextForUpdate(input, "email", 160);
  if (email !== undefined) payload.email = email;

  const instagram = sanitizeOptionalTextForUpdate(input, "instagram", 120);
  if (instagram !== undefined) payload.instagram = instagram;

  const ciudad = sanitizeOptionalTextForUpdate(input, "ciudad", 120);
  if (ciudad !== undefined) payload.ciudad = ciudad;

  const pais = sanitizeOptionalTextForUpdate(input, "pais", 120);
  if (pais !== undefined) payload.pais = pais;

  const vendedor = sanitizeOptionalTextForUpdate(input, "vendedor", 120);
  if (vendedor !== undefined) payload.vendedor = vendedor;

  const fuenteLead = sanitizeOptionalTextForUpdate(input, "fuenteLead", 120);
  if (fuenteLead !== undefined) payload.fuente_lead = fuenteLead;

  if (hasOwn(input, "ticketEstimado")) {
    payload.ticket_estimado = input.ticketEstimado ?? null;
  }

  if (hasOwn(input, "ticketFinal")) {
    payload.ticket_final = input.ticketFinal ?? null;
  }

  if (hasOwn(input, "metodoPago")) {
    payload.metodo_pago = normalizePaymentMethod(input.metodoPago) || null;
  }

  if (hasOwn(input, "pagoInicialRecibido")) {
    payload.pago_inicial_recibido = Boolean(input.pagoInicialRecibido);
  }

  if (hasOwn(input, "montoPagado")) {
    payload.monto_pagado = normalizePositiveAmount(input.montoPagado) ?? 0;
  }

  if (hasOwn(input, "fechasClave")) {
    payload.fechas_clave = input.fechasClave ?? null;
  }

  if (hasOwn(input, "ultimoContacto")) {
    payload.ultimo_contacto = input.ultimoContacto ?? null;
  }

  if (hasOwn(input, "proximaAccion")) {
    payload.proxima_accion = input.proximaAccion ?? null;
  }

  if (hasOwn(input, "probabilidad")) {
    payload.probabilidad = input.probabilidad ?? null;
  }

  if (hasOwn(input, "estado")) {
    payload.estado = input.estado ?? null;
  }

  if (hasOwn(input, "notes")) {
    payload.notes = sanitizePlainText(input.notes, 2000);
  }

  return payload;
}

function normalizeCreateLeadInput(input: LeadInsertInput): LeadInsertInput {
  const withWonProbability = enforceWonProbabilityOnCreate(input);
  const withLostConstraint = enforceLostLeadNoFinalTicket(withWonProbability);
  const hasFinal = hasPositiveAmount(withLostConstraint.ticketFinal);
  const hasEstimated = hasPositiveAmount(withLostConstraint.ticketEstimado);
  const withTicketExclusivity = hasFinal
    ? {
        ...withLostConstraint,
        ticketEstimado: null,
      }
    : hasEstimated
      ? {
          ...withLostConstraint,
          ticketFinal: null,
        }
      : withLostConstraint;
  const normalizedMontoPagado = normalizePositiveAmount(withTicketExclusivity.montoPagado) ?? 0;

  if (withTicketExclusivity.estado === CLOSED_WON_STATE && !hasPositiveTicketFinal(withTicketExclusivity.ticketFinal)) {
    throw new Error("Para cerrar como ganado debes definir Ticket final mayor a 0.");
  }

  if (withTicketExclusivity.estado === MVP_STATE && !hasPositiveAmount(normalizedMontoPagado)) {
    throw new Error("Para pasar a MVP debes registrar un adelanto mayor a 0.");
  }

  return {
    ...withTicketExclusivity,
    montoPagado: normalizedMontoPagado,
    pagoInicialRecibido: normalizedMontoPagado > 0,
  };
}

async function enforceWonProbabilityOnUpdate(
  leadId: string,
  input: LeadUpdateInput,
): Promise<LeadUpdateInput> {
  if (input.estado === CLOSED_WON_STATE) {
    return {
      ...input,
      probabilidad: 100,
    };
  }

  if (input.estado !== undefined) {
    return input;
  }

  const { data, error } = await db.from("pipeline_leads").select("estado").eq("id", leadId).single();
  if (error) {
    return input;
  }

  if (data?.estado === CLOSED_WON_STATE) {
    return {
      ...input,
      probabilidad: 100,
    };
  }

  return input;
}

async function normalizeUpdateLeadInput(leadId: string, input: LeadUpdateInput): Promise<LeadUpdateInput> {
  const withWonProbability = await enforceWonProbabilityOnUpdate(leadId, input);
  let effectiveState = withWonProbability.estado;
  let persistedTicketFinal: number | null | undefined;
  let persistedMontoPagado: number | undefined;

  if (
    effectiveState === undefined ||
    (effectiveState === CLOSED_WON_STATE && withWonProbability.ticketFinal === undefined) ||
    (effectiveState === MVP_STATE && withWonProbability.montoPagado === undefined)
  ) {
    const { data } = await db.from("pipeline_leads").select("estado, ticket_final, monto_pagado").eq("id", leadId).single();
    if (data?.estado && effectiveState === undefined) {
      effectiveState = data.estado as LeadUpdateInput["estado"];
    }
    persistedTicketFinal = toNullableFiniteNumber((data as { ticket_final?: unknown } | null)?.ticket_final);
    persistedMontoPagado = Math.max(0, toFiniteNumber((data as { monto_pagado?: unknown } | null)?.monto_pagado));
  }

  const withLostConstraint =
    effectiveState === CLOSED_LOST_STATE
      ? {
          ...withWonProbability,
          ticketEstimado: 0,
          ticketFinal: null,
        }
      : withWonProbability;

  const withTicketExclusivity = (() => {
    const hasTicketFinalPatch = hasOwn(withLostConstraint, "ticketFinal");
    const hasTicketEstimadoPatch = hasOwn(withLostConstraint, "ticketEstimado");
    const ticketFinalValue = withLostConstraint.ticketFinal;
    const ticketEstimadoValue = withLostConstraint.ticketEstimado;

    if (hasTicketFinalPatch && hasPositiveAmount(ticketFinalValue)) {
      return {
        ...withLostConstraint,
        ticketEstimado: null,
      };
    }

    if (hasTicketEstimadoPatch && hasPositiveAmount(ticketEstimadoValue)) {
      return {
        ...withLostConstraint,
        ticketFinal: null,
      };
    }

    return withLostConstraint;
  })();

  const normalizedMontoPagado =
    withTicketExclusivity.montoPagado !== undefined
      ? normalizePositiveAmount(withTicketExclusivity.montoPagado) ?? 0
      : undefined;

  const effectiveTicketFinal =
    withTicketExclusivity.ticketFinal !== undefined ? withTicketExclusivity.ticketFinal : persistedTicketFinal;
  const effectiveMontoPagado =
    normalizedMontoPagado !== undefined
      ? normalizedMontoPagado
      : Math.max(0, toFiniteNumber(persistedMontoPagado));

  if (effectiveState === CLOSED_WON_STATE && !hasPositiveTicketFinal(effectiveTicketFinal)) {
    throw new Error("Para cerrar como ganado debes definir Ticket final mayor a 0.");
  }

  if (effectiveState === MVP_STATE && !hasPositiveAmount(effectiveMontoPagado)) {
    throw new Error("Para pasar a MVP debes registrar un adelanto mayor a 0.");
  }

  return {
    ...withTicketExclusivity,
    montoPagado:
      normalizedMontoPagado !== undefined ? normalizedMontoPagado : withTicketExclusivity.montoPagado,
    pagoInicialRecibido:
      normalizedMontoPagado !== undefined
        ? normalizedMontoPagado > 0
        : withTicketExclusivity.pagoInicialRecibido,
  };
}

async function applyProjectAbono(
  projectId: string,
  leadId: string,
  abonoMonto: number,
): Promise<void> {
  if (abonoMonto <= 0) {
    return;
  }

  const safeProjectId = ensureUuid(projectId, "registrar abono");
  const safeLeadId = ensureUuid(leadId, "registrar abono");

  const { data: leadData, error: leadError } = await db
    .from("pipeline_leads")
    .select("monto_pagado, ticket_final")
    .eq("id", safeLeadId)
    .single();

  if (leadError) {
    throw toMutationError(leadError, "registrar abono");
  }

  const montoActual = Number((leadData as { monto_pagado?: unknown } | null)?.monto_pagado ?? 0);
  const ticketFinal = Number((leadData as { ticket_final?: unknown } | null)?.ticket_final ?? 0);
  const montoPagadoActualizado = Math.max(0, montoActual) + abonoMonto;
  const pagoFinalRecibido =
    Number.isFinite(ticketFinal) && ticketFinal > 0 ? montoPagadoActualizado >= ticketFinal : false;

  const { error: updateLeadError } = await db
    .from("pipeline_leads")
    .update({
      monto_pagado: montoPagadoActualizado,
      pago_inicial_recibido: montoPagadoActualizado > 0,
    })
    .eq("id", safeLeadId);

  if (updateLeadError) {
    throw toMutationError(updateLeadError, "registrar abono");
  }

  const { error: updateProjectPaymentError } = await db
    .from("pipeline_projects")
    .update({ pago_final_recibido: pagoFinalRecibido })
    .eq("id", safeProjectId);

  if (updateProjectPaymentError) {
    throw toMutationError(updateProjectPaymentError, "sincronizar pago final");
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (!sessionError && sessionData.session?.user) {
    return sessionData.session.user;
  }

  const { data, error } = await supabase.auth.getUser();
  if (error) {
    return null;
  }

  return data.user ?? null;
}

async function findDemoLeadIds(ownerUserId: string): Promise<string[]> {
  const ids = new Set<string>();

  const { data: emailRows, error: emailError } = await db
    .from("pipeline_leads")
    .select("id")
    .eq("owner_user_id", ownerUserId)
    .in("email", [...DEMO_LEAD_EMAILS])
    .limit(200);

  if (emailError) {
    throw toMutationError(emailError, "buscar demo");
  }

  for (const row of (emailRows ?? []) as Array<{ id?: unknown }>) {
    const id = String(row.id ?? "");
    if (UUID_RE.test(id)) {
      ids.add(id);
    }
  }

  const { data: legacyRows, error: legacyError } = await db
    .from("pipeline_leads")
    .select("id")
    .eq("owner_user_id", ownerUserId)
    .ilike("nombre_negocio", `${LEGACY_DEMO_NAME_PREFIX}%`)
    .limit(200);

  if (legacyError) {
    throw toMutationError(legacyError, "buscar demo");
  }

  for (const row of (legacyRows ?? []) as Array<{ id?: unknown }>) {
    const id = String(row.id ?? "");
    if (UUID_RE.test(id)) {
      ids.add(id);
    }
  }

  return Array.from(ids);
}

async function removePipelineDemoData(ownerUserId: string): Promise<PipelineSeedSummary> {
  const demoLeadIds = await findDemoLeadIds(ownerUserId);
  if (demoLeadIds.length === 0) {
    return { leads: 0, projects: 0, postDelivery: 0 };
  }

  const { data: deletedPostRows, error: deletePostError } = await db
    .from("pipeline_post_delivery")
    .delete()
    .eq("owner_user_id", ownerUserId)
    .in("lead_id", demoLeadIds)
    .select("id");

  if (deletePostError) {
    throw toMutationError(deletePostError, "limpiar demo");
  }

  const { data: deletedProjectRows, error: deleteProjectsError } = await db
    .from("pipeline_projects")
    .delete()
    .eq("owner_user_id", ownerUserId)
    .in("lead_id", demoLeadIds)
    .select("id");

  if (deleteProjectsError) {
    throw toMutationError(deleteProjectsError, "limpiar demo");
  }

  const { data: deletedLeadRows, error: deleteLeadsError } = await db
    .from("pipeline_leads")
    .delete()
    .eq("owner_user_id", ownerUserId)
    .in("id", demoLeadIds)
    .select("id");

  if (deleteLeadsError) {
    throw toMutationError(deleteLeadsError, "limpiar demo");
  }

  return {
    leads: (deletedLeadRows ?? []).length,
    projects: (deletedProjectRows ?? []).length,
    postDelivery: (deletedPostRows ?? []).length,
  };
}

export async function deletePipelineDemoData(): Promise<PipelineSeedSummary> {
  const user = await getCurrentUser();
  if (!user || !isAllowedPipelineEmail(user.email)) {
    throw new Error("Tu sesión no está autorizada para borrar demo.");
  }

  return removePipelineDemoData(user.id);
}

export async function seedPipelineDemoData(): Promise<PipelineSeedSummary> {
  const user = await getCurrentUser();
  if (!user || !isAllowedPipelineEmail(user.email)) {
    throw new Error("Tu sesión no está autorizada para cargar demo.");
  }

  const ownerUserId = user.id;
  const today = formatDateForDb(new Date());
  await removePipelineDemoData(ownerUserId);

  const demoLeadRows = [
    {
      owner_user_id: ownerUserId,
      nombre_negocio: "Clinica Aurora",
      contacto: "Llamada",
      telefono: "+57 3001112233",
      email: "aurora.demo@valhora.co",
      instagram: "@aurora.demo",
      ciudad: "Bogota",
      pais: "Colombia",
      vendedor: "Camilo Contreras",
      fuente_lead: "Instagram",
      ticket_estimado: 1800000,
      metodo_pago: "Transferencia",
      monto_pagado: 0,
      fechas_clave: addDaysToIsoDate(today, 1),
      ultimo_contacto: today,
      proxima_accion: "Llamar",
      probabilidad: 25,
      estado: "Contacto",
      notes: "Lead demo para tablero comercial.",
    },
    {
      owner_user_id: ownerUserId,
      nombre_negocio: "Boutique Nebula",
      contacto: "Mensaje",
      telefono: "+57 3014445566",
      email: "nebula.demo@valhora.co",
      instagram: "@nebula.demo",
      ciudad: "Medellin",
      pais: "Colombia",
      vendedor: "Santiago Gordillo",
      fuente_lead: "Referido",
      ticket_estimado: 2600000,
      metodo_pago: "Efectivo",
      monto_pagado: 500000,
      fechas_clave: addDaysToIsoDate(today, 3),
      ultimo_contacto: addDaysToIsoDate(today, -1),
      proxima_accion: "Demo",
      probabilidad: 45,
      estado: "Demo",
      notes: "Lead demo en etapa de contacto.",
    },
    {
      owner_user_id: ownerUserId,
      nombre_negocio: "Academia Faro",
      contacto: "Correo",
      telefono: "+57 3027778899",
      email: "faro.demo@valhora.co",
      instagram: "@faro.demo",
      ciudad: "Cali",
      pais: "Colombia",
      vendedor: "Santiago Navarrete",
      fuente_lead: "Google",
      ticket_estimado: 3200000,
      metodo_pago: "Transferencia",
      monto_pagado: 0,
      fechas_clave: addDaysToIsoDate(today, 5),
      ultimo_contacto: addDaysToIsoDate(today, -2),
      proxima_accion: "Reunión",
      probabilidad: 70,
      estado: "Brief + Cotizador Enviado",
      notes: "Lead demo de negociación avanzada.",
    },
    {
      owner_user_id: ownerUserId,
      nombre_negocio: "E-commerce Nova",
      contacto: "Voz a voz",
      telefono: "+57 3042223344",
      email: "nova.demo@valhora.co",
      instagram: "@nova.demo",
      ciudad: "Barranquilla",
      pais: "Colombia",
      vendedor: "Juan Leon",
      fuente_lead: "LinkedIn",
      ticket_final: 3800000,
      metodo_pago: "Transferencia",
      monto_pagado: 1200000,
      fechas_clave: addDaysToIsoDate(today, 2),
      ultimo_contacto: today,
      proxima_accion: "Follow-up",
      probabilidad: 85,
      estado: MVP_STATE,
      notes: "Lead demo en MVP con adelanto registrado.",
    },
    {
      owner_user_id: ownerUserId,
      nombre_negocio: "Restaurante Prisma",
      contacto: "Llamada",
      telefono: "+57 3056667788",
      email: "prisma.demo@valhora.co",
      instagram: "@prisma.demo",
      ciudad: "Bogota",
      pais: "Colombia",
      vendedor: "Santiago Navarrete",
      fuente_lead: "WhatsApp",
      ticket_final: 4500000,
      metodo_pago: "Transferencia",
      monto_pagado: 4500000,
      fechas_clave: addDaysToIsoDate(today, -1),
      ultimo_contacto: today,
      proxima_accion: "Cerrar",
      probabilidad: 100,
      estado: "Cerrado Ganado",
      notes: "Lead demo ganado y pagado al 100%.",
    },
    {
      owner_user_id: ownerUserId,
      nombre_negocio: "Dental Horizonte",
      contacto: "Correo",
      telefono: "+57 3069990001",
      email: "horizonte.demo@valhora.co",
      instagram: "@horizonte.demo",
      ciudad: "Pereira",
      pais: "Colombia",
      vendedor: "Camilo Contreras",
      fuente_lead: "Referido",
      ticket_estimado: 0,
      metodo_pago: "Efectivo",
      monto_pagado: 0,
      fechas_clave: addDaysToIsoDate(today, 7),
      ultimo_contacto: addDaysToIsoDate(today, -4),
      proxima_accion: "Email",
      probabilidad: 0,
      estado: "Cerrado Perdido",
      notes: "Lead demo perdido para validar métricas.",
    },
  ];

  const { data: insertedLeadRows, error: insertLeadError } = await db
    .from("pipeline_leads")
    .insert(demoLeadRows)
    .select("id, nombre_negocio, estado");

  if (insertLeadError) {
    throw toMutationError(insertLeadError, "cargar demo");
  }

  const insertedLeads = (insertedLeadRows ?? []) as Array<Record<string, unknown>>;
  const projectLeadIds = insertedLeads
    .filter((row) => shouldCreateProjectForLeadState(String(row.estado ?? "")))
    .map((row) => String(row.id ?? ""))
    .filter((id) => UUID_RE.test(id));

  let projectsCount = 0;
  let postDeliveryCount = 0;

  if (projectLeadIds.length > 0) {
    const { data: projectRows, error: projectsReadError } = await db
      .from("pipeline_projects")
      .select("id, lead_id")
      .eq("owner_user_id", ownerUserId)
      .in("lead_id", projectLeadIds);

    if (projectsReadError) {
      throw toMutationError(projectsReadError, "cargar demo");
    }

    const projects = (projectRows ?? []) as Array<{ id?: unknown; lead_id?: unknown }>;
    projectsCount = projects.length;

    const leadIdByName = new Map(
      insertedLeads.map((row) => [String(row.nombre_negocio ?? ""), String(row.id ?? "")]),
    );
    const projectByLeadId = new Map(
      projects.map((row) => [String(row.lead_id ?? ""), String(row.id ?? "")]),
    );

    const novaLeadId = leadIdByName.get("E-commerce Nova");
    if (novaLeadId) {
      const novaProjectId = projectByLeadId.get(novaLeadId);
      if (novaProjectId) {
        const { error: updateNovaError } = await db
          .from("pipeline_projects")
          .update({
            desarrollador_asignado: "Juan Leon",
            fecha_inicio: addDaysToIsoDate(today, -6),
            fecha_entrega_estimada: addDaysToIsoDate(today, 10),
            estado_produccion: "Desarrollo (Front-end)",
            lovable_url: "https://lovable.dev/projects/ecommerce-nova-demo",
            github_url: "https://github.com/valhora/demo-ecommerce-nova",
          })
          .eq("id", novaProjectId)
          .eq("owner_user_id", ownerUserId);

        if (updateNovaError) {
          throw toMutationError(updateNovaError, "cargar demo");
        }
      }
    }

    const prismaLeadId = leadIdByName.get("Restaurante Prisma");
    if (prismaLeadId) {
      const prismaProjectId = projectByLeadId.get(prismaLeadId);
      if (prismaProjectId) {
        const { error: updatePrismaError } = await db
          .from("pipeline_projects")
          .update({
            desarrollador_asignado: "Juan Leon + Santiago Navarrete",
            fecha_inicio: addDaysToIsoDate(today, -18),
            fecha_entrega_estimada: addDaysToIsoDate(today, -2),
            estado_produccion: DEPLOYED_PROJECT_STATE,
            lovable_url: "https://lovable.dev/projects/restaurante-prisma-demo",
            github_url: "https://github.com/valhora/demo-restaurante-prisma",
            pago_final_recibido: true,
          })
          .eq("id", prismaProjectId)
          .eq("owner_user_id", ownerUserId);

        if (updatePrismaError) {
          throw toMutationError(updatePrismaError, "cargar demo");
        }

        const { error: upsertPostError } = await db
          .from("pipeline_post_delivery")
          .upsert(
            {
              owner_user_id: ownerUserId,
              lead_id: prismaLeadId,
              cliente: "Restaurante Prisma",
              fecha_entrega: addDaysToIsoDate(today, -2),
              fecha_follow_up: addDaysToIsoDate(today, 5),
              resultado: "Cliente satisfecho. Se ofrecio mantenimiento.",
              ofrecio_mantenimiento: true,
              acepto_mantenimiento: false,
            },
            { onConflict: "lead_id", ignoreDuplicates: false },
          );

        if (upsertPostError) {
          throw toMutationError(upsertPostError, "cargar demo");
        }
      }
    }

    const { count, error: postCountError } = await db
      .from("pipeline_post_delivery")
      .select("id", { count: "exact", head: true })
      .eq("owner_user_id", ownerUserId)
      .in("lead_id", projectLeadIds);

    if (postCountError) {
      throw toMutationError(postCountError, "cargar demo");
    }

    postDeliveryCount = count ?? 0;
  }

  return {
    leads: insertedLeads.length,
    projects: projectsCount,
    postDelivery: postDeliveryCount,
  };
}

export async function fetchPipelineLeads(): Promise<PipelineLead[]> {
  const { data, error } = await db
    .from("pipeline_leads")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(500);

  if (error) {
    throw friendlyError("leer leads");
  }

  return ((data ?? []) as Array<Record<string, unknown>>).map(mapLeadRow);
}

export async function fetchPipelineProjects(): Promise<PipelineProject[]> {
  const { data, error } = await db
    .from("pipeline_projects")
    .select("*, lead:pipeline_leads!lead_id(estado,ticket_final,monto_pagado,ciudad,pais,notes)")
    .order("updated_at", { ascending: false })
    .limit(500);

  if (error) {
    throw friendlyError("leer proyectos");
  }

  return ((data ?? []) as Array<Record<string, unknown>>).map(mapProjectRow);
}

export async function fetchPipelineTeamTasks(): Promise<PipelineTeamTask[]> {
  const user = await getCurrentUser();
  if (!user || !isAllowedPipelineEmail(user.email)) {
    return [];
  }

  if (canUseBrowserStorage()) {
    return readLocalTimelineTasks(user.id);
  }

  try {
    const { data, error } = await withTeamTasksTimeout(
      db
        .from("pipeline_team_tasks")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
    );

    if (error) {
      if (shouldUseLocalTeamTasksFallback(error)) {
        return readLocalTimelineTasks(user.id);
      }

      throw friendlyError("leer tareas del timeline");
    }

    return ((data ?? []) as Array<Record<string, unknown>>).map(mapTeamTaskRow);
  } catch (error) {
    if (shouldUseLocalTeamTasksFallback(error)) {
      return readLocalTimelineTasks(user.id);
    }

    throw friendlyError("leer tareas del timeline");
  }
}

async function fetchProjectRowById(projectId: string): Promise<Record<string, unknown>> {
  const { data, error } = await db
    .from("pipeline_projects")
    .select("*, lead:pipeline_leads!lead_id(estado,ticket_final,monto_pagado,ciudad,pais,notes)")
    .eq("id", projectId)
    .single();

  if (error) {
    throw toMutationError(error, "actualizar proyecto");
  }

  return (data ?? {}) as Record<string, unknown>;
}

export async function createPipelineTeamTask(input: PipelineTeamTaskInsertInput): Promise<PipelineTeamTask> {
  const user = await getCurrentUser();
  if (!user || !isAllowedPipelineEmail(user.email)) {
    throw new Error("Tu sesiÃ³n no estÃ¡ autorizada para crear tareas.");
  }

  const parsed = teamTaskInsertSchema.parse(input) as PipelineTeamTaskInsertInput;
  const payload = toTeamTaskPayload(parsed);
  const insertPayload = {
    owner_user_id: user.id,
    ...payload,
  };

  if (canUseBrowserStorage()) {
    const now = new Date().toISOString();
    const created: PipelineTeamTask = {
      id: globalThis.crypto?.randomUUID?.() ?? `timeline-task-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
      ownerUserId: user.id,
      title: parsed.title,
      responsible: parsed.responsible,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      projectId: parsed.projectId ?? null,
    };
    const current = readLocalTimelineTasks(user.id);
    writeLocalTimelineTasks([created, ...current]);
    return created;
  }

  try {
    const { data, error } = await withTeamTasksTimeout(
      db.from("pipeline_team_tasks").insert(insertPayload).select("*").single(),
    );

    if (error) {
      if (shouldUseLocalTeamTasksFallback(error)) {
        const now = new Date().toISOString();
        const created: PipelineTeamTask = {
          id: globalThis.crypto?.randomUUID?.() ?? `timeline-task-${Date.now()}`,
          createdAt: now,
          updatedAt: now,
          ownerUserId: user.id,
          title: parsed.title,
          responsible: parsed.responsible,
          startDate: parsed.startDate,
          endDate: parsed.endDate,
          projectId: parsed.projectId ?? null,
        };
        const current = readLocalTimelineTasks(user.id);
        writeLocalTimelineTasks([created, ...current]);
        return created;
      }

      throw toMutationError(error, "crear tarea de timeline");
    }

    return mapTeamTaskRow((data ?? {}) as Record<string, unknown>);
  } catch (error) {
    if (shouldUseLocalTeamTasksFallback(error)) {
      const now = new Date().toISOString();
      const created: PipelineTeamTask = {
        id: globalThis.crypto?.randomUUID?.() ?? `timeline-task-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
        ownerUserId: user.id,
        title: parsed.title,
        responsible: parsed.responsible,
        startDate: parsed.startDate,
        endDate: parsed.endDate,
        projectId: parsed.projectId ?? null,
      };
      const current = readLocalTimelineTasks(user.id);
      writeLocalTimelineTasks([created, ...current]);
      return created;
    }

    throw toMutationError(error, "crear tarea de timeline");
  }
}

export async function updatePipelineTeamTask(
  taskId: string,
  input: PipelineTeamTaskUpdateInput,
): Promise<PipelineTeamTask> {
  const user = await getCurrentUser();
  if (!user || !isAllowedPipelineEmail(user.email)) {
    throw new Error("Tu sesiÃƒÂ³n no estÃƒÂ¡ autorizada para editar tareas.");
  }

  const normalizedTaskId = taskId.trim();
  const parsed = teamTaskInsertSchema.parse(input) as PipelineTeamTaskInsertInput;
  const payload = toTeamTaskPayload(parsed);

  const updateLocalTask = () => {
    const current = readLocalTimelineTasks(user.id);
    const existingTask = current.find((task) => task.id === normalizedTaskId);
    if (!existingTask) {
      throw new Error("La tarea ya no existe.");
    }

    const updated: PipelineTeamTask = {
      ...existingTask,
      title: parsed.title,
      responsible: parsed.responsible,
      startDate: parsed.startDate,
      endDate: parsed.endDate,
      projectId: parsed.projectId ?? null,
      updatedAt: new Date().toISOString(),
    };

    writeLocalTimelineTasks(current.map((task) => (task.id === normalizedTaskId ? updated : task)));
    return updated;
  };

  if (canUseBrowserStorage()) {
    return updateLocalTask();
  }

  if (!UUID_RE.test(normalizedTaskId)) {
    return updateLocalTask();
  }

  try {
    const { data, error } = await withTeamTasksTimeout(
      db.from("pipeline_team_tasks").update(payload).eq("id", normalizedTaskId).select("*").single(),
    );

    if (error) {
      if (shouldUseLocalTeamTasksFallback(error)) {
        return updateLocalTask();
      }

      throw toMutationError(error, "editar tarea de timeline");
    }

    return mapTeamTaskRow((data ?? {}) as Record<string, unknown>);
  } catch (error) {
    if (shouldUseLocalTeamTasksFallback(error)) {
      return updateLocalTask();
    }

    throw toMutationError(error, "editar tarea de timeline");
  }
}

export async function deletePipelineTeamTask(taskId: string): Promise<void> {
  const user = await getCurrentUser();
  if (!user || !isAllowedPipelineEmail(user.email)) {
    throw new Error("Tu sesiÃ³n no estÃ¡ autorizada para eliminar tareas.");
  }

  if (canUseBrowserStorage()) {
    const normalizedBrowserTaskId = taskId.trim();
    const current = readLocalTimelineTasks(user.id);
    writeLocalTimelineTasks(current.filter((task) => task.id !== normalizedBrowserTaskId));
    return;
  }

  const normalizedTaskId = taskId.trim();
  if (!UUID_RE.test(normalizedTaskId)) {
    const current = readLocalTimelineTasks(user.id);
    writeLocalTimelineTasks(current.filter((task) => task.id !== normalizedTaskId));
    return;
  }

  const safeTaskId = ensureUuid(normalizedTaskId, "eliminar tarea de timeline");
  try {
    const { error } = await withTeamTasksTimeout(
      db.from("pipeline_team_tasks").delete().eq("id", safeTaskId),
    );

    if (error) {
      if (shouldUseLocalTeamTasksFallback(error)) {
        const current = readLocalTimelineTasks(user.id);
        writeLocalTimelineTasks(current.filter((task) => task.id !== safeTaskId));
        return;
      }

      throw toMutationError(error, "eliminar tarea de timeline");
    }
  } catch (error) {
    if (shouldUseLocalTeamTasksFallback(error)) {
      const current = readLocalTimelineTasks(user.id);
      writeLocalTimelineTasks(current.filter((task) => task.id !== safeTaskId));
      return;
    }

    throw toMutationError(error, "eliminar tarea de timeline");
  }
}

export async function fetchPipelinePostDelivery(): Promise<PipelinePostDelivery[]> {
  const [postResult, projectResult] = await Promise.all([
    db
      .from("pipeline_post_delivery")
      .select("*, lead:pipeline_leads!lead_id(notes)")
      .order("updated_at", { ascending: false })
      .limit(500),
    db
      .from("pipeline_projects")
      .select("lead_id, estado_produccion, lead:pipeline_leads!lead_id(ticket_final,monto_pagado)")
      .limit(500),
  ]);

  if (postResult.error || projectResult.error) {
    throw friendlyError("leer post-entrega");
  }

  const eligibleLeadIds = new Set(
    ((projectResult.data ?? []) as Array<Record<string, unknown>>)
      .filter(isPostDeliveryEligibleProjectRow)
      .map((row) => String(row.lead_id)),
  );

  return ((postResult.data ?? []) as Array<Record<string, unknown>>)
    .filter((row) => eligibleLeadIds.has(String(row.lead_id)))
    .map(mapPostDeliveryRow);
}

export async function fetchActivity(entityType: ActivityLog["entityType"], entityId: string): Promise<ActivityLog[]> {
  if (entityType !== "lead" && entityType !== "project" && entityType !== "post_delivery") {
    throw friendlyError("leer actividad");
  }

  const safeEntityId = ensureUuid(entityId, "leer actividad");
  const { data, error } = await db
    .from("pipeline_activity")
    .select("*")
    .eq("entity_type", entityType)
    .eq("entity_id", safeEntityId)
    .order("created_at", { ascending: false })
    .limit(30);

  if (error) {
    throw friendlyError("leer actividad");
  }

  return ((data ?? []) as Array<Record<string, unknown>>).map(mapActivityRow);
}

export async function createLead(input: LeadInsertInput): Promise<PipelineLead> {
  const parsed = leadInsertSchema.parse(normalizeCreateLeadInput(input));
  const payload = toLeadPayload(parsed);

  const { data, error } = await db.rpc("pipeline_create_lead", {
    input_data: payload,
  });

  if (error) {
    throw toMutationError(error, "crear lead");
  }

  const row = unwrapRow<Record<string, unknown>>(data);
  if (!row) {
    throw friendlyError("crear lead");
  }

  const lead = mapLeadRow(row);
  await runLeadSyncEffects(lead);
  return lead;
}

export async function updateLead(leadId: string, input: LeadUpdateInput): Promise<PipelineLead> {
  const safeLeadId = ensureUuid(leadId, "actualizar lead");
  let resetProjectToBrief = false;

  if (input.estado === MVP_STATE) {
    const { data: previousLeadData } = await db
      .from("pipeline_leads")
      .select("estado")
      .eq("id", safeLeadId)
      .single();

    const previousState = String((previousLeadData as { estado?: unknown } | null)?.estado ?? "");
    resetProjectToBrief = !shouldCreateProjectForLeadState(previousState);
  }

  const normalizedInput = await normalizeUpdateLeadInput(safeLeadId, input);
  const parsed = leadUpdateSchema.parse(normalizedInput);
  const payload = toLeadUpdatePayload(parsed);

  const { data, error } = await db.rpc("pipeline_update_lead", {
    p_lead_id: safeLeadId,
    input_data: payload,
  });

  if (error) {
    if (isMissingRpcError(error, "pipeline_update_lead")) {
      const { data: fallbackData, error: fallbackError } = await db
        .from("pipeline_leads")
        .update(payload)
        .eq("id", safeLeadId)
        .select("*")
        .single();

      if (fallbackError) {
        throw toMutationError(fallbackError, "actualizar lead");
      }

      const fallbackLead = mapLeadRow((fallbackData ?? {}) as Record<string, unknown>);
      await runLeadSyncEffects(fallbackLead, { resetExistingToBrief: resetProjectToBrief });
      return fallbackLead;
    }

    throw toMutationError(error, "actualizar lead");
  }

  const row = unwrapRow<Record<string, unknown>>(data);
  if (!row) {
    throw friendlyError("actualizar lead");
  }

  const lead = mapLeadRow(row);
  await runLeadSyncEffects(lead, { resetExistingToBrief: resetProjectToBrief });
  return lead;
}

export async function bulkUpdateLeads(payload: BulkLeadPayload): Promise<number> {
  const parsed = bulkLeadSchema.parse(payload);

  const { data, error } = await db.rpc("pipeline_bulk_update_leads", {
    p_action: parsed.action,
    p_lead_ids: parsed.leadIds,
    input_data: {
      estado: parsed.estado,
      vendedor: parsed.vendedor,
      proxima_accion: parsed.proximaAccion,
      fechas_clave: parsed.fechasClave,
      pago_inicial_recibido: parsed.pagoInicialRecibido,
    },
  });

  if (error) {
    throw toMutationError(error, "actualización masiva");
  }

  const total = Number(data);
  return Number.isFinite(total) ? total : parsed.leadIds.length;
}

export async function updateProject(projectId: string, input: ProjectUpdateInput): Promise<PipelineProject> {
  const safeProjectId = ensureUuid(projectId, "actualizar proyecto");
  const { pagoFinalRecibido: _ignoredPagoFinalRecibido, ...safeInput } = input;
  const parsed = projectUpdateSchema.parse(safeInput);
  const payload = compactPayload(toProjectPayload(parsed));
  const hasProjectFieldUpdates = Object.keys(payload).length > 0;
  const abonoMonto = normalizePositiveAmount(parsed.abonoMonto) ?? 0;

  const { data, error } = await db.rpc("pipeline_update_project", {
    p_project_id: safeProjectId,
    input_data: payload,
  });

  if (error) {
    if (isMissingRpcError(error, "pipeline_update_project")) {
      const fallbackQuery = hasProjectFieldUpdates
        ? db.from("pipeline_projects").update(payload).eq("id", safeProjectId).select("lead_id").single()
        : db.from("pipeline_projects").select("lead_id").eq("id", safeProjectId).single();

      const { data: fallbackData, error: fallbackError } = await fallbackQuery;

      if (fallbackError) {
        throw toMutationError(fallbackError, "actualizar proyecto");
      }
      const fallbackLeadId = String((fallbackData as { lead_id?: unknown })?.lead_id ?? "");
      await applyProjectAbono(safeProjectId, fallbackLeadId, abonoMonto);
      await applyProjectLinkPatch(safeProjectId, parsed);
      await syncPostDeliveryForLeadIfEligible(fallbackLeadId);

      const enrichedFallback = await fetchProjectRowById(safeProjectId);
      return mapProjectRow(enrichedFallback);
    }

    throw toMutationError(error, "actualizar proyecto");
  }

  const row = unwrapRow<Record<string, unknown>>(data);
  if (!row) {
    throw friendlyError("actualizar proyecto");
  }

  const leadId = String((row as { lead_id?: unknown })?.lead_id ?? "");
  await applyProjectAbono(safeProjectId, leadId, abonoMonto);
  await applyProjectLinkPatch(safeProjectId, parsed);
  await syncPostDeliveryForLeadIfEligible(leadId);

  const refreshed = await fetchProjectRowById(safeProjectId);
  return mapProjectRow(refreshed);
}

export async function updatePostDelivery(
  postDeliveryId: string,
  input: PostDeliveryUpdateInput,
): Promise<PipelinePostDelivery> {
  const safePostDeliveryId = ensureUuid(postDeliveryId, "actualizar post-entrega");
  const parsed = postDeliveryUpdateSchema.parse(input);
  const payload = compactPayload(toPostDeliveryPayload(parsed));

  const { data, error } = await db.rpc("pipeline_update_post_delivery", {
    p_post_delivery_id: safePostDeliveryId,
    input_data: payload,
  });

  if (error) {
    if (isMissingRpcError(error, "pipeline_update_post_delivery")) {
      const { data: fallbackData, error: fallbackError } = await db
        .from("pipeline_post_delivery")
        .update(payload)
        .eq("id", safePostDeliveryId)
        .select("*")
        .single();

      if (fallbackError) {
        throw toMutationError(fallbackError, "actualizar post-entrega");
      }

      return mapPostDeliveryRow((fallbackData ?? {}) as Record<string, unknown>);
    }

    throw friendlyError("actualizar post-entrega");
  }

  const row = unwrapRow<Record<string, unknown>>(data);
  if (!row) {
    throw friendlyError("actualizar post-entrega");
  }

  return mapPostDeliveryRow(row);
}

export async function deleteLead(leadId: string): Promise<void> {
  const safeLeadId = ensureUuid(leadId, "eliminar lead");
  const { error: postError } = await db
    .from("pipeline_post_delivery")
    .delete()
    .eq("lead_id", safeLeadId);

  if (postError) {
    throw toMutationError(postError, "eliminar lead");
  }

  const { error: projectError } = await db
    .from("pipeline_projects")
    .delete()
    .eq("lead_id", safeLeadId);

  if (projectError) {
    throw toMutationError(projectError, "eliminar lead");
  }

  const { error } = await db.from("pipeline_leads").delete().eq("id", safeLeadId);

  if (error) {
    throw toMutationError(error, "eliminar lead");
  }
}

export async function deleteProject(projectId: string): Promise<void> {
  const safeProjectId = ensureUuid(projectId, "eliminar proyecto");
  const { error } = await db.from("pipeline_projects").delete().eq("id", safeProjectId);

  if (error) {
    throw friendlyError("eliminar proyecto");
  }
}

export async function deletePostDelivery(postDeliveryId: string): Promise<void> {
  const safePostDeliveryId = ensureUuid(postDeliveryId, "eliminar post-entrega");
  const { error } = await db.from("pipeline_post_delivery").delete().eq("id", safePostDeliveryId);

  if (error) {
    throw friendlyError("eliminar post-entrega");
  }
}


