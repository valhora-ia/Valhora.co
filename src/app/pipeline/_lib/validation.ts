import { z } from "zod";
import {
  CONTACT_METHOD_OPTIONS,
  FINANCE_CURRENCIES,
  FINANCE_EXPENSE_CATEGORIES,
  FINANCE_EXPENSE_FREQUENCIES,
  FINANCE_EXPENSE_STATUSES,
  FINANCE_HOSTING_PAYMENT_STATUSES,
  FINANCE_HOSTING_PLANS,
  FINANCE_RESERVE_STATUSES,
  FINANCE_RESERVE_TYPES,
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
const optionalUuid = z.string().uuid().optional().nullable();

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

export const teamTaskInsertSchema = z
  .object({
    title: z.string().trim().min(2).max(140),
    responsible: z.enum(SELLER_OPTIONS),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    projectId: optionalUuid,
  })
  .superRefine((value, ctx) => {
    if (value.endDate < value.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "La fecha final no puede ser anterior al inicio.",
      });
    }
  });

export const financeExpenseInsertSchema = z.object({
  name: z.string().trim().min(2).max(140),
  category: z.enum(FINANCE_EXPENSE_CATEGORIES),
  amount: z.number().positive().max(999999999),
  currency: z.enum(FINANCE_CURRENCIES),
  frequency: z.enum(FINANCE_EXPENSE_FREQUENCIES),
  status: z.enum(FINANCE_EXPENSE_STATUSES),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  subscriptionStartDate: optionalDate,
  renewalDay: z.number().int().min(1).max(31).optional().nullable(),
  notes: optionalLongText,
  relatedProjectId: optionalUuid,
}).superRefine((value, ctx) => {
  const isSubscription = value.frequency !== "one_time";

  if (isSubscription && !value.subscriptionStartDate) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["subscriptionStartDate"],
      message: "La fecha de inicio es obligatoria para suscripciones fijas.",
    });
  }

  if (isSubscription && !value.renewalDay) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["renewalDay"],
      message: "Define el dia de renovacion para la suscripcion fija.",
    });
  }
});

export const financeReserveInsertSchema = z
  .object({
    clientName: z.string().trim().min(2).max(140),
    reserveType: z.enum(FINANCE_RESERVE_TYPES),
    expenseId: optionalUuid,
    amount: z.number().positive().max(999999999),
    currency: z.enum(FINANCE_CURRENCIES),
    coverageStartDate: optionalDate,
    coverageMonths: z.number().int().min(1).max(60).optional().nullable(),
    renewalDate: optionalDate,
    status: z.enum(FINANCE_RESERVE_STATUSES),
    notes: optionalLongText,
    relatedProjectId: optionalUuid,
    history: z.array(
      z.object({
        id: z.string().min(1),
        createdAt: z.string().min(1),
        amount: z.number().nonnegative(),
        currency: z.enum(FINANCE_CURRENCIES),
        monthsAdded: z.number().int().min(1).max(60).optional().nullable(),
        coverageStartDate: optionalDate,
        coverageEndDate: optionalDate,
        note: z.string().trim().max(500),
      }),
    ).optional(),
  })
  .superRefine((value, ctx) => {
    const requiresCoverage =
      value.reserveType === "lovable" || value.reserveType === "chatgpt" || value.reserveType === "subscription";

    if (requiresCoverage && value.coverageMonths && !value.coverageStartDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["coverageStartDate"],
        message: "La fecha de inicio es obligatoria si defines meses de cobertura.",
      });
    }

    if (value.reserveType === "subscription" && !value.expenseId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["expenseId"],
        message: "Vincula el bolsillo a una suscripcion fija.",
      });
    }

    if (value.coverageStartDate && value.renewalDate && value.renewalDate < value.coverageStartDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["renewalDate"],
        message: "La fecha clave no puede ser anterior al inicio de cobertura.",
      });
    }
  });

export const financeHostingInsertSchema = z
  .object({
    clientName: z.string().trim().min(2).max(140),
    plan: z.enum(FINANCE_HOSTING_PLANS),
    amountCharged: z.number().positive().max(999999999),
    currency: z.enum(FINANCE_CURRENCIES),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    renewalDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    paymentStatus: z.enum(FINANCE_HOSTING_PAYMENT_STATUSES),
    notes: optionalLongText,
    relatedProjectId: optionalUuid,
  })
  .superRefine((value, ctx) => {
    if (value.renewalDate < value.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["renewalDate"],
        message: "La renovacion no puede ser anterior al inicio.",
      });
    }
  });

export const financeSettingsUpdateSchema = z.object({
  exchangeRateUsdToCop: z.number().min(1000).max(10000),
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

