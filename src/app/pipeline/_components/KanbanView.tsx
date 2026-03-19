import { useMemo, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { CalendarClock, CheckCircle2, CircleDollarSign, GripVertical } from "lucide-react";
import { formatCurrency, formatRelativeDate } from "../_lib/format";
import { STATE_STYLES } from "../_lib/constants";
import { PIPELINE_STATES, PipelineLead, PipelineState } from "../_lib/types";
import { SellerBadge } from "./SellerBadge";

interface KanbanViewProps {
  leads: PipelineLead[];
  onMoveLead: (lead: PipelineLead, nextState: PipelineState) => Promise<void>;
  onOpenLead: (lead: PipelineLead) => void;
}

interface PendingMove {
  leadId: string;
  fromState: PipelineState;
  toState: PipelineState;
}

const KANBAN_SCROLLBAR =
  "overflow-x-auto pb-1 [scrollbar-width:thin] [scrollbar-color:#766bc4_#050A2E] [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-[#050A2E] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[linear-gradient(90deg,rgba(140,116,205,0.8),rgba(96,119,196,0.78))]";
const POPUP_SURFACE_CLASS =
  "border-valhora-light-purple/24 bg-[linear-gradient(150deg,rgba(10,16,50,0.97)_0%,rgba(8,13,39,0.98)_100%)] text-foreground shadow-[0_24px_56px_rgba(4,7,28,0.62),inset_0_1px_0_rgba(255,255,255,0.05)]";

export function KanbanView({ leads, onMoveLead, onOpenLead }: KanbanViewProps) {
  const [dragLeadId, setDragLeadId] = useState<string | null>(null);
  const [pendingMove, setPendingMove] = useState<PendingMove | null>(null);

  const grouped = useMemo(() => {
    return PIPELINE_STATES.map((state) => {
      const rows = leads.filter((lead) => lead.estado === state);
      const total = rows.reduce((sum, row) => sum + (row.ticketFinal ?? row.ticketEstimado ?? 0), 0);
      return {
        state,
        rows,
        total,
      };
    });
  }, [leads]);

  const onDrop = (nextState: PipelineState) => {
    if (!dragLeadId) {
      return;
    }

    const lead = leads.find((item) => item.id === dragLeadId);
    setDragLeadId(null);

    if (!lead || lead.estado === nextState) {
      return;
    }

    setPendingMove({
      leadId: lead.id,
      fromState: lead.estado,
      toState: nextState,
    });
  };

  const pendingLead = useMemo(() => {
    if (!pendingMove) {
      return null;
    }

    return leads.find((item) => item.id === pendingMove.leadId) ?? null;
  }, [pendingMove, leads]);

  const confirmMove = async () => {
    if (!pendingMove || !pendingLead) {
      setPendingMove(null);
      return;
    }

    const toState = pendingMove.toState;
    setPendingMove(null);
    await onMoveLead(pendingLead, toState);
  };

  return (
    <>
      <div className={KANBAN_SCROLLBAR}>
        <div className="flex min-w-max gap-3">
          {grouped.map((column) => (
            <section
              key={column.state}
              className="w-[300px] shrink-0 rounded-xl border border-valhora-light-purple/18 bg-[linear-gradient(145deg,rgba(11,17,49,0.84)_0%,rgba(8,13,39,0.92)_100%)] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => onDrop(column.state)}
              aria-label={`Columna ${column.state}`}
            >
              <div className="mb-3 flex items-start justify-between gap-2">
                <Badge variant="outline" className={`${STATE_STYLES[column.state]} max-w-[190px] whitespace-normal break-words`}>
                  {column.state}
                </Badge>
                <div className="text-right text-xs text-muted-foreground">
                  <p>{column.rows.length} WIP</p>
                  <p className="font-medium text-foreground">{formatCurrency(column.total)}</p>
                </div>
              </div>

              <div className="space-y-2">
                {column.rows.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border/70 p-3 text-xs text-muted-foreground">
                    Arrastra una oportunidad aquí.
                  </div>
                ) : (
                  column.rows.map((lead) => (
                    <article
                      key={lead.id}
                      draggable
                      onDragStart={() => setDragLeadId(lead.id)}
                      onDragEnd={() => setDragLeadId(null)}
                      onClick={() => onOpenLead(lead)}
                      className="group cursor-pointer rounded-lg border border-valhora-light-purple/18 bg-[linear-gradient(145deg,rgba(9,14,43,0.92)_0%,rgba(7,11,35,0.96)_100%)] p-3 transition hover:border-primary/35 hover:bg-background/70"
                      role="button"
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onOpenLead(lead);
                        }
                      }}
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <p className="min-w-0 break-words pr-1 text-sm font-medium leading-tight">{lead.nombreNegocio}</p>
                        <GripVertical className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                      </div>

                      <div className="space-y-1 text-xs text-muted-foreground">
                        <p className="flex items-center gap-1">
                          <CircleDollarSign className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{formatCurrency(lead.ticketFinal ?? lead.ticketEstimado)}</span>
                        </p>
                        {lead.vendedor ? (
                          <SellerBadge
                            name={lead.vendedor}
                            className="min-w-0 gap-1.5"
                            avatarClassName="h-5 w-5"
                            nameClassName="truncate text-[11px]"
                          />
                        ) : (
                          <p>Sin vendedor</p>
                        )}
                        <p className="flex items-center gap-1">
                          <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{formatRelativeDate(lead.fechasClave)}</span>
                        </p>
                        <p className="truncate">{lead.pais || "Sin país"}</p>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-end gap-1.5">
                        <Badge
                          variant={lead.pagoInicialRecibido ? "default" : "outline"}
                          className="gap-1 text-[11px]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {lead.ticketFinal !== null && (lead.saldoPendiente ?? 0) <= 0 && lead.montoPagado > 0
                            ? "Final OK"
                            : lead.pagoInicialRecibido
                              ? "Inicial OK"
                              : "Sin pago"}
                        </Badge>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          ))}
        </div>
      </div>

      <AlertDialog open={Boolean(pendingMove)} onOpenChange={(open) => !open && setPendingMove(null)}>
        <AlertDialogContent className={`max-w-xl ${POPUP_SURFACE_CLASS}`}>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar cambio de estado</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground/90">
              {pendingLead
                ? `Mover ${pendingLead.nombreNegocio} de "${pendingMove?.fromState}" a "${pendingMove?.toState}".`
                : "Confirma el movimiento para registrar el cambio en historial."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-valhora-light-purple/25 bg-[#111844]/72 hover:bg-[#1a2459]/78">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void confirmMove()}
              className="bg-[linear-gradient(135deg,rgba(159,122,227,0.8)_0%,rgba(95,116,201,0.78)_100%)] shadow-[0_8px_20px_rgba(85,95,172,0.32)] hover:brightness-105"
            >
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

