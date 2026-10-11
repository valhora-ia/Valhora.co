import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, Clock } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { blogPosts } from './Blog';
import { useSEO } from '@/lib/seo';

const blogContent: Record<string, { sections: { title: string; content: string }[] }> = {
  '5-razones-pagina-web-ia-2026': {
    sections: [
      { title: 'La IA personaliza la experiencia del usuario', content: 'La inteligencia artificial permite que tu página web se adapte al comportamiento de cada visitante, mostrando contenido relevante y aumentando las probabilidades de conversión. Los algoritmos aprenden de las interacciones para mejorar continuamente la experiencia.' },
      { title: 'Diseño más rápido y eficiente', content: 'Con herramientas de IA, el proceso de diseño se acelera significativamente. Lo que antes tomaba semanas ahora puede completarse en días, sin sacrificar calidad ni personalización.' },
      { title: 'Optimización SEO automática', content: 'La IA analiza las tendencias de búsqueda y optimiza automáticamente el contenido de tu sitio para mejorar tu posicionamiento en Google.' },
      { title: 'Análisis predictivo de comportamiento', content: 'Los modelos de IA pueden predecir qué acciones tomarán tus visitantes y optimizar el recorrido del usuario para maximizar conversiones.' },
      { title: 'Ventaja competitiva real', content: 'En 2026, tener una web con IA no es un lujo: es una necesidad competitiva. Los negocios que adoptan esta tecnología temprano capturan más mercado.' },
    ],
  },
  'pagina-web-optimizada-duplicar-clientes': {
    sections: [
      { title: 'Velocidad de carga como factor clave', content: 'Cada segundo adicional de carga reduce las conversiones un 7%. Una web optimizada carga en menos de 3 segundos y retiene a los visitantes.' },
      { title: 'Diseño centrado en la conversión', content: 'No basta con verse bien. Cada elemento debe guiar al visitante hacia la acción: botones visibles, formularios simplificados y mensajes claros.' },
      { title: 'SEO local para atraer clientes cercanos', content: 'Optimizar tu web para búsquedas locales como "dentista en Bogotá" puede multiplicar tu tráfico cualificado.' },
      { title: 'Contenido que resuelve problemas', content: 'Publicar contenido útil establece autoridad y genera confianza. Los visitantes que encuentran valor regresan como clientes.' },
    ],
  },
  'guia-marketing-digital-bogota': {
    sections: [
      { title: 'Google My Business: tu primer paso', content: 'Configura y optimiza tu perfil de Google My Business para aparecer en las búsquedas locales de Bogotá. Incluye fotos, horarios y responde reseñas.' },
      { title: 'Redes sociales estratégicas', content: 'No necesitas estar en todas las redes. Elige las plataformas donde está tu audiencia y crea contenido consistente y de valor.' },
      { title: 'Email marketing que convierte', content: 'Construye una lista de suscriptores y envía contenido relevante. El email marketing tiene un ROI promedio de 36:1.' },
      { title: 'Publicidad digital segmentada', content: 'Google Ads y Meta Ads te permiten llegar a tu cliente ideal en Bogotá con presupuestos controlados y métricas claras.' },
    ],
  },
  'diseno-web-clinicas-consultorios': {
    sections: [
      { title: 'Agenda online integrada', content: 'Permite que tus pacientes agenden citas directamente desde tu web. Esto reduce llamadas y aumenta las reservas fuera de horario.' },
      { title: 'Contenido médico que genera confianza', content: 'Publica información sobre tus servicios, equipo médico y procedimientos. Los pacientes investigan online antes de elegir profesional.' },
      { title: 'Diseño que transmite profesionalismo', content: 'Colores limpios, tipografía clara y navegación intuitiva. Tu web es la primera impresión que muchos pacientes tendrán de tu consulta.' },
    ],
  },
  'restaurante-pagina-web-profesional': {
    sections: [
      { title: 'Menú digital interactivo', content: 'Un menú online actualizable, con fotos y descripciones, es más efectivo que un PDF descargable. Facilita la decisión del cliente.' },
      { title: 'Reservas online 24/7', content: 'Integra un sistema de reservas que funcione las 24 horas. Los clientes prefieren reservar cuando les conviene, no solo en horario del restaurante.' },
      { title: 'SEO para restaurantes', content: 'Optimiza tu web para búsquedas como "restaurante italiano Bogotá" y aparece en Google Maps. El SEO local es crucial para restaurantes.' },
    ],
  },
};

const BlogPost = () => {
  const { slug } = useParams<{ slug: string }>();
  const post = blogPosts.find((p) => p.slug === slug);
  const content = slug ? blogContent[slug] : null;

  useSEO({
    title: post ? `${post.title} | VALHORA` : 'Artículo no encontrado | VALHORA',
    description: post?.excerpt,
    path: `/blog/${slug ?? ''}`,
    ogType: 'article',
    noindex: !post,
  });

  useEffect(() => {
    if (post) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: post.title,
        description: post.excerpt,
        datePublished: post.date,
        author: { '@type': 'Organization', name: 'VALHORA' },
        publisher: { '@type': 'Organization', name: 'VALHORA' },
      });
      document.head.appendChild(script);

      return () => {
        if (script.parentNode) script.parentNode.removeChild(script);
      };
    }
  }, [post]);

  if (!post || !content) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-foreground mb-4">Artículo no encontrado</h1>
          <Link to="/blog" className="text-valhora-light-purple hover:underline">Volver al blog</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Navbar />
      <main className="pt-32 pb-24">
        <article className="section-container max-w-4xl">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <Link to="/blog" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8">
              <ArrowLeft className="w-4 h-4" /> Volver al blog
            </Link>

            <span className="inline-block text-xs font-semibold text-valhora-light-purple glass-light px-3 py-1 rounded-full mb-4">
              {post.category}
            </span>

            <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-6 leading-tight">
              {post.title}
            </h1>

            <div className="flex items-center gap-4 text-sm text-muted-foreground mb-10">
              <span className="flex items-center gap-1"><Calendar className="w-4 h-4" /> {post.date}</span>
              <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {post.readTime}</span>
            </div>

            {/* Table of Contents */}
            <nav className="glass rounded-2xl p-6 mb-10" aria-label="Tabla de contenidos">
              <h2 className="text-lg font-bold text-foreground mb-4">Contenido</h2>
              <ul className="space-y-2">
                {content.sections.map((section, i) => (
                  <li key={i}>
                    <a href={`#section-${i}`} className="text-muted-foreground hover:text-valhora-light-purple transition-colors text-sm">
                      {i + 1}. {section.title}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Content */}
            <div className="space-y-10">
              {content.sections.map((section, i) => (
                <section key={i} id={`section-${i}`}>
                  <h2 className="text-xl md:text-2xl font-bold text-foreground mb-4">{section.title}</h2>
                  <p className="text-muted-foreground leading-relaxed">{section.content}</p>
                </section>
              ))}
            </div>

            {/* CTA */}
            <div className="glass rounded-3xl p-8 mt-16 text-center">
              <h2 className="text-xl font-bold text-foreground mb-3">¿Listo para transformar tu negocio?</h2>
              <p className="text-muted-foreground mb-6">Solicita tu consultoría gratuita y descubre cómo podemos ayudarte.</p>
              <a
                href="https://wa.me/573219670853?text=Hola%2C%20quiero%20solicitar%20una%20consultor%C3%ADa%20gratuita"
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gradient px-8 py-3 rounded-full text-sm font-semibold inline-block"
              >
                Solicitar Consultoría Gratuita
              </a>
            </div>
          </motion.div>
        </article>
      </main>
      <Footer />
    </div>
  );
};

export default BlogPost;
