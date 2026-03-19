import { useEffect, useMemo, useState } from "react";
import { DEFAULT_FILTERS, DEFAULT_SORT_BY } from "../_lib/constants";
import { getStoredFilters, setStoredFilters } from "../_lib/storage";
import { PipelineFilters, PipelineSortBy, PipelineTab, SortDirection } from "../_lib/types";

function withTabDefaults(tab: PipelineTab, stored?: PipelineFilters): PipelineFilters {
  return {
    ...DEFAULT_FILTERS,
    ...stored,
    pais: "all",
    ciudad: "all",
    onlyMine: false,
    orderBy: stored?.orderBy ?? DEFAULT_SORT_BY[tab],
    orderDirection: stored?.orderDirection ?? "desc",
    estados: stored?.estados ?? [],
  };
}

export function usePipelineFilters(tab: PipelineTab) {
  const [filters, setFilters] = useState<PipelineFilters>(() => withTabDefaults(tab, getStoredFilters(tab)));

  useEffect(() => {
    setFilters(withTabDefaults(tab, getStoredFilters(tab)));
  }, [tab]);

  useEffect(() => {
    setStoredFilters(tab, filters);
  }, [filters, tab]);

  const setFilter = <K extends keyof PipelineFilters>(key: K, value: PipelineFilters[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const toggleEstado = (estado: string) => {
    setFilters((current) => {
      if (current.estados.includes(estado)) {
        return { ...current, estados: current.estados.filter((item) => item !== estado) };
      }

      return { ...current, estados: [...current.estados, estado] };
    });
  };

  const resetFilters = () => {
    setFilters(withTabDefaults(tab));
  };

  const setOrder = (orderBy: PipelineSortBy, orderDirection?: SortDirection) => {
    setFilters((current) => ({
      ...current,
      orderBy,
      orderDirection: orderDirection ?? current.orderDirection,
    }));
  };

  const hasActiveFilters = useMemo(() => {
    return (
      filters.search.trim().length > 0 ||
      filters.vendedor !== "all" ||
      filters.fuenteLead !== "all" ||
      filters.estados.length > 0 ||
      Boolean(filters.dateFrom) ||
      Boolean(filters.dateTo)
    );
  }, [filters]);

  return {
    filters,
    hasActiveFilters,
    setFilter,
    toggleEstado,
    resetFilters,
    setOrder,
  };
}

