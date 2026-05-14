import { motion } from 'framer-motion';
import GradientText from '@/components/GradientText';
import { useInView } from 'framer-motion';
import { useRef } from 'react';
import { MapPin } from 'lucide-react';

const cities = [
  { name: 'Bogotá', description: 'Sede principal' },
  { name: 'Medellín', description: 'Cobertura remota' },
  { name: 'Cali', description: 'Cobertura remota' },
  { name: 'Barranquilla', description: 'Cobertura remota' },
  { name: 'Cartagena', description: 'Cobertura remota' },
  { name: 'Bucaramanga', description: 'Cobertura remota' },
];

const CoverageSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="cobertura" className="py-24 lg:py-32 relative overflow-hidden">
      <div className="section-container relative z-10" ref={ref}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-6">
            <span className="text-foreground">Dónde </span>
            <GradientText>Trabajamos</GradientText>
          </h2>
          <p className="text-lg text-muted-foreground">
            Con sede en Bogotá, atendemos empresas en toda Colombia de forma remota. 
            Nuestro proceso es 100% digital, sin importar tu ubicación.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
          {cities.map((city, index) => (
            <motion.div
              key={city.name}
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.4, delay: 0.1 * index }}
              className="glass rounded-2xl p-5 text-center card-hover"
            >
              <MapPin className="w-6 h-6 text-valhora-light-purple mx-auto mb-3" />
              <h3 className="font-semibold text-foreground text-lg">{city.name}</h3>
              <p className="text-sm text-muted-foreground mt-1">{city.description}</p>
            </motion.div>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : {}}
          transition={{ duration: 0.6, delay: 0.8 }}
          className="text-center text-muted-foreground mt-8 text-sm"
        >
          También trabajamos con clientes en Latinoamérica. Contáctanos para más información.
        </motion.p>
      </div>
    </section>
  );
};

export default CoverageSection;
