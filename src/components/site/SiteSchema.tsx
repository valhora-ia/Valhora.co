import { contact, faqs } from "./site-content";
const graph = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://valhora.co/#organization",
      name: "Valhora",
      url: "https://valhora.co/",
      logo: "https://valhora.co/valhora-symbol.png",
      description: "Estudio de diseño y desarrollo web en Colombia.",
      email: contact.email,
      telephone: "+57 321 967 0853",
      sameAs: [contact.instagram],
      address: {
        "@type": "PostalAddress",
        addressLocality: "Bogotá",
        addressCountry: "CO",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://valhora.co/#website",
      url: "https://valhora.co/",
      name: "Valhora",
      inLanguage: "es-CO",
      publisher: { "@id": "https://valhora.co/#organization" },
    },
    {
      "@type": "Service",
      name: "Diseño y desarrollo web",
      provider: { "@id": "https://valhora.co/#organization" },
      serviceType: ["Web corporativa", "Landing page", "Rediseño web"],
      areaServed: { "@type": "Country", name: "Colombia" },
      url: "https://valhora.co/#servicios",
    },
    {
      "@type": "FAQPage",
      "@id": "https://valhora.co/#preguntas",
      mainEntity: faqs.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: { "@type": "Answer", text: faq.answer },
      })),
    },
  ],
};
export default function SiteSchema() {
  return <script type="application/ld+json">{JSON.stringify(graph)}</script>;
}
