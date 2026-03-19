import {
  ArrowDownWideNarrow,
  CalendarRange,
  ChevronDown,
  Columns3,
  Filter,
  RotateCcw,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  PipelineFilters,
  PipelineSortBy,
  PipelineTab,
  PIPELINE_STATES,
  PROJECT_DEVELOPER_OPTIONS,
  PROJECT_STATES,
} from "../_lib/types";
import { SELLER_OPTIONS } from "../_lib/sellers";
import { LEAD_COLUMNS, LeadColumnKey } from "../_lib/lead-columns";
import { ProjectStageIcon } from "./ProjectStageBadge";
import { SellerBadge } from "./SellerBadge";

interface FiltersBarProps {
  tab: PipelineTab;
  filters: PipelineFilters;
  options: {
    vendedores: string[];
    fuentes: string[];
  };
  hasActiveFilters: boolean;
  showColumnSelector?: boolean;
  visibleColumns?: LeadColumnKey[];
  onFilterChange: <K extends keyof PipelineFilters>(key: K, value: PipelineFilters[K]) => void;
  onToggleColumn?: (column: LeadColumnKey) => void;
  onToggleEstado: (estado: string) => void;
  onReset: () => void;
}

const DATE_PICKER_ICON_CLASS =
  "pipeline-date-input";
const FILTER_SURFACE_CLASS =
  "rounded-xl border border-valhora-light-purple/18 bg-[linear-gradient(145deg,rgba(11,16,48,0.84)_0%,rgba(8,12,38,0.92)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]";
const FILTER_CONTROL_CLASS =
  "border-valhora-light-purple/24 !bg-[linear-gradient(145deg,rgba(13,19,56,0.9)_0%,rgba(9,14,44,0.95)_100%)] text-foreground placeholder:text-muted-foreground/85 hover:border-valhora-light-purple/38 focus-visible:border-valhora-light-purple/48 focus-visible:ring-valhora-light-purple/30 [color-scheme:dark] [&:-webkit-autofill]:[-webkit-text-fill-color:#eef1ff] [&:-webkit-autofill]:[-webkit-box-shadow:0_0_0px_1000px_rgba(11,16,48,0.95)_inset] [&:-webkit-autofill]:[transition:background-color_9999s_ease-out_0s]";
const FILTER_MENU_CLASS =
  "border-valhora-light-purple/20 bg-[linear-gradient(160deg,rgba(11,16,48,0.98)_0%,rgba(8,12,38,0.98)_100%)] text-foreground shadow-[0_16px_32px_rgba(4,7,24,0.46)]";

function getTabStates(tab: PipelineTab): string[] {
  if (tab === "comercial") {
    return [...PIPELINE_STATES];
  }

  if (tab === "proyectos") {
    return [...PROJECT_STATES];
  }

  return ["Pendiente", "Aceptó Mantenimiento"];
}

function getSortOptions(tab: PipelineTab): Array<{ value: PipelineSortBy; label: string }> {
  if (tab === "comercial") {
    return [
      { value: "updated_at", label: "Ultima actualizacion" },
      { value: "ticket_estimado", label: "Ticket estimado" },
      { value: "ticket_final", label: "Ticket final" },
      { value: "fechas_clave", label: "Fecha proxima accion" },
      { value: "probabilidad", label: "Probabilidad" },
    ];
  }

  if (tab === "proyectos") {
    return [
      { value: "fecha_entrega_estimada", label: "Fecha entrega estimada" },
      { value: "updated_at", label: "Ultima actualizacion" },
    ];
  }

  return [
    { value: "fecha_follow_up", label: "Fecha follow-up" },
    { value: "updated_at", label: "Ultima actualizacion" },
  ];
}

function getDateLabels(tab: PipelineTab): { range: string; from: string; to: string } {
  if (tab === "comercial") {
    return {
      range: "Rango (Fechas clave)",
      from: "Desde",
      to: "Hasta",
    };
  }

  if (tab === "proyectos") {
    return {
      range: "Rango (Entrega estimada)",
      from: "Desde",
      to: "Hasta",
    };
  }

  return {
    range: "Rango (Follow-up)",
    from: "Desde",
    to: "Hasta",
  };
}

function getSearchPlaceholder(tab: PipelineTab): string {
  if (tab === "proyectos") {
    return "Buscar cliente o encargado";
  }

  if (tab === "post-entrega") {
    return "Buscar cliente o resultado";
  }

  return "Buscar cliente, contacto o email";
}

export function FiltersBar({
  tab,
  filters,
  options,
  hasActiveFilters,
  showColumnSelector = false,
  visibleColumns = [],
  onFilterChange,
  onToggleColumn,
  onToggleEstado,
  onReset,
}: FiltersBarProps) {
  const estados = getTabStates(tab);
  const sortOptions = getSortOptions(tab);
  const dateLabels = getDateLabels(tab);
  const isComercial = tab === "comercial";
  const isProyectos = tab === "proyectos";
  const showVendedorFilter = isComercial || isProyectos;
  const showFuenteFilter = isComercial;

  const vendedoresComerciales = options.vendedores.filter((item) =>
    (SELLER_OPTIONS as readonly string[]).includes(item),
  );

  const vendedoresDisponibles = isProyectos
    ? [...PROJECT_DEVELOPER_OPTIONS]
    : vendedoresComerciales.length > 0
      ? vendedoresComerciales
      : [...SELLER_OPTIONS];

  const vendedorFilterValue =
    filters.vendedor === "all" || vendedoresDisponibles.includes(filters.vendedor)
      ? filters.vendedor
      : "all";

  const topGridClass = showFuenteFilter
    ? "grid items-center gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(260px,1.6fr)_minmax(190px,0.95fr)_minmax(190px,0.95fr)_minmax(210px,1fr)_auto_auto]"
    : showVendedorFilter
      ? "grid items-center gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(260px,1.7fr)_minmax(220px,1fr)_minmax(210px,1fr)_auto_auto]"
      : "grid items-center gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-[minmax(280px,2fr)_minmax(220px,1fr)_auto_auto]";

  return (
    <div className={`space-y-2 p-2 ${FILTER_SURFACE_CLASS}`}>
      <div className={topGridClass}>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Buscar"
            placeholder={getSearchPlaceholder(tab)}
            value={filters.search}
            onChange={(event) => onFilterChange("search", event.target.value)}
            className={`h-10 pl-9 ${FILTER_CONTROL_CLASS}`}
          />
        </div>

        {showVendedorFilter ? (
          <Select value={vendedorFilterValue} onValueChange={(value) => onFilterChange("vendedor", value)}>
            <SelectTrigger
              aria-label={isProyectos ? "Filtro por encargado" : "Filtro por vendedor"}
              className={`h-10 ${FILTER_CONTROL_CLASS}`}
            >
              <SelectValue placeholder={isProyectos ? "Encargado" : "Vendedor"} />
            </SelectTrigger>
            <SelectContent className={FILTER_MENU_CLASS}>
              <SelectItem value="all">
                {isProyectos ? "Todos los desarrolladores" : "Todos los vendedores"}
              </SelectItem>
              {vendedoresDisponibles.map((item) => (
                <SelectItem key={item} value={item}>
                  <SellerBadge name={item} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}

        {showFuenteFilter ? (
          <Select value={filters.fuenteLead} onValueChange={(value) => onFilterChange("fuenteLead", value)}>
            <SelectTrigger aria-label="Filtro por fuente" className={`h-10 ${FILTER_CONTROL_CLASS}`}>
              <SelectValue placeholder="Fuente" />
            </SelectTrigger>
            <SelectContent className={FILTER_MENU_CLASS}>
              <SelectItem value="all">Todas las fuentes</SelectItem>
              {options.fuentes.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}

        <Select value={filters.orderBy} onValueChange={(value) => onFilterChange("orderBy", value as PipelineSortBy)}>
          <SelectTrigger aria-label="Ordenar por" className={`h-10 ${FILTER_CONTROL_CLASS}`}>
            <ArrowDownWideNarrow className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Orden" />
          </SelectTrigger>
          <SelectContent className={FILTER_MENU_CLASS}>
            {sortOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              className={`h-10 justify-start gap-2 px-3 ${FILTER_CONTROL_CLASS}`}
            >
              <Filter className="h-4 w-4" />
              Estado
              {filters.estados.length > 0 ? (
                <Badge variant="secondary" className="ml-1 text-[10px]">
                  {filters.estados.length}
                </Badge>
              ) : null}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className={`w-56 ${FILTER_MENU_CLASS}`}>
            <DropdownMenuLabel>Estados</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {estados.map((estado) => (
              <DropdownMenuCheckboxItem
                key={estado}
                checked={filters.estados.includes(estado)}
                onCheckedChange={() => onToggleEstado(estado)}
              >
                {isProyectos ? (
                  <span className="inline-flex items-center gap-2">
                    <ProjectStageIcon state={estado} />
                    <span>{estado}</span>
                  </span>
                ) : (
                  estado
                )}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="ghost"
          onClick={onReset}
          disabled={!hasActiveFilters}
          className="h-10 justify-center gap-2 rounded-lg border border-transparent bg-background/20 px-3 hover:bg-background/35 xl:justify-start"
          aria-label="Limpiar filtros"
        >
          <RotateCcw className="h-4 w-4" />
          Limpiar
        </Button>
      </div>

      <div className={`grid items-center gap-2 ${showColumnSelector ? "xl:grid-cols-[minmax(0,1fr)_auto]" : ""}`}>
        <div className={`rounded-lg p-2 ${FILTER_SURFACE_CLASS}`}>
          <span className="mb-2 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            <CalendarRange className="h-3.5 w-3.5" />
            {dateLabels.range}
          </span>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 text-[11px] text-muted-foreground">{dateLabels.from}</span>
              <Input
                type="date"
                aria-label={dateLabels.from}
                value={filters.dateFrom}
                onChange={(event) => onFilterChange("dateFrom", event.target.value)}
                className={`h-9 min-w-0 px-2 ${FILTER_CONTROL_CLASS} ${DATE_PICKER_ICON_CLASS}`}
              />
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <span className="shrink-0 text-[11px] text-muted-foreground">{dateLabels.to}</span>
              <Input
                type="date"
                aria-label={dateLabels.to}
                value={filters.dateTo}
                onChange={(event) => onFilterChange("dateTo", event.target.value)}
                className={`h-9 min-w-0 px-2 ${FILTER_CONTROL_CLASS} ${DATE_PICKER_ICON_CLASS}`}
              />
            </div>
          </div>
        </div>

        {showColumnSelector && onToggleColumn ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className={`h-10 gap-2 px-3 ${FILTER_CONTROL_CLASS}`}>
                <Columns3 className="h-4 w-4" />
                Columnas
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className={`w-64 ${FILTER_MENU_CLASS}`}>
              <DropdownMenuLabel>Mostrar/Ocultar</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {LEAD_COLUMNS.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.key}
                  checked={visibleColumns.includes(column.key)}
                  onCheckedChange={() => onToggleColumn(column.key)}
                >
                  {column.label}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </div>
  );
}
