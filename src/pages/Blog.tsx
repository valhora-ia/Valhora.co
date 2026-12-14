import { useEffect } from 'react';
import GradientText from '@/components/GradientText';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Clock } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const blogPosts = [
  {
    slug: '5-razones-pagina-web-ia-2026',
    title: '5 Razones para Crear tu Página Web con Inteligencia Artificial en 2026',
    excerpt: 'Descubre por qué la inteligencia artificial es la clave para tener una página web que realmente convierta visitantes en clientes este año.',
    date: '2026-02-10',
    readTime: '5 min',
    category: 'Tendencias',
  },
  {
    slug: 'pagina-web-optimizada-duplicar-clientes',
    title: 'Cómo una Página Web Optimizada Puede Duplicar tus Clientes',
    excerpt: 'Aprende las estrategias de diseño y contenido que transforman tu sitio web en una máquina de generación de leads.',
    date: '2026-02-05',
    readTime: '7 min',
    category: 'Estrategia',
  },
  {
    slug: 'guia-marketing-digital-bogota',
    title: 'Guía Completa de Marketing Digital para Negocios en Bogotá',
    excerpt: 'Todo lo que necesitas saber sobre marketing digital local: SEO, redes sociales, Google My Business y más.',
    date: '2026-01-28',
    readTime: '10 min',
    category: 'Marketing Digital',
  },
  {
    slug: 'diseno-web-clinicas-consultorios',
    title: 'Diseño Web para Clínicas y Consultorios: Qué Necesitas',
    excerpt: 'Guía especializada para profesionales de la salud que quieren atraer más pacientes con su presencia online.',
    date: '2026-01-20',
    readTime: '6 min',
    category: 'Industria',
  },
  {
    slug: 'restaurante-pagina-web-profesional',
    title: 'Por Qué tu Restaurante Necesita una Página Web Profesional',
    excerpt: 'Menú digital, reservas online y presencia en Google: cómo una web profesional puede transformar tu restaurante.',
    date: '2026-01-15',
    readTime: '5 min',
    category: 'Industria',
  },
];

import { useSEO } from '@/lib/seo';

const Blog = () => {
  useSEO({
    title: 'Blog de Diseño Web y Marketing Digital en Bogotá | VALHORA',
    description: 'Guías y consejos sobre diseño de páginas web, SEO e inteligencia artificial para negocios en Bogotá y Colombia. Aprende a atraer más clientes online.',
    path: '/blog',
    ogType: 'website',
  });

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <Navbar />
      <main className="pt-32 pb-24">
        <div className="section-container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto mb-16"
          >
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6">
              <span className="text-foreground">Blog </span>
              <GradientText>VALHORA</GradientText>
            </h1>
            <p className="text-lg text-muted-foreground">
              Consejos, guías y tendencias sobre diseño web con IA y marketing digital para impulsar tu negocio
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {blogPosts.map((post, index) => (
              <motion.article
                key={post.slug}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.1 * index }}
              >
                <Link
                  to={`/blog/${post.slug}`}
                  className="glass rounded-3xl p-6 lg:p-8 card-hover flex flex-col h-full block"
                >
                  <span className="inline-block text-xs font-semibold text-valhora-light-purple glass-light px-3 py-1 rounded-full w-fit mb-4">
                    {post.category}
                  </span>
                  <h2 className="text-lg font-bold text-foreground mb-3 leading-tight">
                    {post.title}
                  </h2>
                  <p className="text-muted-foreground text-sm mb-4 flex-1">{post.excerpt}</p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {post.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {post.readTime}
                    </span>
                  </div>
                  <span className="flex items-center gap-1 text-sm font-medium text-valhora-light-purple mt-4">
                    Leer artículo <ArrowRight className="w-4 h-4" />
                  </span>
                </Link>
              </motion.article>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Blog;
