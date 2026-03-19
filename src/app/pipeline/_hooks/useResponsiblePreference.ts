import { useEffect, useState } from "react";
import { RESPONSABLE_OPTIONS, Responsable, isValidResponsable } from "../_lib/security";

const STORAGE_KEY = "pipeline:responsable";

function getStoredResponsable(): Responsable {
  if (typeof window === "undefined") {
    return RESPONSABLE_OPTIONS[0];
  }

  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw || !isValidResponsable(raw)) {
    return RESPONSABLE_OPTIONS[0];
  }

  return raw;
}

export function useResponsiblePreference() {
  const [responsable, setResponsableState] = useState<Responsable>(() => getStoredResponsable());

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(STORAGE_KEY, responsable);
  }, [responsable]);

  const setResponsable = (value: string) => {
    if (!isValidResponsable(value)) {
      return;
    }

    setResponsableState(value);
  };

  return {
    responsable,
    responsables: RESPONSABLE_OPTIONS,
    setResponsable,
  };
}
