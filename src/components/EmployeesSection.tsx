import { motion } from 'framer-motion';
import GradientText from '@/components/GradientText';
import { useInView } from 'framer-motion';
import { useRef } from 'react';
import { Globe, Megaphone, ArrowRight } from 'lucide-react';

const services = [
  {
    title: 'Páginas web con inteligencia artificial',
    description: 'Creamos tu web con una estructura clara y lista para publicarse en tu dominio, con un diseño alineado a la visión de tu marca.',
    icon: Globe,
    color: 'from-valhora-purple to-valhora-blue',
  },
  {
    title: 'Marketing digital',
    description: 'Lanzamos y optimizamos campañas para atraer clientes y convertir visitas en contactos o ventas.',
    icon: Megaphone,
    color: 'from-valhora-blue to-valhora-purple',
  },
];

const EmployeesSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  const scrollToContact = () => {
    const element = document.querySelector('#contacto');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="servicios" className="py-24 lg:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <div 
          className="absolute top-1/2 left-0 w-[600px] h-[600px] -translate-y-1/2 rounded-full blur-3xl opacity-20"
          style={{
            background: 'radial-gradient(circle, hsl(var(--valhora-blue) / 0.3) 0%, transparent 70%)',
          }}
        />
        <div 
          className="absolute top-1/4 right-0 w-[500px] h-[500px] rounded-full blur-3xl opacity-20"
          style={{
            background: 'radial-gradient(circle, hsl(var(--valhora-purple) / 0.3) 0%, transparent 70%)',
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
            <GradientText>IMPULSAMOS TU NEGOCIO</GradientText>
          </h2>
        </motion.div>

        {/* Services Grid */}
        <div className="grid md:grid-cols-2 gap-8 lg:gap-12 max-w-4xl mx-auto">
          {services.map((service, index) => (
            <motion.div
              key={service.title}
              initial={{ opacity: 0, y: 40 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="group"
            >
              <div className="glass rounded-3xl p-8 lg:p-10 h-full card-hover hover-glow relative overflow-hidden text-center">
                {/* Header */}
                <div className="flex flex-col items-center mb-6">
                  <motion.div
                    className={`w-20 h-20 rounded-2xl flex items-center justify-center bg-gradient-to-br ${service.color} mb-4`}
                    whileHover={{ scale: 1.1, rotate: 5 }}
                    transition={{ type: 'spring', stiffness: 300 }}
                  >
                    <service.icon className="w-10 h-10 text-white" />
                  </motion.div>
                  <h3 className="text-xl lg:text-2xl font-bold text-foreground">{service.title}</h3>
                </div>

                {/* Description */}
                <p className="text-muted-foreground leading-relaxed mb-0 max-h-0 opacity-0 overflow-hidden group-hover:max-h-40 group-hover:opacity-100 group-hover:mb-8 transition-all duration-500 ease-in-out">
                  {service.description}
                </p>

                {/* CTA Button */}
                <motion.button
                  onClick={scrollToContact}
                  className="btn-gradient px-8 py-3 rounded-full flex items-center justify-center gap-2 group/btn mx-auto"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  <span className="font-medium">Solicitar información</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
                </motion.button>

                {/* Hover Gradient Line */}
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-valhora transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left" />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default EmployeesSection;
