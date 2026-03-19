import { z } from "zod";
import {
  CONTACT_METHOD_OPTIONS,
  NEXT_ACTION_OPTIONS,
  PAYMENT_METHOD_OPTIONS,
  PIPELINE_STATES,
  PROJECT_DEVELOPER_OPTIONS,
  PROJECT_STATES,
} from "./types";
import { SELLER_OPTIONS } from "./sellers";

const optionalText = z.string().trim().max(120).optional();
const optionalLongText = z.string().trim().max(2000).optional();
const optionalSeller = z.enum(SELLER_OPTIONS).optional();
const optionalDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .nullable();

const optionalMoney = z.number().min(0).max(999999999).optional().nullable();
const optionalProjectDeveloper = z
  .union([z.enum(PROJECT_DEVELOPER_OPTIONS), z.literal("")])
  .optional();
const optionalUrlText = z.string().trim().max(500).optional();
const optionalLovableProjectUrl = z
  .string()
  .trim()
  .max(500)
  .optional()
  .superRefine((value, ctx) => {
    if (value === undefined || value.length === 0) {
      return;
    }

    const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;

    try {
      const parsed = new URL(candidate);
      const hostname = parsed.hostname.toLowerCase();
      const isHttps = parsed.protocol === "https:";
      const isLovableHost = hostname === "lovable.dev" || hostname === "www.lovable.dev";
      const isProjectPath = parsed.pathname.toLowerCase().startsWith("/projects/");

      if (isHttps && isLovableHost && isProjectPath) {
        return;
      }
    } catch {
      // Validation issue is added below.
    }

    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "El link de Lovable debe iniciar con https://lovable.dev/projects/...",
    });
  });

const leadBaseSchema = z.object({
  nombreNegocio: z.string().trim().min(2).max(140),
  contacto: z.enum(CONTACT_METHOD_OPTIONS).optional(),
  telefono: z.string().trim().max(40).optional(),
  email: z.string().trim().email().max(160).optional(),
  instagram: z.string().trim().max(120).optional(),
  ciudad: optionalText,
  pais: optionalText,
  vendedor: optionalSeller,
  fuenteLead: optionalText,
  ticketEstimado: optionalMoney,
  ticketFinal: optionalMoney,
  metodoPago: z.enum(PAYMENT_METHOD_OPTIONS).optional(),
  pagoInicialRecibido: z.boolean().optional(),
  montoPagado: z.number().min(0).max(999999999).optional(),
  fechasClave: optionalDate,
  ultimoContacto: optionalDate,
  proximaAccion: z.enum(NEXT_ACTION_OPTIONS).optional().nullable(),
  probabilidad: z.number().int().min(0).max(100).optional().nullable(),
  estado: z.enum(PIPELINE_STATES),
  notes: optionalLongText,
});

export const leadInsertSchema = leadBaseSchema.superRefine((value, ctx) => {
  if (value.estado === "Cerrado Ganado" && (value.ticketFinal ?? 0) <= 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["ticketFinal"],
      message: "Ticket final es obligatorio para estado Cerrado Ganado.",
    });
  }

  if (value.estado === "MVP" && (value.montoPagado ?? 0) <= 0) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["montoPagado"],
      message: "Para pasar a MVP debes registrar un adelanto mayor a 0.",
    });
  }
});

export const leadUpdateSchema = leadBaseSchema.partial();

export const bulkLeadSchema = z.object({
  action: z.enum(["change_state", "assign_seller", "set_next_action", "mark_initial_payment"]),
  leadIds: z.array(z.string().uuid()).min(1).max(100),
  estado: z.enum(PIPELINE_STATES).optional(),
  vendedor: optionalSeller,
  proximaAccion: z.enum(NEXT_ACTION_OPTIONS).optional(),
  fechasClave: optionalDate,
  pagoInicialRecibido: z.boolean().optional(),
});

export const projectUpdateSchema = z.object({
  cliente: z.string().trim().min(2).max(140).optional(),
  pais: optionalText,
  desarrolladorAsignado: optionalProjectDeveloper,
  fechaInicio: optionalDate,
  fechaEntregaEstimada: optionalDate,
  estadoProduccion: z.enum(PROJECT_STATES).optional(),
  pagoFinalRecibido: z.boolean().optional(),
  abonoMonto: z.number().positive().max(999999999).optional(),
  lovableUrl: optionalLovableProjectUrl,
  githubUrl: optionalUrlText,
});

export const postDeliveryUpdateSchema = z.object({
  cliente: z.string().trim().min(2).max(140).optional(),
  fechaEntrega: optionalDate,
  fechaFollowUp: optionalDate,
  resultado: optionalLongText,
  ofrecioMantenimiento: z.boolean().optional(),
  aceptoMantenimiento: z.boolean().optional(),
});

export const simpleLeadCreateSchema = z.object({
  nombreNegocio: z.string().trim().min(2).max(140),
  estado: z.enum(PIPELINE_STATES).default("Contacto"),
  vendedor: z.enum(SELLER_OPTIONS),
});

export function sanitizePlainText(value: string | undefined | null, maxLength = 2000): string {
  if (!value) {
    return "";
  }

  return value
    .replace(/[<>]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

