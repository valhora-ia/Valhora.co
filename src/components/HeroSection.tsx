import { motion } from 'framer-motion';
import GradientText from '@/components/GradientText';
import { ChevronDown, Sparkles, ArrowRight } from 'lucide-react';
import valhoraIcon from '@/assets/valhora-icon.png';
import MagicRings from '@/components/MagicRings';

const HeroSection = () => {
  const scrollToSection = (href: string) => {
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="inicio" className="relative min-h-screen flex items-center justify-center overflow-hidden pt-24 lg:pt-0">
      <div className="section-container relative z-10">
        <div className="flex flex-col items-center text-center gap-8 lg:gap-10">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 glass-light px-4 py-2 rounded-full"
          >
            <Sparkles className="w-4 h-4 text-valhora-purple" />
            <span className="text-sm font-medium text-valhora-light-purple">
              Diseño web inteligente con IA
            </span>
          </motion.div>

          {/* Logo with MagicRings background */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="relative w-[320px] h-[320px] sm:w-[420px] sm:h-[420px] lg:w-[520px] lg:h-[520px] flex items-center justify-center"
          >
            {/* MagicRings background */}
            <div className="absolute inset-0 pointer-events-none">
              <MagicRings
                color="#c084d3"
                colorTwo="#6e72d6"
                ringCount={6}
                speed={0.9}
                attenuation={9}
                lineThickness={2}
                baseRadius={0.32}
                radiusStep={0.1}
                scaleRate={0.12}
                opacity={1}
                noiseAmount={0.08}
                ringGap={1.5}
                fadeIn={0.7}
                fadeOut={0.5}
                parallax={0}
              />
            </div>

            {/* Logo */}
            <motion.img
              src={valhoraIcon}
              alt="VALHORA - Diseño web inteligente con IA"
              loading="eager"
              width={320}
              height={320}
              className="relative w-44 h-44 sm:w-56 sm:h-56 lg:w-72 lg:h-72 object-contain drop-shadow-2xl z-10"
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold leading-tight max-w-5xl"
          >
            <span className="text-foreground">Diseño de Páginas Web con </span>
            <GradientText>Inteligencia Artificial en Bogotá</GradientText>
          </motion.h1>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <motion.a
              href="https://wa.me/573219670853?text=Hola%2C%20quiero%20solicitar%20una%20consultor%C3%ADa%20gratuita"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Solicitar consultoría gratuita por WhatsApp"
              className="btn-gradient px-8 py-4 rounded-full text-base font-semibold flex items-center justify-center gap-2 group"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Solicitar Consultoría Gratuita
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </motion.a>
            <motion.button
              onClick={() => scrollToSection('#servicios')}
              aria-label="Ver nuestros servicios"
              className="btn-outline-glass px-8 py-4 rounded-full text-base"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Nuestros Servicios
            </motion.button>
          </motion.div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <motion.div
        className="absolute bottom-8 left-1/2 -translate-x-1/2"
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <button
          onClick={() => scrollToSection('#nosotros')}
          className="text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Desplazarse a la siguiente sección"
        >
          <ChevronDown className="w-8 h-8" />
        </button>
      </motion.div>
    </section>
  );
};

export default HeroSection;
