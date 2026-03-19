export const SELLER_OPTIONS = [
  "Juan León",
  "Santiago Navarrete",
  "Santiago Gordillo",
  "Camilo Contreras",
] as const;

export type SellerName = (typeof SELLER_OPTIONS)[number];

export function isSellerName(value: string): value is SellerName {
  return (SELLER_OPTIONS as readonly string[]).includes(value);
}

export function getSellerInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) {
    return "--";
  }

  const normalized = cleaned
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (normalized.includes("juan") && normalized.includes("santiago")) {
    return "JS";
  }

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}
