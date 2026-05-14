import { motion } from 'framer-motion';
import GradientText from '@/components/GradientText';
import { useInView } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import { Star, Quote } from 'lucide-react';

const stats = [
  { value: 500, suffix: '+', label: 'Empresas Transformadas' },
  { value: 2, suffix: 'M+', label: 'Horas Automatizadas' },
  { value: 15, suffix: 'M+', label: 'Ahorrados en Costos' },
  { value: 98, suffix: '%', label: 'Satisfacción del Cliente' },
];

const testimonials = [
  {
    name: 'María González',
    role: 'CEO, Clínica Dental Sonrisa',
    content: 'VALHORA transformó nuestra operación por completo. Sofi maneja todas nuestras citas y el índice de ausencias bajó dramáticamente. Es como tener 3 empleados en uno.',
    avatar: 'MG',
    rating: 5,
  },
  {
    name: 'Carlos Rodríguez',
    role: 'Director, Inmobiliaria Premium',
    content: 'Con Max Rent y Cora Cobros hemos duplicado nuestra cartera de propiedades sin agregar personal. La automatización es increíble y el ROI se vio en el primer mes.',
    avatar: 'CR',
    rating: 5,
  },
  {
    name: 'Ana Martínez',
    role: 'Fundadora, Spa Wellness',
    content: 'Milo ha revolucionado nuestra presencia en redes sociales. El engagement creció un 400% y ahora tenemos clientes llegando de Instagram todos los días.',
    avatar: 'AM',
    rating: 5,
  },
];

const CountUp = ({ target, suffix, inView }: { target: number; suffix: string; inView: boolean }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) return;

    const duration = 2000;
    const steps = 60;
    const increment = target / steps;
    let current = 0;

    const timer = setInterval(() => {
      current += increment;
      if (current >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [target, inView]);

  return (
    <span>
      {count === 15 || count === 2 ? `$${count}` : count}
      {suffix}
    </span>
  );
};

const SocialProofSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section className="py-24 lg:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <div 
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] rounded-full blur-3xl opacity-15"
          style={{
            background: 'radial-gradient(ellipse, hsl(var(--valhora-purple) / 0.4) 0%, transparent 70%)',
          }}
        />
      </div>

      <div className="section-container relative z-10" ref={ref}>
        {/* Stats Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="glass rounded-3xl p-8 lg:p-12 mb-20"
        >
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={isInView ? { opacity: 1, scale: 1 } : {}}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="text-center"
              >
                <div className="text-4xl md:text-5xl lg:text-6xl font-bold mb-2"><GradientText>
                  <CountUp target={stat.value} suffix={stat.suffix} inView={isInView} />
                </GradientText></div>
                <p className="text-muted-foreground text-sm md:text-base">{stat.label}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Testimonials Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            <span className="text-foreground">Lo Que Dicen </span>
            <GradientText>Nuestros Clientes</GradientText>
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 lg:gap-8">
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.name}
              initial={{ opacity: 0, y: 40 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.4 + index * 0.15 }}
              className="group"
            >
              <div className="glass rounded-3xl p-6 lg:p-8 h-full card-hover relative overflow-hidden">
                {/* Quote Icon */}
                <Quote className="absolute top-4 right-4 w-8 h-8 text-valhora-purple/20" />

                {/* Rating */}
                <div className="flex gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-valhora-purple text-valhora-purple" />
                  ))}
                </div>

                {/* Content */}
                <p className="text-muted-foreground mb-6 leading-relaxed italic">
                  "{testimonial.content}"
                </p>

                {/* Author */}
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-valhora flex items-center justify-center">
                    <span className="text-white font-semibold text-sm">{testimonial.avatar}</span>
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">{testimonial.name}</p>
                    <p className="text-sm text-muted-foreground">{testimonial.role}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SocialProofSection;
