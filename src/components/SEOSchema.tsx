import { useEffect } from 'react';

const schemas = [
  {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'VALHORA',
    url: 'https://valhoracol.lovable.app',
    logo: 'https://valhoracol.lovable.app/favicon.ico',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+57-321-967-0853',
      contactType: 'customer service',
      availableLanguage: 'Spanish',
    },
    sameAs: ['https://www.instagram.com/valhoracol/'],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: 'VALHORA',
    description: 'Diseño de páginas web inteligentes con inteligencia artificial en Bogotá, Colombia.',
    url: 'https://valhoracol.lovable.app',
    telephone: '+57-321-967-0853',
    email: 'valhora.ia@gmail.com',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Bogotá',
      addressCountry: 'CO',
    },
    openingHours: ['Mo-Fr 08:00-18:00', 'Sa 09:00-13:00'],
    priceRange: '$$',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: '¿Qué incluye el servicio de diseño web con IA?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Nuestro servicio incluye análisis de tu negocio, diseño personalizado con inteligencia artificial, desarrollo responsive, optimización SEO, integración con redes sociales y WhatsApp, y soporte post-lanzamiento.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Cuánto tiempo tarda en estar lista mi página web?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Dependiendo de la complejidad del proyecto, una página web profesional puede estar lista entre 5 y 15 días hábiles.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Puedo usar mi propio dominio?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Sí, puedes conectar tu dominio existente o te ayudamos a registrar uno nuevo. Nos encargamos de toda la configuración técnica.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Trabajan con negocios fuera de Bogotá?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Sí, trabajamos con empresas en toda Colombia de forma remota. Nuestro proceso es 100% digital.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Cómo funciona la consultoría gratuita?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Agenda una llamada o escríbenos por WhatsApp. Analizamos tu negocio, tu competencia y tus objetivos. Te presentamos una propuesta personalizada sin compromiso.',
        },
      },
      {
        '@type': 'Question',
        name: '¿Qué resultados puedo esperar?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Nuestros clientes reportan en promedio un aumento del 40-60% en consultas recibidas y un incremento significativo en la percepción profesional de su marca.',
        },
      },
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Diseño Web con Inteligencia Artificial',
    provider: {
      '@type': 'Organization',
      name: 'VALHORA',
    },
    description: 'Diseño y desarrollo de páginas web inteligentes optimizadas para conversión usando inteligencia artificial.',
    areaServed: {
      '@type': 'Country',
      name: 'Colombia',
    },
    serviceType: 'Diseño Web',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'Marketing Digital para Negocios',
    provider: {
      '@type': 'Organization',
      name: 'VALHORA',
    },
    description: 'Estrategias de marketing digital y presencia online para negocios en Colombia.',
    areaServed: {
      '@type': 'Country',
      name: 'Colombia',
    },
    serviceType: 'Marketing Digital',
  },
];

const SEOSchema = () => {
  useEffect(() => {
    const scripts: HTMLScriptElement[] = [];

    schemas.forEach((schema) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
      scripts.push(script);
    });

    return () => {
      scripts.forEach((script) => {
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      });
    };
  }, []);

  return null;
};

export default SEOSchema;
