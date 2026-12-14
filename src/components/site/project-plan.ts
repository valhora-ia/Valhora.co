import { contact, services } from "./site-content";

export type ProjectPlan = {
  service: string;
  goal: string;
  sections: string[];
  features: string[];
};

export const projectGoals = [
  {
    id: "empresa",
    name: "Presentar mi empresa",
    description: "Explicar lo que hacemos y mostrar nuestro trabajo.",
  },
  {
    id: "oferta",
    name: "Promocionar una oferta",
    description: "Un servicio, un lanzamiento o una campaña.",
  },
  {
    id: "renovar",
    name: "Mejorar mi web actual",
    description: "Actualizar su diseño, contenido o navegación.",
  },
];

export const projectFeatures = [
  "Formulario",
  "WhatsApp",
  "Agenda de citas",
  "Integración con otra herramienta",
  "Funciones con IA",
];

export function recommendService(goal: string) {
  return goal === "oferta"
    ? "landing"
    : goal === "renovar"
      ? "rediseno"
      : "corporativa";
}

export function sectionsForService(service: string) {
  return service === "landing"
    ? ["Oferta", "Beneficios", "Preguntas frecuentes", "Contacto"]
    : ["Inicio", "Empresa", "Servicios", "Trabajo", "Contacto"];
}

export function toggleSelection(items: string[], value: string) {
  return items.includes(value)
    ? items.filter((item) => item !== value)
    : [...items, value];
}

export function buildProjectMessage({
  name,
  company,
  message,
  service,
  plan,
}: {
  name: string;
  company: string;
  message: string;
  service: string;
  plan?: ProjectPlan | null;
}) {
  const serviceName =
    services.find((item) => item.id === service)?.name ||
    "Necesito orientación";
  return [
    `Hola, Valhora. Soy ${name.trim()}${company.trim() ? `, de ${company.trim()}` : ""}.`,
    "",
    `Me interesa: ${serviceName}.`,
    ...(plan && plan.service === service
      ? [
          `Objetivo: ${plan.goal}.`,
          `Secciones iniciales: ${plan.sections.join(", ")}.`,
          ...(plan.features.length
            ? [`Me gustaría evaluar: ${plan.features.join(", ")}.`]
            : []),
          "La estructura y las funciones están por definir con el equipo.",
        ]
      : []),
    "",
    message.trim(),
  ].join("\n");
}

export function whatsappDraftUrl(text: string) {
  return `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(text)}`;
}
