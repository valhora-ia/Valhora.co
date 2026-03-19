import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CircleDollarSign,
  Handshake,
  ListTodo,
  Menu,
  Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "../_lib/format";
import { PipelineKpis, PipelineTab, TAB_LABELS, TAB_VIEWS } from "../_lib/types";
import { ProjectStageIcon } from "./ProjectStageBadge";
import { ViewSwitcher } from "./ViewSwitcher";

interface PipelineHeaderProps {
  tab: PipelineTab;
  view: "tabla" | "kanban" | "calendario" | "timeline";
  onViewChange: (view: "tabla" | "kanban" | "calendario" | "timeline") => void;
  kpis: PipelineKpis;
  onCreateLead: () => void;
  onToggleSidebar: () => void;
}

function totalCountLabelByTab(tab: PipelineTab): string {
  if (tab === "comercial") {
    return "Total leads";
  }

  if (tab === "proyectos") {
    return "Total proyectos";
  }

  return "Total follow ups";
}

function KpiCard({
  icon,
  label,
  value,
  valueClassName,
  helper,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  valueClassName?: string;
  helper?: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-valhora-light-purple/18 bg-[linear-gradient(145deg,rgba(12,18,54,0.9)_0%,rgba(8,14,43,0.94)_100%)] px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_20px_rgba(6,8,28,0.38)]">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-wide text-muted-foreground">
        {icon}
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1 flex items-baseline justify-between gap-2">
        <p className={`truncate text-2xl font-semibold leading-tight text-foreground ${valueClassName ?? ""}`}>{value}</p>
        {helper ? <div className="shrink-0">{helper}</div> : null}
      </div>
    </div>
  );
}

export function PipelineHeader({
  tab,
  view,
  onViewChange,
  kpis,
  onCreateLead,
  onToggleSidebar,
}: PipelineHeaderProps) {
  const previousOpportunitiesRef = useRef<number | null>(null);
  const [opportunitiesTrend, setOpportunitiesTrend] = useState<"up" | "down" | "same" | "initial">("initial");

  useEffect(() => {
    const previousValue = previousOpportunitiesRef.current;

    if (previousValue === null) {
      setOpportunitiesTrend("initial");
    } else if (kpis.totalOpportunities > previousValue) {
      setOpportunitiesTrend("up");
    } else if (kpis.totalOpportunities < previousValue) {
      setOpportunitiesTrend("down");
    } else {
      setOpportunitiesTrend("same");
    }

    previousOpportunitiesRef.current = kpis.totalOpportunities;
  }, [kpis.totalOpportunities]);

  const opportunitiesTrendNode =
    opportunitiesTrend === "up" ? (
      <span
        aria-label="Total oportunidades en aumento"
        title="Total oportunidades en aumento"
        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-emerald-300/35 bg-emerald-500/12 text-emerald-300"
      >
        <ArrowUpRight className="h-3.5 w-3.5" />
      </span>
    ) : opportunitiesTrend === "down" ? (
      <span
        aria-label="Total oportunidades en descenso"
        title="Total oportunidades en descenso"
        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-rose-300/35 bg-rose-500/12 text-rose-300"
      >
        <ArrowDownRight className="h-3.5 w-3.5" />
      </span>
    ) : null;

  return (
    <header className="sticky top-0 z-30 space-y-3 border-b border-valhora-light-purple/18 bg-[linear-gradient(180deg,rgba(4,8,34,0.96)_0%,rgba(5,9,38,0.94)_100%)] px-3 py-3 backdrop-blur sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={onToggleSidebar}
            aria-label="Mostrar u ocultar barra lateral"
            className="h-9 w-9 shrink-0 rounded-lg border-valhora-light-purple/25 bg-[#111845]/65 hover:bg-[#172058]/75"
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-michroma tracking-wide text-foreground sm:text-lg">
              Pipeline Comercial Valhora
            </h1>
            <p className="truncate text-xs text-muted-foreground">Sección activa: {TAB_LABELS[tab]}</p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
          <ViewSwitcher options={TAB_VIEWS[tab]} value={view} onChange={onViewChange} />
          {tab === "comercial" ? (
            <Button
              onClick={onCreateLead}
              className="h-9 gap-2 bg-[linear-gradient(135deg,rgba(153,117,219,0.8)_0%,rgba(91,112,199,0.76)_100%)] text-primary-foreground shadow-[0_6px_16px_rgba(90,98,172,0.3)] hover:brightness-105"
            >
              <Plus className="h-4 w-4" />
              Nuevo Lead
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={<ListTodo className="h-3.5 w-3.5" />}
          label={totalCountLabelByTab(tab)}
          value={kpis.totalCount}
        />
        <KpiCard
          icon={<CircleDollarSign className="h-3.5 w-3.5" />}
          label="Total oportunidades"
          value={formatCurrency(kpis.totalOpportunities)}
          valueClassName="text-emerald-400"
          helper={opportunitiesTrendNode}
        />
        <KpiCard
          icon={<Handshake className="h-3.5 w-3.5" />}
          label="Total ganado"
          value={formatCurrency(kpis.totalWon)}
          valueClassName="!text-emerald-400"
        />
        <KpiCard
          icon={<CircleDollarSign className="h-3.5 w-3.5" />}
          label="Pendiente cobro"
          value={formatCurrency(kpis.totalPendingCollection)}
          valueClassName="text-white"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {kpis.statusCounts.length === 0 ? (
          <Badge variant="outline" className="border-valhora-light-purple/30 bg-[#111947]/52">
            Sin estados
          </Badge>
        ) : (
          kpis.statusCounts.map((item) => (
            <Badge
              key={item.estado}
              variant="secondary"
              className="max-w-full gap-1 border border-valhora-light-purple/25 bg-[#111947]/52 pr-1.5 text-foreground"
            >
              {tab === "proyectos" ? (
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <ProjectStageIcon state={item.estado} className="shrink-0" />
                  <span className="max-w-[190px] truncate">{item.estado}</span>
                </span>
              ) : (
                <span className="max-w-[190px] truncate">{item.estado}</span>
              )}
              <span className="rounded-full bg-background/60 px-1.5 text-[10px]">{item.count}</span>
            </Badge>
          ))
        )}
      </div>
    </header>
  );
}
