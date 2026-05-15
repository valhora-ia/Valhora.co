import { FILTER_STORAGE_KEY, VIEW_STORAGE_KEY } from "./constants";
import { DEFAULT_FILTERS } from "./constants";
import { PipelineFilters, PipelineTab, PipelineView } from "./types";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function getStoredView(tab: PipelineTab): PipelineView | null {
  if (!isBrowser()) {
    return null;
  }

  const raw = window.localStorage.getItem(`${VIEW_STORAGE_KEY}:${tab}`);
  if (!raw) {
    return null;
  }

  if (raw === "tabla" || raw === "kanban" || raw === "calendario" || raw === "timeline" || raw === "panel") {
    return raw;
  }

  return null;
}

export function setStoredView(tab: PipelineTab, view: PipelineView): void {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(`${VIEW_STORAGE_KEY}:${tab}`, view);
}

export function getStoredFilters(tab: PipelineTab): PipelineFilters {
  if (!isBrowser()) {
    return DEFAULT_FILTERS;
  }

  const raw = window.localStorage.getItem(`${FILTER_STORAGE_KEY}:${tab}`);
  if (!raw) {
    return DEFAULT_FILTERS;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<PipelineFilters>;
    return {
      ...DEFAULT_FILTERS,
      ...parsed,
      estados: Array.isArray(parsed.estados) ? parsed.estados.filter((item) => typeof item === "string") : [],
    };
  } catch {
    return DEFAULT_FILTERS;
  }
}

export function setStoredFilters(tab: PipelineTab, filters: PipelineFilters): void {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(`${FILTER_STORAGE_KEY}:${tab}`, JSON.stringify(filters));
}

