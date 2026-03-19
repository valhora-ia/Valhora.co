import { useEffect, useMemo, useState } from "react";
import { getStoredView, setStoredView } from "../_lib/storage";
import { PipelineTab, PipelineView, TAB_VIEWS } from "../_lib/types";

function resolveInitialView(tab: PipelineTab): PipelineView {
  const fallback = TAB_VIEWS[tab][0]?.value ?? "tabla";
  const stored = getStoredView(tab);
  if (!stored) {
    return fallback;
  }

  const allowed = TAB_VIEWS[tab].some((option) => option.value === stored);
  return allowed ? stored : fallback;
}

export function useViewPreference(tab: PipelineTab) {
  const [view, setView] = useState<PipelineView>(() => resolveInitialView(tab));

  const availableViews = useMemo(() => TAB_VIEWS[tab], [tab]);

  useEffect(() => {
    const next = resolveInitialView(tab);
    setView(next);
  }, [tab]);

  const updateView = (nextView: PipelineView) => {
    const allowed = availableViews.some((option) => option.value === nextView);
    if (!allowed) {
      return;
    }

    setView(nextView);
    setStoredView(tab, nextView);
  };

  return {
    view,
    availableViews,
    setView: updateView,
  };
}

