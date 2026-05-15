import {
  PipelineFilters,
  PipelineKpis,
  PipelineLead,
  PipelinePostDelivery,
  PipelineProject,
  PipelineTab,
} from "./types";

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function matchesSearch(values: Array<string | undefined | null>, query: string): boolean {
  const term = normalize(query.trim());
  if (!term) {
    return true;
  }

  return values.some((value) => normalize(value ?? "").includes(term));
}

function inDateRange(dateString: string | null | undefined, from: string, to: string): boolean {
  if (!from && !to) {
    return true;
  }

  if (!dateString) {
    return false;
  }

  const value = new Date(dateString).getTime();
  if (Number.isNaN(value)) {
    return false;
  }

  if (from) {
    const fromValue = new Date(from).getTime();
    if (!Number.isNaN(fromValue) && value < fromValue) {
      return false;
    }
  }

  if (to) {
    const toValue = new Date(to).getTime();
    if (!Number.isNaN(toValue) && value > toValue) {
      return false;
    }
  }

  return true;
}

function compareByDirection<T extends number | string>(a: T, b: T, direction: "asc" | "desc"): number {
  if (a === b) {
    return 0;
  }

  if (a > b) {
    return direction === "asc" ? 1 : -1;
  }

  return direction === "asc" ? -1 : 1;
}

function dateSortValue(dateString: string | null | undefined): number {
  if (!dateString) {
    return 0;
  }

  const value = new Date(dateString).getTime();
  return Number.isNaN(value) ? 0 : value;
}

const PROJECT_VISIBLE_LEAD_STATES = new Set(["MVP", "Cerrado Ganado"]);

function compareNearestDateFirst(
  aDate: string | null | undefined,
  bDate: string | null | undefined,
): number {
  const aValue = dateSortValue(aDate);
  const bValue = dateSortValue(bDate);
  const aHasDate = aValue > 0;
  const bHasDate = bValue > 0;

  if (!aHasDate && !bHasDate) {
    return 0;
  }

  if (!aHasDate) {
    return 1;
  }

  if (!bHasDate) {
    return -1;
  }

  return aValue - bValue;
}

export function filterLeads(
  leads: PipelineLead[],
  filters: PipelineFilters,
): PipelineLead[] {
  const filtered = leads.filter((lead) => {
    if (
      !matchesSearch(
        [lead.nombreNegocio, lead.contacto, lead.email, lead.instagram, lead.vendedor, lead.pais, lead.ciudad],
        filters.search,
      )
    ) {
      return false;
    }

    if (filters.vendedor !== "all" && lead.vendedor !== filters.vendedor) {
      return false;
    }

    if (filters.fuenteLead !== "all" && lead.fuenteLead !== filters.fuenteLead) {
      return false;
    }

    if (filters.estados.length > 0 && !filters.estados.includes(lead.estado)) {
      return false;
    }

    if (!inDateRange(lead.fechasClave, filters.dateFrom, filters.dateTo)) {
      return false;
    }

    return true;
  });

  return filtered.sort((a, b) => {
    switch (filters.orderBy) {
      case "ticket_estimado":
        return compareByDirection(a.ticketEstimado ?? 0, b.ticketEstimado ?? 0, filters.orderDirection);
      case "ticket_final":
        return compareByDirection(a.ticketFinal ?? 0, b.ticketFinal ?? 0, filters.orderDirection);
      case "fechas_clave":
        return compareByDirection(
          dateSortValue(a.fechasClave),
          dateSortValue(b.fechasClave),
          filters.orderDirection,
        );
      case "probabilidad":
        return compareByDirection(a.probabilidad, b.probabilidad, filters.orderDirection);
      case "updated_at":
      default:
        return compareByDirection(
          dateSortValue(a.updatedAt),
          dateSortValue(b.updatedAt),
          filters.orderDirection,
        );
    }
  });
}

export function filterProjects(
  projects: PipelineProject[],
  filters: PipelineFilters,
): PipelineProject[] {
  const filtered = projects
    .filter((project) => PROJECT_VISIBLE_LEAD_STATES.has(String(project.leadEstado ?? "")))
    .filter((project) => {
      if (!matchesSearch([project.cliente, project.desarrolladorAsignado, project.pais], filters.search)) {
        return false;
      }

      if (filters.vendedor !== "all" && project.desarrolladorAsignado !== filters.vendedor) {
        return false;
      }

      if (filters.estados.length > 0 && !filters.estados.includes(project.estadoProduccion)) {
        return false;
      }

      if (!inDateRange(project.fechaEntregaEstimada, filters.dateFrom, filters.dateTo)) {
        return false;
      }

      return true;
    });

  return filtered.sort((a, b) => {
    switch (filters.orderBy) {
      case "updated_at":
        return compareByDirection(
          dateSortValue(a.updatedAt),
          dateSortValue(b.updatedAt),
          filters.orderDirection,
        );
      case "fecha_entrega_estimada":
      default:
        return compareNearestDateFirst(a.fechaEntregaEstimada, b.fechaEntregaEstimada);
    }
  });
}

export function filterPostDelivery(
  postRows: PipelinePostDelivery[],
  filters: PipelineFilters,
): PipelinePostDelivery[] {
  const filtered = postRows.filter((row) => {
    const rowStatus = row.aceptoMantenimiento ? "Aceptó Mantenimiento" : "Pendiente";

    if (!matchesSearch([row.cliente, row.resultado], filters.search)) {
      return false;
    }

    if (filters.estados.length > 0 && !filters.estados.includes(rowStatus)) {
      return false;
    }

    if (!inDateRange(row.fechaFollowUp, filters.dateFrom, filters.dateTo)) {
      return false;
    }

    return true;
  });

  return filtered.sort((a, b) => {
    switch (filters.orderBy) {
      case "updated_at":
        return compareByDirection(
          dateSortValue(a.updatedAt),
          dateSortValue(b.updatedAt),
          filters.orderDirection,
        );
      case "fecha_follow_up":
      default:
        return compareByDirection(
          dateSortValue(a.fechaFollowUp),
          dateSortValue(b.fechaFollowUp),
          filters.orderDirection,
        );
    }
  });
}

export function computeKpis(
  tab: PipelineTab,
  leads: PipelineLead[],
  projects: PipelineProject[],
  postRows: PipelinePostDelivery[],
): PipelineKpis {
  if (tab === "comercial") {
    const totalOpportunities = leads.reduce((acc, lead) => acc + (lead.ticketEstimado ?? 0), 0);
    const wonLeads = leads.filter((lead) => lead.estado === "Cerrado Ganado");
    const totalWon = wonLeads.reduce((acc, lead) => acc + (lead.montoPagado ?? 0), 0);
    const totalPendingCollection = wonLeads.reduce((acc, lead) => {
      const saldo = lead.saldoPendiente ?? 0;
      return acc + (saldo > 0 ? saldo : 0);
    }, 0);

    const statusMap = new Map<string, number>();
    for (const lead of leads) {
      statusMap.set(lead.estado, (statusMap.get(lead.estado) ?? 0) + 1);
    }

    return {
      totalCount: leads.length,
      totalOpportunities,
      totalWon,
      totalPendingCollection,
      statusCounts: Array.from(statusMap.entries()).map(([estado, count]) => ({ estado, count })),
    };
  }

  if (tab === "proyectos") {
    const totalWon = projects.reduce((acc, project) => acc + (project.pagoFinalRecibido ? 1 : 0), 0);
    const statusMap = new Map<string, number>();
    for (const project of projects) {
      statusMap.set(project.estadoProduccion, (statusMap.get(project.estadoProduccion) ?? 0) + 1);
    }

    return {
      totalCount: projects.length,
      totalOpportunities: projects.length,
      totalWon,
      totalPendingCollection: projects.filter((project) => !project.pagoFinalRecibido).length,
      statusCounts: Array.from(statusMap.entries()).map(([estado, count]) => ({ estado, count })),
    };
  }

  if (tab === "finance") {
    return {
      totalCount: 0,
      totalOpportunities: 0,
      totalWon: 0,
      totalPendingCollection: 0,
      statusCounts: [],
    };
  }

  const statusMap = new Map<string, number>();
  for (const row of postRows) {
    statusMap.set(row.aceptoMantenimiento ? "Aceptó Mantenimiento" : "Pendiente", (statusMap.get(row.aceptoMantenimiento ? "Aceptó Mantenimiento" : "Pendiente") ?? 0) + 1);
  }

  return {
    totalCount: postRows.length,
    totalOpportunities: postRows.length,
    totalWon: postRows.filter((row) => row.aceptoMantenimiento).length,
    totalPendingCollection: postRows.filter((row) => !row.aceptoMantenimiento).length,
    statusCounts: Array.from(statusMap.entries()).map(([estado, count]) => ({ estado, count })),
  };
}

