import { PipelineFilters, PipelineSortBy, PipelineState, PipelineTab, Priority } from "./types";

export const DEFAULT_SORT_BY: Record<PipelineTab, PipelineSortBy> = {
  comercial: "updated_at",
  proyectos: "fecha_entrega_estimada",
  "post-entrega": "fecha_follow_up",
  finance: "updated_at",
};

export const DEFAULT_FILTERS: PipelineFilters = {
  search: "",
  vendedor: "all",
  pais: "all",
  ciudad: "all",
  fuenteLead: "all",
  estados: [],
  dateFrom: "",
  dateTo: "",
  onlyMine: false,
  orderBy: "updated_at",
  orderDirection: "desc",
};

export const VIEW_STORAGE_KEY = "pipeline:view";
export const FILTER_STORAGE_KEY = "pipeline:filters";

export const PRIORITY_STYLES: Record<Priority, string> = {
  Alta: "bg-destructive/20 text-destructive border-destructive/30",
  Media: "bg-secondary/20 text-secondary border-secondary/40",
  Baja: "bg-muted text-muted-foreground border-border",
};

export const STATE_STYLES: Record<PipelineState, string> = {
  Contacto: "bg-blue-500/20 text-blue-200 border-blue-400/40",
  Demo: "bg-cyan-500/20 text-cyan-200 border-cyan-400/40",
  "Brief + Cotizador Enviado": "bg-violet-500/20 text-violet-200 border-violet-400/40",
  MVP: "bg-orange-500/20 text-orange-200 border-orange-400/40",
  "Cerrado Ganado": "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
  "Cerrado Perdido": "bg-rose-500/20 text-rose-200 border-rose-400/40",
};

export const PAGE_SIZE = 200;

