import {
  ActivityLog,
  LeadInsertInput,
  LeadUpdateInput,
  normalizeContactMethod,
  normalizePaymentMethod,
  normalizePipelineState,
  normalizeProjectState,
  PipelineLead,
  PipelinePostDelivery,
  PipelineProject,
  PipelineTeamTask,
  PipelineTeamTaskInsertInput,
  PostDeliveryUpdateInput,
  ProjectUpdateInput,
} from "./types";
import { sanitizePlainText } from "./validation";

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function safeString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function toBoolean(value: unknown): boolean {
  return Boolean(value);
}

export function mapLeadRow(row: Record<string, unknown>): PipelineLead {
  const estado = normalizePipelineState(safeString(row.estado));
  const rawTicketEstimado = toNumber(row.ticket_estimado);
  const ticketEstimado = estado === "Cerrado Perdido" ? 0 : rawTicketEstimado;
  const rawTicketFinal = toNumber(row.ticket_final);
  const ticketFinal = estado === "Cerrado Perdido" ? null : rawTicketFinal;
  const montoPagado = toNumber(row.monto_pagado) ?? 0;
  const saldoPendiente = ticketFinal === null ? null : Math.max(ticketFinal - montoPagado, 0);
  const probabilidad = toNumber(row.probabilidad) ?? 0;

  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    ownerUserId: safeString(row.owner_user_id),
    nombreNegocio: safeString(row.nombre_negocio),
    contacto: normalizeContactMethod(safeString(row.contacto)),
    telefono: safeString(row.telefono),
    email: safeString(row.email),
    instagram: safeString(row.instagram),
    ciudad: safeString(row.ciudad),
    pais: safeString(row.pais),
    vendedor: safeString(row.vendedor),
    fuenteLead: safeString(row.fuente_lead),
    ticketEstimado,
    ticketFinal,
    metodoPago: normalizePaymentMethod(safeString(row.metodo_pago)),
    pagoInicialRecibido: montoPagado > 0,
    montoPagado,
    saldoPendiente,
    fechasClave: typeof row.fechas_clave === "string" ? row.fechas_clave : null,
    ultimoContacto: typeof row.ultimo_contacto === "string" ? row.ultimo_contacto : null,
    proximaAccion: (row.proxima_accion as PipelineLead["proximaAccion"]) ?? null,
    prioridad: (row.prioridad as PipelineLead["prioridad"]) ?? "Media",
    probabilidad: estado === "Cerrado Ganado" ? 100 : probabilidad,
    estado,
    notes: sanitizePlainText(safeString(row.notes), 2000),
  };
}

export function mapProjectRow(row: Record<string, unknown>): PipelineProject {
  const lead = row.lead as Record<string, unknown> | null;
  const leadTicketFinal = toNumber(lead?.ticket_final);
  const leadMontoPagado = toNumber(lead?.monto_pagado) ?? 0;
  const leadSaldoPendiente =
    leadTicketFinal === null ? null : Math.max(leadTicketFinal - leadMontoPagado, 0);

  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    ownerUserId: safeString(row.owner_user_id),
    leadId: safeString(row.lead_id),
    cliente: safeString(row.cliente),
    pais: safeString(row.pais),
    desarrolladorAsignado: safeString(row.desarrollador_asignado),
    fechaInicio: typeof row.fecha_inicio === "string" ? row.fecha_inicio : null,
    fechaEntregaEstimada:
      typeof row.fecha_entrega_estimada === "string" ? row.fecha_entrega_estimada : null,
    estadoProduccion: normalizeProjectState(safeString(row.estado_produccion)),
    pagoFinalRecibido:
      typeof leadTicketFinal === "number" && leadTicketFinal > 0
        ? leadMontoPagado >= leadTicketFinal
        : toBoolean(row.pago_final_recibido),
    lovableUrl: safeString(row.lovable_url),
    githubUrl: safeString(row.github_url),
    leadEstado: lead?.estado ? normalizePipelineState(String(lead.estado)) : undefined,
    leadCiudad: safeString(lead?.ciudad),
    leadPais: safeString(lead?.pais),
    leadTicketFinal,
    leadMontoPagado,
    leadSaldoPendiente,
    leadNotes: sanitizePlainText(safeString(lead?.notes), 2000),
  };
}

export function mapPostDeliveryRow(row: Record<string, unknown>): PipelinePostDelivery {
  const lead = row.lead as Record<string, unknown> | null;

  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    ownerUserId: safeString(row.owner_user_id),
    leadId: safeString(row.lead_id),
    cliente: safeString(row.cliente),
    fechaEntrega: typeof row.fecha_entrega === "string" ? row.fecha_entrega : null,
    fechaFollowUp: typeof row.fecha_follow_up === "string" ? row.fecha_follow_up : null,
    resultado: safeString(row.resultado),
    ofrecioMantenimiento: toBoolean(row.ofrecio_mantenimiento),
    aceptoMantenimiento: toBoolean(row.acepto_mantenimiento),
    leadNotes: sanitizePlainText(safeString(lead?.notes), 2000),
  };
}

export function mapTeamTaskRow(row: Record<string, unknown>): PipelineTeamTask {
  return {
    id: String(row.id),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    ownerUserId: safeString(row.owner_user_id),
    title: safeString(row.title) as PipelineTeamTask["title"],
    responsible: safeString(row.responsible) as PipelineTeamTask["responsible"],
    startDate: typeof row.start_date === "string" ? row.start_date : "",
    endDate: typeof row.end_date === "string" ? row.end_date : "",
    projectId: typeof row.project_id === "string" ? row.project_id : null,
  };
}

export function mapActivityRow(row: Record<string, unknown>): ActivityLog {
  return {
    id: String(row.id),
    ownerUserId: safeString(row.owner_user_id),
    entityType: row.entity_type as ActivityLog["entityType"],
    entityId: safeString(row.entity_id),
    action: safeString(row.action),
    fieldName: typeof row.field_name === "string" ? row.field_name : null,
    oldValue: typeof row.old_value === "string" ? row.old_value : null,
    newValue: typeof row.new_value === "string" ? row.new_value : null,
    createdAt: safeString(row.created_at),
  };
}

export function toLeadPayload(input: LeadInsertInput | LeadUpdateInput): Record<string, unknown> {
  const contacto = normalizeContactMethod(input.contacto);
  const metodoPago = normalizePaymentMethod(input.metodoPago);

  return {
    nombre_negocio: sanitizePlainText(input.nombreNegocio, 140) || undefined,
    contacto: contacto || undefined,
    telefono: sanitizePlainText(input.telefono, 40) || undefined,
    email: sanitizePlainText(input.email, 160) || undefined,
    instagram: sanitizePlainText(input.instagram, 120) || undefined,
    ciudad: sanitizePlainText(input.ciudad, 120) || undefined,
    pais: sanitizePlainText(input.pais, 120) || undefined,
    vendedor: sanitizePlainText(input.vendedor, 120) || undefined,
    fuente_lead: sanitizePlainText(input.fuenteLead, 120) || undefined,
    ticket_estimado: input.ticketEstimado,
    ticket_final: input.ticketFinal,
    metodo_pago: metodoPago || undefined,
    pago_inicial_recibido: input.pagoInicialRecibido,
    monto_pagado: input.montoPagado,
    fechas_clave: input.fechasClave,
    ultimo_contacto: input.ultimoContacto,
    proxima_accion: input.proximaAccion,
    probabilidad: input.probabilidad,
    estado: input.estado,
    notes: sanitizePlainText(input.notes, 2000),
  };
}

export function toProjectPayload(input: ProjectUpdateInput): Record<string, unknown> {
  return {
    cliente: input.cliente ? sanitizePlainText(input.cliente, 140) : undefined,
    pais: input.pais ? sanitizePlainText(input.pais, 120) : undefined,
    desarrollador_asignado:
      input.desarrolladorAsignado === undefined
        ? undefined
        : input.desarrolladorAsignado
          ? sanitizePlainText(input.desarrolladorAsignado, 120)
          : "",
    fecha_inicio: input.fechaInicio,
    fecha_entrega_estimada: input.fechaEntregaEstimada,
    estado_produccion: input.estadoProduccion,
    lovable_url:
      input.lovableUrl === undefined
        ? undefined
        : sanitizePlainText(input.lovableUrl, 500),
    github_url:
      input.githubUrl === undefined
        ? undefined
        : sanitizePlainText(input.githubUrl, 500),
  };
}

export function toPostDeliveryPayload(input: PostDeliveryUpdateInput): Record<string, unknown> {
  return {
    cliente: input.cliente ? sanitizePlainText(input.cliente, 140) : undefined,
    fecha_entrega: input.fechaEntrega,
    fecha_follow_up: input.fechaFollowUp,
    resultado: sanitizePlainText(input.resultado, 2000),
    ofrecio_mantenimiento: input.ofrecioMantenimiento,
    acepto_mantenimiento: input.aceptoMantenimiento,
  };
}

export function toTeamTaskPayload(input: PipelineTeamTaskInsertInput): Record<string, unknown> {
  return {
    title: sanitizePlainText(input.title, 140),
    responsible: sanitizePlainText(input.responsible, 120),
    start_date: input.startDate,
    end_date: input.endDate,
    project_id: input.projectId ?? null,
  };
}

