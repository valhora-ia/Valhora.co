import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";
import { PipelineHeader } from "./PipelineHeader";
import { PipelineSidebar } from "./PipelineSidebar";
import { FiltersBar } from "./FiltersBar";
import { TableView } from "./TableView";
import { KanbanView } from "./KanbanView";
import { ProjectKanbanView } from "./ProjectKanbanView";
import { CalendarView } from "./CalendarView";
import { TimelineView } from "./TimelineView";
import { FinanceView } from "./FinanceView";
import { CreateLeadDialog } from "./CreateLeadDialog";
import { DetailsDrawer, DrawerEntity } from "./DetailsDrawer";
import { PipelineDebugBoundary } from "./PipelineDebugBoundary";
import "./pipeline-date-input.css";
import "./pipeline-scroll-theme.css";
import { usePipelineData } from "../_hooks/usePipelineData";
import { usePipelineFilters } from "../_hooks/usePipelineFilters";
import { useViewPreference } from "../_hooks/useViewPreference";
import { isAllowedPipelineEmail } from "../_lib/security";
import {
  PipelineLead,
  PipelinePostDelivery,
  PipelineProject,
  PipelineTab,
  PipelineView,
} from "../_lib/types";
import { DEFAULT_LEAD_COLUMNS, LeadColumnKey } from "../_lib/lead-columns";

function LoadingState() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-[380px] w-full rounded-xl" />
    </div>
  );
}

function EmptyState({ onReset }: { onReset: () => void }) {
  return (
    <div className="rounded-xl border border-dashed border-border/70 bg-card/20 p-12 text-center">
      <p className="text-lg font-medium">No hay resultados para esta vista</p>
      <p className="mt-1 text-sm text-muted-foreground">
        Ajusta tus filtros o limpia la búsqueda para ver más registros.
      </p>
      <Button variant="outline" className="mt-4" onClick={onReset}>
        Limpiar filtros
      </Button>
    </div>
  );
}

export function PipelinePage() {
  const PIPELINE_DEBUG = false;
  const SIDEBAR_STORAGE_KEY = "pipeline:sidebar-collapsed";
  const navigate = useNavigate();
  const [tab, setTab] = useState<PipelineTab>("comercial");
  const [financeSection, setFinanceSection] = useState<"overview" | "expenses" | "collections" | "variables" | "logs">("overview");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [drawerEntity, setDrawerEntity] = useState<DrawerEntity>(null);
  const [visibleLeadColumns, setVisibleLeadColumns] = useState<LeadColumnKey[]>(DEFAULT_LEAD_COLUMNS);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") {
      return false;
    }

    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  });
  const [debugEvents, setDebugEvents] = useState<string[]>([]);
  const loadingStartRef = useRef<number | null>(null);
  const lastPipelineTabRef = useRef<Exclude<PipelineTab, "finance">>("comercial");
  const [loadingElapsedMs, setLoadingElapsedMs] = useState(0);
  const { toast } = useToast();

  const pushDebug = useCallback(
    (message: string) => {
      if (!PIPELINE_DEBUG) {
        return;
      }

      const at = new Date().toLocaleTimeString("es-CO", { hour12: false });
      setDebugEvents((current) => [`${at} ${message}`, ...current].slice(0, 10));
    },
    [PIPELINE_DEBUG],
  );

  const openLeadDrawer = useCallback(
    (lead: PipelineLead) => {
      pushDebug(`click lead ${lead.id}`);
      setDrawerEntity({ type: "lead", data: lead });
    },
    [pushDebug],
  );

  const openProjectDrawer = useCallback(
    (project: PipelineProject) => {
      pushDebug(`click project ${project.id}`);
      setDrawerEntity({ type: "project", data: project });
    },
    [pushDebug],
  );

  const openPostDrawer = useCallback(
    (row: PipelinePostDelivery) => {
      pushDebug(`click post ${row.id}`);
      setDrawerEntity({ type: "post_delivery", data: row });
    },
    [pushDebug],
  );

  const { filters, hasActiveFilters, setFilter, toggleEstado, resetFilters } = usePipelineFilters(tab);
  const { view, setView } = useViewPreference(tab);

  const {
    user,
    isLoading,
    error,
    allLeads,
    leads,
    projects,
    postDelivery,
    teamTasks,
    financeExpenses,
    archivedFinanceExpenses,
    financeReserves,
    archivedFinanceReserves,
    financeLogs,
    financeHosting,
    financeExchangeRateInfo,
    activeRows,
    kpis,
    financeSnapshot,
    filterOptions,
    createLead,
    updateLead,
    updateProject,
    updatePostDelivery,
    createTeamTask,
    updateTeamTask,
    deleteTeamTask,
    createFinanceExpense,
    updateFinanceExpense,
    deleteFinanceExpense,
    restoreFinanceExpense,
    createFinanceReserve,
    updateFinanceReserve,
    deleteFinanceReserve,
    restoreFinanceReserve,
    revertFinanceLog,
    deleteLead,
    deleteProject,
    deletePostDelivery,
    isMutating,
    refetchAll,
  } = usePipelineData(tab, filters);

  useEffect(() => {
    if (!isLoading) {
      loadingStartRef.current = null;
      setLoadingElapsedMs(0);
      return;
    }

    if (loadingStartRef.current === null) {
      loadingStartRef.current = Date.now();
    }

    const timer = window.setInterval(() => {
      if (loadingStartRef.current !== null) {
        setLoadingElapsedMs(Date.now() - loadingStartRef.current);
      }
    }, 300);

    return () => window.clearInterval(timer);
  }, [isLoading]);

  const isLoadingStuck = isLoading && loadingElapsedMs > 4500;

  useEffect(() => {
    if (tab !== "finance") {
      lastPipelineTabRef.current = tab;
    }
  }, [tab]);

  const canRenderView = useMemo(() => {
    if (tab === "comercial") {
      return ["tabla", "kanban", "calendario"].includes(view);
    }

    if (tab === "proyectos") {
      return ["tabla", "kanban", "timeline", "calendario"].includes(view);
    }

    if (tab === "post-entrega") {
      return ["tabla", "calendario"].includes(view);
    }

    return ["panel"].includes(view);
  }, [tab, view]);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    let active = true;

    const verifyAndMaybeRedirect = async () => {
      if (error) {
        return;
      }

      if (user) {
        if (!isAllowedPipelineEmail(user.email)) {
          await supabase.auth.signOut();
          if (active) {
            navigate("/login", { replace: true });
          }
        }
        return;
      }

      const { data } = await supabase.auth.getSession();
      const sessionUser = data.session?.user ?? null;

      if (!active) {
        return;
      }

      if (!sessionUser || !isAllowedPipelineEmail(sessionUser.email)) {
        navigate("/login", { replace: true });
      }
    };

    void verifyAndMaybeRedirect();

    return () => {
      active = false;
    };
  }, [error, isLoading, navigate, user]);

  useEffect(() => {
    if (!PIPELINE_DEBUG) {
      return;
    }

    if (drawerEntity) {
      pushDebug(`drawer open ${drawerEntity.type}:${drawerEntity.data.id}`);
    }
  }, [PIPELINE_DEBUG, drawerEntity, pushDebug]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarCollapsed ? "1" : "0");
  }, [sidebarCollapsed]);

  const renderView = (selectedView: PipelineView) => {
    if (tab === "finance") {
      return (
        <FinanceView
          leads={leads}
          projects={projects}
          expenses={financeExpenses}
          archivedExpenses={archivedFinanceExpenses}
          reserves={financeReserves}
          archivedReserves={archivedFinanceReserves}
          logs={financeLogs}
          hosting={financeHosting}
          exchangeRateInfo={financeExchangeRateInfo}
          financeSnapshot={financeSnapshot}
          section={financeSection}
          isSubmitting={isMutating}
          onCreateExpense={createFinanceExpense}
          onUpdateExpense={updateFinanceExpense}
          onDeleteExpense={deleteFinanceExpense}
          onRestoreExpense={restoreFinanceExpense}
          onCreateReserve={createFinanceReserve}
          onUpdateReserve={updateFinanceReserve}
          onDeleteReserve={deleteFinanceReserve}
          onRestoreReserve={restoreFinanceReserve}
          onRevertLog={revertFinanceLog}
        />
      );
    }

    if (selectedView === "tabla") {
      return (
        <TableView
          tab={tab}
          leads={leads}
          projects={projects}
          postDelivery={postDelivery}
          visibleLeadColumns={visibleLeadColumns}
          onOpenLead={openLeadDrawer}
          onOpenProject={openProjectDrawer}
          onOpenPostDelivery={openPostDrawer}
        />
      );
    }

    if (selectedView === "kanban" && tab === "comercial") {
      return (
        <KanbanView
          leads={leads}
          onOpenLead={openLeadDrawer}
          onMoveLead={async (lead, nextState) => {
            await updateLead(lead.id, {
              estado: nextState,
              probabilidad: nextState === "Cerrado Ganado" ? 100 : undefined,
            });
          }}
        />
      );
    }

    if (selectedView === "kanban" && tab === "proyectos") {
      return (
        <ProjectKanbanView
          projects={projects}
          onOpenProject={openProjectDrawer}
          onAssignProject={async (projectId, developer) => {
            await updateProject(projectId, {
              desarrolladorAsignado: developer,
            });
          }}
        />
      );
    }

    if (selectedView === "timeline" && tab === "proyectos") {
      return (
        <TimelineView
          projects={projects}
          tasks={teamTasks}
          onOpenProject={openProjectDrawer}
          onUpdateProjectDates={async (projectId, payload) => {
            await updateProject(projectId, {
              fechaInicio: payload.fechaInicio,
              fechaEntregaEstimada: payload.fechaEntregaEstimada,
            });
          }}
          onCreateTask={createTeamTask}
          onUpdateTask={updateTeamTask}
          onDeleteTask={deleteTeamTask}
        />
      );
    }

    return (
      <CalendarView
        tab={tab}
        leads={leads}
        projects={projects}
        postDelivery={postDelivery}
        onOpenLead={openLeadDrawer}
        onOpenProject={openProjectDrawer}
        onOpenPostDelivery={openPostDrawer}
      />
    );
  };

  if (!user && !isLoading) {
    return (
      <div className="section-container flex min-h-[60vh] items-center justify-center py-20">
        <div className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/60 px-4 py-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Redirigiendo al login...
        </div>
      </div>
    );
  }

  const toggleLeadColumn = (column: LeadColumnKey) => {
    setVisibleLeadColumns((current) => {
      if (current.includes(column)) {
        if (current.length === 1) {
          return current;
        }
        return current.filter((item) => item !== column);
      }

      return [...current, column];
    });
  };

  const hasTimelineRows = projects.length > 0 || teamTasks.length > 0;
  const shouldShowEmptyState =
    (!isLoading || isLoadingStuck) &&
    !error &&
    hasActiveFilters &&
    (tab === "proyectos" && view === "timeline" ? !hasTimelineRows : activeRows.length === 0);
  const pageBackgroundClass =
    tab === "finance"
      ? "min-h-screen bg-[radial-gradient(circle_at_50%_12%,rgba(30,215,96,0.14)_0%,transparent_34%),linear-gradient(180deg,#030404_0%,#060708_34%,#090b0b_68%,#030404_100%)]"
      : "min-h-screen bg-[radial-gradient(circle_at_20%_-8%,rgba(108,86,184,0.1)_0%,transparent_34%),radial-gradient(circle_at_84%_0%,rgba(66,102,182,0.08)_0%,transparent_30%),linear-gradient(180deg,#03051f_0%,#040726_42%,#03041b_100%)]";

  return (
    <div
      className={cn(
        pageBackgroundClass,
        "pipeline-shell",
        tab === "finance" ? "pipeline-shell--finance" : "pipeline-shell--pipeline",
      )}
    >
      <div className="flex min-h-screen">
        <PipelineSidebar
          tab={tab}
          onModuleChange={(module) => {
            if (module === "finance") {
              setTab("finance");
              return;
            }

            setTab(lastPipelineTabRef.current);
          }}
          collapsed={sidebarCollapsed}
        />

        <div className="min-w-0 flex-1">
          <PipelineHeader
            tab={tab}
            view={view}
            onViewChange={setView}
            onTabChange={setTab}
            kpis={kpis}
            financeSnapshot={financeSnapshot}
            financeSection={financeSection}
            onFinanceSectionChange={setFinanceSection}
            onCreateLead={() => setIsCreateOpen(true)}
            onToggleSidebar={() => setSidebarCollapsed((current) => !current)}
          />

          <main
            className={
              tab === "finance"
                ? "mx-auto w-full max-w-[1920px] space-y-3 px-3 pb-4 pt-0 sm:space-y-4 sm:px-4 lg:px-6 2xl:px-8"
                : "mx-auto w-full max-w-[1920px] space-y-3 px-3 py-4 sm:space-y-4 sm:px-4 lg:px-6 2xl:px-8"
            }
          >
        {tab !== "finance" ? (
          <FiltersBar
            tab={tab}
            filters={filters}
            options={filterOptions}
            hasActiveFilters={hasActiveFilters}
            showColumnSelector={tab === "comercial" && view === "tabla"}
            visibleColumns={visibleLeadColumns}
            onFilterChange={setFilter}
            onToggleColumn={toggleLeadColumn}
            onToggleEstado={toggleEstado}
            onReset={resetFilters}
          />
        ) : null}

        {isLoading && !isLoadingStuck ? <LoadingState /> : null}

        {isLoadingStuck && !error ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/60 bg-card/40 p-3 text-sm text-muted-foreground">
            <span>La carga esta tardando mas de lo esperado.</span>
            <Button variant="outline" size="sm" onClick={() => refetchAll()}>
              Reintentar carga
            </Button>
          </div>
        ) : null}

        {!isLoading && error ? (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <span>
              Ocurrió un error al cargar pipeline. {error instanceof Error ? error.message : "Intenta nuevamente."}
            </span>
            <Button variant="outline" size="sm" onClick={() => refetchAll()}>
              Reintentar
            </Button>
          </div>
        ) : null}

        {shouldShowEmptyState ? (
            <EmptyState onReset={resetFilters} />
        ) : (!isLoading || isLoadingStuck) && !error ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={`${tab}-${view}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
              >
                {renderView(canRenderView ? view : "tabla")}
              </motion.div>
            </AnimatePresence>
        ) : null}
          </main>
        </div>
      </div>

      <CreateLeadDialog
        open={isCreateOpen}
        onOpenChange={setIsCreateOpen}
        existingLeads={allLeads}
        onCreate={async (payload) => {
          try {
            await createLead(payload);
          } catch {
            toast({
              title: "No se pudo crear lead",
              description: "Valida los datos e intenta nuevamente.",
              variant: "destructive",
            });
          }
        }}
        isSubmitting={isMutating}
      />

      <PipelineDebugBoundary onError={(message) => pushDebug(`drawer crash ${message}`)}>
        <DetailsDrawer
          entity={drawerEntity}
          open={Boolean(drawerEntity)}
          onOpenChange={(next) => {
            if (!next) {
              pushDebug("drawer close request");
              setDrawerEntity(null);
            }
          }}
          onSaveLead={async (leadId, payload) => {
            await updateLead(leadId, payload);
          }}
          onSaveProject={async (projectId, payload) => {
            await updateProject(projectId, {
              cliente: payload.cliente,
              pais: payload.pais,
              desarrolladorAsignado: payload.desarrolladorAsignado,
              fechaInicio: payload.fechaInicio,
              fechaEntregaEstimada: payload.fechaEntregaEstimada,
              estadoProduccion: payload.estadoProduccion,
              abonoMonto: payload.abonoMonto,
              lovableUrl: payload.lovableUrl,
              githubUrl: payload.githubUrl,
            });
          }}
          onSavePostDelivery={async (postId, payload) => {
            await updatePostDelivery(postId, {
              cliente: payload.cliente,
              fechaEntrega: payload.fechaEntrega,
              fechaFollowUp: payload.fechaFollowUp,
              resultado: payload.resultado,
              ofrecioMantenimiento: payload.ofrecioMantenimiento,
              aceptoMantenimiento: payload.aceptoMantenimiento,
            });
          }}
          onDeleteLead={deleteLead}
          onDeleteProject={deleteProject}
          onDeletePostDelivery={deletePostDelivery}
          isSaving={isMutating}
        />
      </PipelineDebugBoundary>

      {PIPELINE_DEBUG ? (
        <div className="fixed bottom-4 left-4 z-[70] w-[min(92vw,440px)] rounded-xl border border-border/60 bg-background/95 p-3 text-xs shadow-lg backdrop-blur">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-medium">Depuración temporal edición</p>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => setDebugEvents([])}
            >
              Limpiar
            </Button>
          </div>
          <div className="pipeline-scrollbar max-h-40 space-y-1 overflow-auto text-muted-foreground">
            {debugEvents.length === 0 ? <p>Sin eventos.</p> : null}
            {debugEvents.map((entry, index) => (
              <p key={`${entry}-${index}`}>{entry}</p>
            ))}
          </div>
        </div>
      ) : null}

      {isMutating ? (
        <div className="fixed bottom-4 right-4 z-50 rounded-full border border-border/60 bg-background/90 px-3 py-2 text-xs text-muted-foreground shadow-lg backdrop-blur">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Guardando cambios...
          </span>
        </div>
      ) : null}
    </div>
  );
}









