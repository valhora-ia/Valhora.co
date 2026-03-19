import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  bulkUpdateLeads,
  createLead,
  deletePipelineDemoData,
  deleteLead,
  deletePostDelivery,
  deleteProject,
  fetchPipelineLeads,
  fetchPipelinePostDelivery,
  fetchPipelineProjects,
  getCurrentUser,
  seedPipelineDemoData,
  updateLead,
  updatePostDelivery,
  updateProject,
} from "../_server/actions";
import { computeKpis, filterLeads, filterPostDelivery, filterProjects } from "../_lib/filters";
import {
  BulkLeadPayload,
  LeadInsertInput,
  LeadUpdateInput,
  PipelineFilters,
  PipelineLead,
  PipelinePostDelivery,
  PipelineProject,
  PipelineTab,
  PostDeliveryUpdateInput,
  ProjectUpdateInput,
} from "../_lib/types";

const LEADS_KEY = ["pipeline", "leads"] as const;
const PROJECTS_KEY = ["pipeline", "projects"] as const;
const POST_KEY = ["pipeline", "post-delivery"] as const;

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
}

function patchLead(current: PipelineLead, patch: LeadUpdateInput): PipelineLead {
  const hasOwn = (key: keyof LeadUpdateInput) => Object.prototype.hasOwnProperty.call(patch, key);
  const nextMontoPagado =
    hasOwn("montoPagado")
      ? Math.max(0, patch.montoPagado ?? 0)
      : current.montoPagado;

  const nextTicketEstimado = hasOwn("ticketEstimado")
    ? (patch.ticketEstimado ?? null)
    : current.ticketEstimado;
  const nextTicketFinal = hasOwn("ticketFinal") ? (patch.ticketFinal ?? null) : current.ticketFinal;

  const next: PipelineLead = {
    ...current,
    nombreNegocio: hasOwn("nombreNegocio") ? (patch.nombreNegocio ?? current.nombreNegocio) : current.nombreNegocio,
    contacto: hasOwn("contacto") ? (patch.contacto ?? "") : current.contacto,
    telefono: hasOwn("telefono") ? (patch.telefono ?? "") : current.telefono,
    email: hasOwn("email") ? (patch.email ?? "") : current.email,
    instagram: hasOwn("instagram") ? (patch.instagram ?? "") : current.instagram,
    ciudad: hasOwn("ciudad") ? (patch.ciudad ?? "") : current.ciudad,
    pais: hasOwn("pais") ? (patch.pais ?? "") : current.pais,
    vendedor: hasOwn("vendedor") ? (patch.vendedor ?? "") : current.vendedor,
    fuenteLead: hasOwn("fuenteLead") ? (patch.fuenteLead ?? "") : current.fuenteLead,
    ticketEstimado: nextTicketEstimado,
    ticketFinal: nextTicketFinal,
    metodoPago: hasOwn("metodoPago") ? (patch.metodoPago ?? "") : current.metodoPago,
    pagoInicialRecibido: nextMontoPagado > 0,
    montoPagado: nextMontoPagado,
    fechasClave: hasOwn("fechasClave") ? (patch.fechasClave ?? null) : current.fechasClave,
    ultimoContacto: hasOwn("ultimoContacto") ? (patch.ultimoContacto ?? null) : current.ultimoContacto,
    proximaAccion: hasOwn("proximaAccion") ? (patch.proximaAccion ?? null) : current.proximaAccion,
    prioridad: hasOwn("prioridad") ? (patch.prioridad ?? current.prioridad) : current.prioridad,
    probabilidad: hasOwn("probabilidad") ? (patch.probabilidad ?? current.probabilidad) : current.probabilidad,
    estado: hasOwn("estado") ? (patch.estado ?? current.estado) : current.estado,
    notes: hasOwn("notes") ? (patch.notes ?? "") : current.notes,
    updatedAt: new Date().toISOString(),
  };

  if (typeof next.ticketFinal === "number" && next.ticketFinal > 0) {
    next.ticketEstimado = null;
  } else if (typeof next.ticketEstimado === "number" && next.ticketEstimado > 0) {
    next.ticketFinal = null;
  }

  if (next.estado === "Cerrado Ganado") {
    next.probabilidad = 100;
  }

  if (next.estado === "Cerrado Perdido") {
    next.ticketEstimado = 0;
    next.ticketFinal = null;
  }

  next.saldoPendiente =
    next.ticketFinal === null ? null : Math.max((next.ticketFinal ?? 0) - (next.montoPagado ?? 0), 0);

  return next;
}

function patchProject(current: PipelineProject, patch: ProjectUpdateInput): PipelineProject {
  const abonoMonto = patch.abonoMonto && patch.abonoMonto > 0 ? patch.abonoMonto : 0;
  const leadMontoActual = current.leadMontoPagado ?? 0;
  const leadTicketFinal = current.leadTicketFinal ?? null;
  const leadMontoPagado = abonoMonto > 0 ? leadMontoActual + abonoMonto : leadMontoActual;
  const leadSaldoPendiente =
    typeof leadTicketFinal === "number" && leadTicketFinal > 0
      ? Math.max(leadTicketFinal - leadMontoPagado, 0)
      : current.leadSaldoPendiente ?? null;
  const pagoFinalRecibido =
    typeof leadTicketFinal === "number" && leadTicketFinal > 0
      ? leadMontoPagado >= leadTicketFinal
      : current.pagoFinalRecibido;

  return {
    ...current,
    cliente: patch.cliente ?? current.cliente,
    pais: patch.pais ?? current.pais,
    desarrolladorAsignado: patch.desarrolladorAsignado ?? current.desarrolladorAsignado,
    fechaInicio: patch.fechaInicio ?? current.fechaInicio,
    fechaEntregaEstimada: patch.fechaEntregaEstimada ?? current.fechaEntregaEstimada,
    estadoProduccion: patch.estadoProduccion ?? current.estadoProduccion,
    lovableUrl: patch.lovableUrl ?? current.lovableUrl,
    githubUrl: patch.githubUrl ?? current.githubUrl,
    pagoFinalRecibido,
    leadTicketFinal,
    leadMontoPagado,
    leadSaldoPendiente,
    updatedAt: new Date().toISOString(),
  };
}

function patchPostDelivery(
  current: PipelinePostDelivery,
  patch: PostDeliveryUpdateInput,
): PipelinePostDelivery {
  return {
    ...current,
    cliente: patch.cliente ?? current.cliente,
    fechaEntrega: patch.fechaEntrega ?? current.fechaEntrega,
    fechaFollowUp: patch.fechaFollowUp ?? current.fechaFollowUp,
    resultado: patch.resultado ?? current.resultado,
    ofrecioMantenimiento: patch.ofrecioMantenimiento ?? current.ofrecioMantenimiento,
    aceptoMantenimiento: patch.aceptoMantenimiento ?? current.aceptoMantenimiento,
    updatedAt: new Date().toISOString(),
  };
}

function applyBulkLeadPatch(current: PipelineLead, payload: BulkLeadPayload): PipelineLead {
  if (!payload.leadIds.includes(current.id)) {
    return current;
  }

  const next = { ...current };

  if (payload.action === "change_state" && payload.estado) {
    next.estado = payload.estado;
    if (payload.estado === "Cerrado Ganado") {
      next.probabilidad = 100;
    }
    if (payload.estado === "Cerrado Perdido") {
      next.ticketEstimado = 0;
      next.ticketFinal = null;
      next.saldoPendiente = null;
    }
  }

  if (payload.action === "assign_seller" && payload.vendedor !== undefined) {
    next.vendedor = payload.vendedor;
  }

  if (payload.action === "set_next_action") {
    if (payload.proximaAccion) {
      next.proximaAccion = payload.proximaAccion;
    }
    if (payload.fechasClave !== undefined) {
      next.fechasClave = payload.fechasClave;
    }
  }

  if (payload.action === "mark_initial_payment" && payload.pagoInicialRecibido !== undefined) {
    next.pagoInicialRecibido = payload.pagoInicialRecibido;
  }

  next.updatedAt = new Date().toISOString();
  return next;
}

export function usePipelineData(
  tab: PipelineTab,
  filters: PipelineFilters,
) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const userQuery = useQuery({
    queryKey: ["pipeline", "auth-user"],
    queryFn: getCurrentUser,
    staleTime: 1000 * 60 * 10,
    retry: 1,
    refetchOnWindowFocus: false,
    refetchOnReconnect: true,
  });

  const leadsQuery = useQuery({
    queryKey: LEADS_KEY,
    queryFn: fetchPipelineLeads,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 5,
  });

  const projectsQuery = useQuery({
    queryKey: PROJECTS_KEY,
    queryFn: fetchPipelineProjects,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 5,
  });

  const postDeliveryQuery = useQuery({
    queryKey: POST_KEY,
    queryFn: fetchPipelinePostDelivery,
    enabled: Boolean(userQuery.data),
    staleTime: 1000 * 60 * 5,
  });

  const userId = userQuery.data?.id;

  const leads = useMemo(
    () => filterLeads(leadsQuery.data ?? [], filters),
    [leadsQuery.data, filters],
  );
  const allLeads = useMemo(() => leadsQuery.data ?? [], [leadsQuery.data]);

  const projects = useMemo(
    () => filterProjects(projectsQuery.data ?? [], filters),
    [projectsQuery.data, filters],
  );

  const postDelivery = useMemo(
    () => filterPostDelivery(postDeliveryQuery.data ?? [], filters),
    [postDeliveryQuery.data, filters],
  );

  const filteredKpis = useMemo(
    () => computeKpis(tab, leads, projects, postDelivery),
    [tab, leads, projects, postDelivery],
  );

  const globalCommercialMoneyKpis = useMemo(() => {
    const globalLeads = leadsQuery.data ?? [];
    const wonLeads = globalLeads.filter((lead) => lead.estado === "Cerrado Ganado");

    return {
      totalOpportunities: globalLeads.reduce((acc, lead) => acc + (lead.ticketEstimado ?? 0), 0),
      totalWon: wonLeads.reduce((acc, lead) => acc + (lead.montoPagado ?? 0), 0),
      totalPendingCollection: wonLeads.reduce((acc, lead) => {
        const saldo = lead.saldoPendiente ?? 0;
        return acc + (saldo > 0 ? saldo : 0);
      }, 0),
    };
  }, [leadsQuery.data]);

  const kpis = useMemo(
    () => ({
      ...filteredKpis,
      totalOpportunities: globalCommercialMoneyKpis.totalOpportunities,
      totalWon: globalCommercialMoneyKpis.totalWon,
      totalPendingCollection: globalCommercialMoneyKpis.totalPendingCollection,
    }),
    [filteredKpis, globalCommercialMoneyKpis],
  );

  const createLeadMutation = useMutation({
    mutationFn: createLead,
    onSuccess: (created) => {
      queryClient.setQueryData<PipelineLead[]>(LEADS_KEY, (current = []) => [created, ...current]);
      toast({ title: "Lead creado", description: "El registro se guardó correctamente." });
    },
    onError: (error) => {
      toast({
        title: "Error al crear lead",
        description: getErrorMessage(error, "Revisa la sesión y los datos ingresados."),
        variant: "destructive",
      });
    },
  });

  const seedDemoMutation = useMutation({
    mutationFn: seedPipelineDemoData,
    onSuccess: (summary) => {
      toast({
        title: "Datos demo cargados",
        description: `${summary.leads} leads, ${summary.projects} proyectos y ${summary.postDelivery} registros post-entrega.`,
      });
      queryClient.invalidateQueries({ queryKey: LEADS_KEY });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
    },
    onError: (error) => {
      toast({
        title: "No se pudo cargar la demo",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const deleteDemoMutation = useMutation({
    mutationFn: deletePipelineDemoData,
    onSuccess: (summary) => {
      if (summary.leads === 0 && summary.projects === 0 && summary.postDelivery === 0) {
        toast({
          title: "No hay datos demo",
          description: "No se encontraron registros demo para eliminar.",
        });
      } else {
        toast({
          title: "Datos demo eliminados",
          description: `${summary.leads} leads, ${summary.projects} proyectos y ${summary.postDelivery} registros post-entrega eliminados.`,
        });
      }

      queryClient.invalidateQueries({ queryKey: LEADS_KEY });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
    },
    onError: (error) => {
      toast({
        title: "No se pudo borrar la demo",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
  });

  const updateLeadMutation = useMutation({
    mutationFn: ({ leadId, input }: { leadId: string; input: LeadUpdateInput }) => updateLead(leadId, input),
    onMutate: async ({ leadId, input }) => {
      await queryClient.cancelQueries({ queryKey: LEADS_KEY });
      const previous = queryClient.getQueryData<PipelineLead[]>(LEADS_KEY);

      queryClient.setQueryData<PipelineLead[]>(LEADS_KEY, (current = []) =>
        current.map((lead) => (lead.id === leadId ? patchLead(lead, input) : lead)),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(LEADS_KEY, context.previous);
      }

      toast({
        title: "No se pudo actualizar",
        description: getErrorMessage(error, "Se revirtieron los cambios."),
        variant: "destructive",
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<PipelineLead[]>(LEADS_KEY, (current = []) =>
        current.map((lead) => (lead.id === updated.id ? updated : lead)),
      );
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
    },
  });

  const bulkLeadMutation = useMutation({
    mutationFn: bulkUpdateLeads,
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: LEADS_KEY });
      const previous = queryClient.getQueryData<PipelineLead[]>(LEADS_KEY);
      queryClient.setQueryData<PipelineLead[]>(LEADS_KEY, (current = []) =>
        current.map((lead) => applyBulkLeadPatch(lead, payload)),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(LEADS_KEY, context.previous);
      }

      toast({
        title: "Actualización masiva falló",
        description: getErrorMessage(error, "Se revirtieron los cambios."),
        variant: "destructive",
      });
    },
    onSuccess: (count) => {
      toast({ title: "Actualización masiva completada", description: `${count} leads actualizados.` });
      queryClient.invalidateQueries({ queryKey: LEADS_KEY });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: ({ projectId, input }: { projectId: string; input: ProjectUpdateInput }) =>
      updateProject(projectId, input),
    onMutate: async ({ projectId, input }) => {
      await queryClient.cancelQueries({ queryKey: PROJECTS_KEY });
      const previous = queryClient.getQueryData<PipelineProject[]>(PROJECTS_KEY);

      queryClient.setQueryData<PipelineProject[]>(PROJECTS_KEY, (current = []) =>
        current.map((project) => (project.id === projectId ? patchProject(project, input) : project)),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROJECTS_KEY, context.previous);
      }

      toast({
        title: "No se pudo actualizar proyecto",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<PipelineProject[]>(PROJECTS_KEY, (current = []) =>
        current.map((project) => (project.id === updated.id ? updated : project)),
      );
      queryClient.invalidateQueries({ queryKey: LEADS_KEY });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
    },
  });

  const updatePostDeliveryMutation = useMutation({
    mutationFn: ({ postDeliveryId, input }: { postDeliveryId: string; input: PostDeliveryUpdateInput }) =>
      updatePostDelivery(postDeliveryId, input),
    onMutate: async ({ postDeliveryId, input }) => {
      await queryClient.cancelQueries({ queryKey: POST_KEY });
      const previous = queryClient.getQueryData<PipelinePostDelivery[]>(POST_KEY);

      queryClient.setQueryData<PipelinePostDelivery[]>(POST_KEY, (current = []) =>
        current.map((row) => (row.id === postDeliveryId ? patchPostDelivery(row, input) : row)),
      );

      return { previous };
    },
    onError: (error, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(POST_KEY, context.previous);
      }

      toast({
        title: "No se pudo actualizar post-entrega",
        description: getErrorMessage(error, "Intenta nuevamente."),
        variant: "destructive",
      });
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<PipelinePostDelivery[]>(POST_KEY, (current = []) =>
        current.map((row) => (row.id === updated.id ? updated : row)),
      );
    },
  });

  const deleteLeadMutation = useMutation({
    mutationFn: (leadId: string) => deleteLead(leadId),
    onMutate: async (leadId) => {
      await queryClient.cancelQueries({ queryKey: LEADS_KEY });
      const previous = queryClient.getQueryData<PipelineLead[]>(LEADS_KEY);

      queryClient.setQueryData<PipelineLead[]>(
        LEADS_KEY,
        (current = []) => current.filter((lead) => lead.id !== leadId),
      );

      return { previous };
    },
    onError: (_, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(LEADS_KEY, context.previous);
      }

      toast({
        title: "No se pudo eliminar lead",
        description: "Se revirtieron los cambios.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      toast({ title: "Lead eliminado" });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: (projectId: string) => deleteProject(projectId),
    onMutate: async (projectId) => {
      await queryClient.cancelQueries({ queryKey: PROJECTS_KEY });
      const previous = queryClient.getQueryData<PipelineProject[]>(PROJECTS_KEY);

      queryClient.setQueryData<PipelineProject[]>(
        PROJECTS_KEY,
        (current = []) => current.filter((project) => project.id !== projectId),
      );

      return { previous };
    },
    onError: (_, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PROJECTS_KEY, context.previous);
      }

      toast({
        title: "No se pudo eliminar proyecto",
        description: "Se revirtieron los cambios.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      toast({ title: "Proyecto eliminado" });
    },
  });

  const deletePostDeliveryMutation = useMutation({
    mutationFn: (postDeliveryId: string) => deletePostDelivery(postDeliveryId),
    onMutate: async (postDeliveryId) => {
      await queryClient.cancelQueries({ queryKey: POST_KEY });
      const previous = queryClient.getQueryData<PipelinePostDelivery[]>(POST_KEY);

      queryClient.setQueryData<PipelinePostDelivery[]>(
        POST_KEY,
        (current = []) => current.filter((row) => row.id !== postDeliveryId),
      );

      return { previous };
    },
    onError: (_, __, context) => {
      if (context?.previous) {
        queryClient.setQueryData(POST_KEY, context.previous);
      }

      toast({
        title: "No se pudo eliminar registro post-entrega",
        description: "Se revirtieron los cambios.",
        variant: "destructive",
      });
    },
    onSuccess: () => {
      toast({ title: "Registro post-entrega eliminado" });
    },
  });

  const isLoading =
    userQuery.isLoading || leadsQuery.isLoading || projectsQuery.isLoading || postDeliveryQuery.isLoading;

  const isRefetching =
    leadsQuery.isFetching || projectsQuery.isFetching || postDeliveryQuery.isFetching || userQuery.isFetching;

  const error = userQuery.error || leadsQuery.error || projectsQuery.error || postDeliveryQuery.error;

  const activeRows = tab === "comercial" ? leads : tab === "proyectos" ? projects : postDelivery;

  const filterOptions = useMemo(() => {
    const leadRows = leadsQuery.data ?? [];
    const projectRows = projectsQuery.data ?? [];

    const vendedores = new Set<string>();
    const fuentes = new Set<string>();

    for (const lead of leadRows) {
      if (lead.vendedor) vendedores.add(lead.vendedor);
      if (lead.fuenteLead) fuentes.add(lead.fuenteLead);
    }

    for (const project of projectRows) {
      if (project.desarrolladorAsignado) vendedores.add(project.desarrolladorAsignado);
    }

    return {
      vendedores: Array.from(vendedores).sort((a, b) => a.localeCompare(b)),
      fuentes: Array.from(fuentes).sort((a, b) => a.localeCompare(b)),
    };
  }, [leadsQuery.data, projectsQuery.data]);

  return {
    user: userQuery.data,
    userId,
    isLoading,
    isRefetching,
    error,
    allLeads,
    leads,
    projects,
    postDelivery,
    activeRows,
    kpis,
    filterOptions,
    createLead: (input: LeadInsertInput) => createLeadMutation.mutateAsync(input),
    seedDemoData: () => seedDemoMutation.mutateAsync(),
    deleteDemoData: () => deleteDemoMutation.mutateAsync(),
    updateLead: (leadId: string, input: LeadUpdateInput) =>
      updateLeadMutation.mutateAsync({ leadId, input }),
    bulkUpdateLeads: (payload: BulkLeadPayload) => bulkLeadMutation.mutateAsync(payload),
    updateProject: (projectId: string, input: ProjectUpdateInput) =>
      updateProjectMutation.mutateAsync({ projectId, input }),
    updatePostDelivery: (postDeliveryId: string, input: PostDeliveryUpdateInput) =>
      updatePostDeliveryMutation.mutateAsync({ postDeliveryId, input }),
    deleteLead: (leadId: string) => deleteLeadMutation.mutateAsync(leadId),
    deleteProject: (projectId: string) => deleteProjectMutation.mutateAsync(projectId),
    deletePostDelivery: (postDeliveryId: string) => deletePostDeliveryMutation.mutateAsync(postDeliveryId),
    isMutating:
      createLeadMutation.isPending ||
      seedDemoMutation.isPending ||
      deleteDemoMutation.isPending ||
      updateLeadMutation.isPending ||
      bulkLeadMutation.isPending ||
      updateProjectMutation.isPending ||
      updatePostDeliveryMutation.isPending ||
      deleteLeadMutation.isPending ||
      deleteProjectMutation.isPending ||
      deletePostDeliveryMutation.isPending,
    isSeedingDemo: seedDemoMutation.isPending,
    isDeletingDemo: deleteDemoMutation.isPending,
    refetchAll: () => {
      queryClient.invalidateQueries({ queryKey: LEADS_KEY });
      queryClient.invalidateQueries({ queryKey: PROJECTS_KEY });
      queryClient.invalidateQueries({ queryKey: POST_KEY });
    },
  };
}

