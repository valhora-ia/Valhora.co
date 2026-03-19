export const LEAD_COLUMNS = [
  { key: "nombre", label: "Nombre negocio" },
  { key: "estado", label: "Estado" },
  { key: "fechas_clave", label: "Proxima accion" },
  { key: "vendedor", label: "Vendedor" },
  { key: "contacto", label: "Contacto" },
  { key: "canales", label: "Tel / Email / IG" },
  { key: "ubicacion", label: "Ubicacion" },
  { key: "fuente", label: "Fuente del lead" },
  { key: "ticket_estimado", label: "Ticket estimado" },
  { key: "ticket_final", label: "Ticket final" },
  { key: "saldo_pendiente", label: "Saldo pendiente" },
  { key: "metodo_pago", label: "Metodo de pago" },
] as const;

export type LeadColumnKey = (typeof LEAD_COLUMNS)[number]["key"];

export const DEFAULT_LEAD_COLUMNS: LeadColumnKey[] = LEAD_COLUMNS.map((column) => column.key);
