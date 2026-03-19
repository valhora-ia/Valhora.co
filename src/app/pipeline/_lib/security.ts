export const PIPELINE_LOGIN_USERNAME = "valhora.ia@gmail.com";
export const PIPELINE_LOGIN_EMAIL = "valhora.ia@gmail.com";

export const RESPONSABLE_OPTIONS = ["Juan", "Camilo", "Santiago", "Gordillo"] as const;
export type Responsable = (typeof RESPONSABLE_OPTIONS)[number];

export const ALLOWED_PIPELINE_EMAILS = [PIPELINE_LOGIN_EMAIL];

export function resolvePipelineEmail(username: string): string | null {
  const normalized = username.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  if (normalized === PIPELINE_LOGIN_USERNAME) {
    return PIPELINE_LOGIN_EMAIL;
  }

  return null;
}

export function isAllowedPipelineEmail(email: string | null | undefined): boolean {
  if (!email) {
    return false;
  }

  return ALLOWED_PIPELINE_EMAILS.includes(email.toLowerCase());
}

export function isValidResponsable(value: string): value is Responsable {
  return (RESPONSABLE_OPTIONS as readonly string[]).includes(value);
}
