import { motion } from 'framer-motion';
import GradientText from '@/components/GradientText';
import { useInView } from 'framer-motion';
import { useRef } from 'react';
import { TrendingUp, Users, Globe } from 'lucide-react';

const projects = [
  {
    icon: TrendingUp,
    type: 'Clínica Dental',
    problem: 'Sin presencia digital, dependía solo de referidos para atraer pacientes nuevos.',
    result: '+65% de consultas online en 3 meses',
    highlight: 'Página web con reservas online y SEO local optimizado.',
  },
  {
    icon: Users,
    type: 'Inmobiliaria',
    problem: 'Catálogo de propiedades desactualizado y difícil de navegar en móvil.',
    result: '+80% de leads cualificados desde la web',
    highlight: 'Portal inmobiliario responsive con filtros inteligentes.',
  },
  {
    icon: Globe,
    type: 'Restaurante Gourmet',
    problem: 'Menú solo en PDF, sin reservas online ni presencia en Google.',
    result: '+120% de reservas mensuales en 2 meses',
    highlight: 'Web con menú interactivo, reservas y Google My Business.',
  },
];

const ProjectsSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="proyectos" className="py-24 lg:py-32 relative overflow-hidden">
      <div className="absolute inset-0">
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full blur-3xl opacity-10"
          style={{
            background: 'radial-gradient(circle, hsl(var(--valhora-purple) / 0.4) 0%, transparent 70%)',
          }}
        />
      </div>

      <div className="section-container relative z-10" ref={ref}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-6">
            <span className="text-foreground">Proyectos </span>
            <GradientText>Destacados</GradientText>
          </h2>
          <p className="text-lg text-muted-foreground">
            Resultados reales de negocios que transformaron su presencia digital con VALHORA
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {projects.map((project, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: 0.15 * index }}
              className="glass rounded-3xl p-6 lg:p-8 card-hover flex flex-col"
            >
              <div className="w-12 h-12 rounded-xl bg-gradient-valhora flex items-center justify-center mb-5">
                <project.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-3">{project.type}</h3>
              <p className="text-muted-foreground text-sm mb-4 flex-1">{project.problem}</p>
              <div className="glass-light rounded-xl p-4 mb-4">
                <p className="text-sm font-medium text-valhora-light-purple">{project.highlight}</p>
              </div>
              <p className="text-lg font-bold"><GradientText>{project.result}</GradientText></p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ProjectsSection;
