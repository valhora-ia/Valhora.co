import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ClipboardList,
  CircleDollarSign,
  Handshake,
  HandCoins,
  Landmark,
  ListTodo,
  Menu,
  Plus,
  Receipt,
  ShieldCheck,
  WalletCards,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatCurrency } from "../_lib/format";
import { FinanceSnapshot, PipelineKpis, PipelineTab, PipelineView, TAB_LABELS, TAB_VIEWS } from "../_lib/types";
import { ProjectStageIcon } from "./ProjectStageBadge";
import { ViewSwitcher } from "./ViewSwitcher";

type FinanceSection = "overview" | "expenses" | "collections" | "variables" | "logs";

interface PipelineHeaderProps {
  tab: PipelineTab;
  view: PipelineView;
  onViewChange: (view: PipelineView) => void;
  onTabChange: (tab: PipelineTab) => void;
  kpis: PipelineKpis;
  financeSnapshot?: FinanceSnapshot;
  financeSection: FinanceSection;
  onFinanceSectionChange: (section: FinanceSection) => void;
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

  if (tab === "finance") {
    return "Alertas abiertas";
  }

  return "Total follow ups";
}

function KpiCard({
  icon,
  label,
  value,
  valueClassName,
  helper,
  tone = "default",
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  valueClassName?: string;
  helper?: ReactNode;
  tone?: "default" | "finance";
}) {
  const isFinance = tone === "finance";
  return (
    <div
      className={
        isFinance
          ? "min-w-0 rounded-xl border border-[#223128] bg-[linear-gradient(145deg,#111416_0%,#171b1e_54%,#101214_100%)] px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_10px_24px_rgba(0,0,0,0.3)]"
          : "min-w-0 rounded-xl border border-valhora-light-purple/18 bg-[linear-gradient(145deg,rgba(12,18,54,0.9)_0%,rgba(8,14,43,0.94)_100%)] px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_8px_20px_rgba(6,8,28,0.38)]"
      }
    >
      <div
        className={
          isFinance
            ? "flex items-center gap-2 text-[11px] uppercase tracking-wide text-white/48"
            : "flex items-center gap-2 text-[11px] uppercase tracking-wide text-muted-foreground"
        }
      >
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
  onTabChange,
  kpis,
  financeSnapshot,
  financeSection,
  onFinanceSectionChange,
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
        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#1ed760]/30 bg-[#111416] text-[#4ade80]"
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

  const isFinance = tab === "finance";
  const sectionTitle = isFinance ? "Valhora Finance" : "Pipeline Comercial Valhora";
  const statusCounts = isFinance ? (financeSnapshot?.statusCounts ?? []) : kpis.statusCounts;
  const pipelineTabs: Array<{ value: PipelineTab; label: string }> = [
    { value: "comercial", label: "Comercial" },
    { value: "proyectos", label: "Proyectos" },
    { value: "post-entrega", label: "Post-Entrega" },
  ];
  const financeTabs: Array<{ value: FinanceSection; label: string; icon: ReactNode }> = [
    { value: "overview", label: "Control", icon: <WalletCards className="h-3.5 w-3.5" /> },
    { value: "expenses", label: "Fijos", icon: <Receipt className="h-3.5 w-3.5" /> },
    { value: "collections", label: "Cobros", icon: <HandCoins className="h-3.5 w-3.5" /> },
    { value: "variables", label: "Variables", icon: <ShieldCheck className="h-3.5 w-3.5" /> },
    { value: "logs", label: "Logs", icon: <ClipboardList className="h-3.5 w-3.5" /> },
  ];

  return (
    <header
      className={
        isFinance
          ? "sticky top-0 z-30 space-y-3 bg-[#060708]/95 px-3 py-3 backdrop-blur sm:px-4"
          : "sticky top-0 z-30 space-y-3 border-b border-valhora-light-purple/18 bg-[linear-gradient(180deg,rgba(4,8,34,0.96)_0%,rgba(5,9,38,0.94)_100%)] px-3 py-3 backdrop-blur sm:px-4"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={onToggleSidebar}
            aria-label="Mostrar u ocultar barra lateral"
            className={
              isFinance
                ? "h-9 w-9 shrink-0 rounded-lg border-[#223128] bg-[#111416] hover:border-[#1ed760]/35 hover:bg-[#171b1d]"
                : "h-9 w-9 shrink-0 rounded-lg border-valhora-light-purple/25 bg-[#111845]/65 hover:bg-[#172058]/75"
            }
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-michroma tracking-wide text-foreground sm:text-lg">
              {sectionTitle}
            </h1>
            <p className={isFinance ? "truncate text-xs text-white/56" : "truncate text-xs text-muted-foreground"}>
              Sección activa: {TAB_LABELS[tab]}
            </p>
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
          {!isFinance ? (
            <ViewSwitcher options={TAB_VIEWS[tab]} value={view} tone="default" onChange={onViewChange} />
          ) : null}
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

      <div className="flex flex-wrap gap-2">
        {!isFinance
          ? pipelineTabs.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => onTabChange(item.value)}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm font-medium transition-all",
                  tab === item.value
                    ? "border-valhora-light-purple/40 bg-[linear-gradient(135deg,rgba(145,118,204,0.34)_0%,rgba(78,100,177,0.24)_100%)] text-foreground shadow-[0_6px_14px_rgba(80,88,158,0.18)]"
                    : "border-valhora-light-purple/18 bg-[#0e153f]/44 text-muted-foreground hover:border-valhora-light-purple/28 hover:text-foreground",
                )}
              >
                {item.label}
              </button>
            ))
          : financeTabs.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => onFinanceSectionChange(item.value)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all",
                  financeSection === item.value
                    ? "border-[#1ed760]/45 bg-[linear-gradient(135deg,rgba(30,215,96,0.22)_0%,rgba(14,18,16,0.98)_82%)] text-white shadow-[0_8px_18px_rgba(30,215,96,0.14)]"
                    : "border-[#223128] bg-[#121518] text-white/72 hover:border-[#1ed760]/30 hover:bg-[#171b1d] hover:text-white",
                )}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
      </div>

      {!isFinance ? (
        <>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <>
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
          </>
          </div>

          <div className="flex flex-wrap gap-2">
            {statusCounts.length === 0 ? (
              <Badge
                variant="outline"
                className="border-valhora-light-purple/30 bg-[#111947]/52"
              >
                Sin estados
              </Badge>
            ) : (
              statusCounts.map((item) => (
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
                  <span className="rounded-full bg-background/60 px-1.5 text-[10px]">
                    {item.count}
                  </span>
                </Badge>
              ))
            )}
          </div>
        </>
      ) : null}
    </header>
  );
}
