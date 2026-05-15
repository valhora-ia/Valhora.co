import { motion } from 'framer-motion';
import GradientText from '@/components/GradientText';
import { useInView } from 'framer-motion';
import { useRef } from 'react';
import { Rocket, DollarSign, Shield, BarChart3, HeadphonesIcon, Infinity } from 'lucide-react';

const benefits = [
  {
    icon: Rocket,
    title: 'Implementación Inmediata',
    description: 'Empleados IA operativos en menos de 48 horas',
  },
  {
    icon: DollarSign,
    title: 'Reduce Costos Hasta 70%',
    description: 'Sin salarios, sin prestaciones, sin rotación',
  },
  {
    icon: Shield,
    title: '100% Seguro y Confidencial',
    description: 'Cumplimiento normativo y encriptación de punta a punta',
  },
  {
    icon: BarChart3,
    title: 'Resultados Medibles',
    description: 'Dashboards en tiempo real de productividad y ahorro',
  },
  {
    icon: HeadphonesIcon,
    title: 'Soporte Dedicado',
    description: 'Acompañamiento humano durante todo el proceso',
  },
  {
    icon: Infinity,
    title: 'Escalabilidad Ilimitada',
    description: 'Crece sin límites operativos ni logísticos',
  },
];

const BenefitsSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section className="py-24 lg:py-32 relative overflow-hidden">
      {/* Background with slightly different gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-valhora-navy/30 to-transparent" />

      <div className="section-container relative z-10" ref={ref}>
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold mb-6">
            <span className="text-foreground">Por Qué Elegir </span>
            <GradientText>VALHORA</GradientText>
          </h2>
          <p className="text-lg text-muted-foreground">
            La diferencia está en los resultados que entregamos
          </p>
        </motion.div>

        {/* Benefits Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {benefits.map((benefit, index) => (
            <motion.div
              key={benefit.title}
              initial={{ opacity: 0, y: 30 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group"
            >
              <div className="glass-light rounded-2xl p-6 h-full card-hover flex items-start gap-4">
                {/* Icon */}
                <motion.div
                  className="w-12 h-12 rounded-xl bg-gradient-valhora flex items-center justify-center shrink-0"
                  whileHover={{ scale: 1.1, rotate: 5 }}
                  transition={{ type: 'spring', stiffness: 300 }}
                >
                  <benefit.icon className="w-6 h-6 text-white" />
                </motion.div>

                {/* Content */}
                <div>
                  <h3 className="text-lg font-bold text-foreground mb-2">
                    {benefit.title}
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    {benefit.description}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BenefitsSection;
