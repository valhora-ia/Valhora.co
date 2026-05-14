import { motion } from 'framer-motion';
import GradientText from '@/components/GradientText';
import { useInView } from 'framer-motion';
import { useRef } from 'react';
import { Search, Layout, Cpu, Settings, Rocket, Wrench } from 'lucide-react';

const steps = [
  {
    icon: Search,
    title: 'Diagnóstico',
    description: 'Entendemos tu negocio, objetivo y qué debe lograr la web.',
    color: 'from-valhora-purple to-valhora-blue',
  },
  {
    icon: Layout,
    title: 'Estructura',
    description: 'Definimos el tipo de página, secciones, CTA y la acción principal que debe tomar el visitante.',
    color: 'from-valhora-blue to-valhora-purple',
  },
  {
    icon: Cpu,
    title: 'Construye',
    description: 'Creamos la web con IA: contenido claro, navegación simple y versión móvil.',
    color: 'from-valhora-purple to-valhora-light-purple',
  },
  {
    icon: Settings,
    title: 'Optimiza',
    description: 'Ajustamos contigo hasta que se vea coherente y convierta como debe.',
    color: 'from-valhora-light-purple to-valhora-blue',
  },
  {
    icon: Rocket,
    title: 'Lanza',
    description: 'La dejamos publicada en tu dominio, lista para operar y generar resultados.',
    color: 'from-valhora-blue to-valhora-light-purple',
  },
];

const HowItWorksSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="nosotros" className="py-24 lg:py-32 relative overflow-hidden">
      {/* Background Gradient */}
      <div className="absolute inset-0 opacity-30">
        <div 
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full blur-3xl"
          style={{
            background: 'radial-gradient(ellipse, hsl(var(--valhora-purple) / 0.2) 0%, transparent 70%)',
          }}
        />
      </div>

      <div className="section-container relative z-10" ref={ref}>
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-6">
            <span className="text-foreground">NUESTRA METODOLOGÍA EN </span>
            <GradientText>5 PASOS</GradientText>
          </h2>
        </motion.div>

        {/* Steps Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-6 lg:gap-6">
          {steps.map((step, index) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 40 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: index * 0.15 }}
              className="group"
            >
              <div className="glass rounded-3xl p-8 h-full card-hover hover-glow relative overflow-hidden">
                {/* Step Number */}
                <div className="absolute top-4 right-4 text-5xl font-bold text-foreground/5 font-michroma">
                  {String(index + 1).padStart(2, '0')}
                </div>

                {/* Icon */}
                <motion.div
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 bg-gradient-to-br ${step.color}`}
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  <step.icon className="w-8 h-8 text-white" />
                </motion.div>

                {/* Content */}
                <h3 className="text-xl font-bold text-foreground mb-3">
                  {step.title}
                </h3>
                <p className="text-muted-foreground leading-relaxed max-h-0 opacity-0 overflow-hidden group-hover:max-h-40 group-hover:opacity-100 transition-all duration-500 ease-in-out">
                  {step.description}
                </p>

                {/* Hover Effect Line */}
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-valhora transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Maintenance Note */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.9 }}
          className="mt-12 max-w-3xl mx-auto"
        >
          <div className="group/maint cursor-pointer flex flex-col items-center">
            <motion.div
              className="w-14 h-14 rounded-2xl bg-gradient-valhora flex items-center justify-center"
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              whileHover={{ scale: 1.15 }}
              whileTap={{ scale: 0.95 }}
            >
              <Wrench className="w-7 h-7 text-white" />
            </motion.div>
            <div className="max-h-0 opacity-0 overflow-hidden group-hover/maint:max-h-60 group-hover/maint:opacity-100 transition-all duration-500 ease-in-out mt-0 group-hover/maint:mt-4 text-center">
              <h4 className="text-lg font-bold text-foreground mb-2">Mantenimiento y actualizaciones</h4>
              <p className="text-muted-foreground max-w-md">
                Si lo deseas, también ofrecemos mantenimiento y actualizaciones periódicas para mantener tu web al día y alineada con la evolución de tu negocio.
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
