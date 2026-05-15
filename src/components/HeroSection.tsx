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
    <section
      id="inicio"
      className="relative min-h-[100svh] flex items-center justify-center overflow-hidden pt-24 pb-20 sm:pt-28 sm:pb-24 lg:pt-32 lg:pb-28"
    >
      {/* Full-bleed MagicRings background — scaled up on mobile so content always sits inside the rings */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[170vw] h-[170vw] sm:w-full sm:h-full sm:static sm:translate-x-0 sm:translate-y-0">
          <MagicRings
            color="#c084d3"
            colorTwo="#6e72d6"
            ringCount={6}
            speed={0.85}
            attenuation={8}
            lineThickness={2}
            baseRadius={0.28}
            radiusStep={0.09}
            scaleRate={0.12}
            opacity={0.85}
            noiseAmount={0.06}
            ringGap={1.5}
            fadeIn={0.7}
            fadeOut={0.5}
            parallax={0}
          />
        </div>
        {/* Soft edge vignette so rings blend into the page */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at center, transparent 45%, hsl(var(--background) / 0.9) 100%)',
          }}
        />
      </div>

      <div className="section-container relative z-10">
        <div className="flex flex-col items-center text-center gap-6 sm:gap-8 lg:gap-10">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 glass-light px-3 py-1.5 sm:px-4 sm:py-2 rounded-full"
          >
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-valhora-purple" />
            <span className="text-xs sm:text-sm font-medium text-valhora-light-purple">
              Diseño web inteligente con IA
            </span>
          </motion.div>

          {/* Centered logo with subtle fade + slide entrance and gentle breathing */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 1.1, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            className="relative flex items-center justify-center"
          >
            {/* Soft glow halo behind the logo */}
            <motion.div
              aria-hidden
              className="absolute inset-0 rounded-full blur-3xl"
              style={{
                background:
                  'radial-gradient(circle, hsl(var(--valhora-purple) / 0.35) 0%, transparent 65%)',
              }}
              animate={{ opacity: [0.55, 0.85, 0.55], scale: [0.95, 1.05, 0.95] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.img
              src={valhoraIcon}
              alt="VALHORA - Diseño web inteligente con IA"
              loading="eager"
              width={320}
              height={320}
              className="relative w-28 h-28 sm:w-44 sm:h-44 lg:w-60 lg:h-60 object-contain drop-shadow-2xl"
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>

          {/* Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-[1.35rem] xs:text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold leading-[1.25] tracking-tight max-w-4xl px-2 break-words [text-wrap:balance]"
          >
            <span className="text-foreground">Diseño de Páginas Web con </span>
            <GradientText>Inteligencia Artificial</GradientText>
          </motion.h1>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center w-full sm:w-auto px-4 sm:px-0"
          >
            <motion.a
              href="https://wa.me/573219670853?text=Hola%2C%20quiero%20solicitar%20una%20consultor%C3%ADa%20gratuita"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Solicitar consultoría gratuita por WhatsApp"
              className="btn-gradient px-6 sm:px-8 py-3.5 sm:py-4 rounded-full text-sm sm:text-base font-semibold flex items-center justify-center gap-2 group"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Solicitar Consultoría Gratuita
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-x-1" />
            </motion.a>
            <motion.button
              onClick={() => scrollToSection('#servicios')}
              aria-label="Ver nuestros servicios"
              className="btn-outline-glass px-6 sm:px-8 py-3.5 sm:py-4 rounded-full text-sm sm:text-base"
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
        className="absolute bottom-8 left-1/2 -translate-x-1/2 z-10"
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
