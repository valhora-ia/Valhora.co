 import { motion } from 'framer-motion';
 import valhoraIcon from '@/assets/valhora-icon.png';
import { ArrowRight } from 'lucide-react';
 
 const HeroSection = () => {
   const scrollToContact = () => {
     const element = document.getElementById('contacto');
     if (element) {
       element.scrollIntoView({ behavior: 'smooth' });
     }
   };

  const scrollToServices = () => {
    const element = document.getElementById('servicios');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };
 
   return (
     <section
       id="inicio"
       className="relative min-h-screen flex items-center justify-center pt-20 px-6"
     >
       <div className="container mx-auto max-w-5xl text-center relative z-10">
         {/* Logo Icon */}
         <motion.div
           initial={{ opacity: 0, scale: 0.8 }}
           animate={{ opacity: 1, scale: 1 }}
           transition={{ duration: 0.8, ease: 'easeOut' }}
           className="mb-8"
         >
           <img
             src={valhoraIcon}
             alt="VALHORA"
             className="w-24 h-24 md:w-32 md:h-32 mx-auto"
           />
         </motion.div>
 
         {/* Main Title */}
         <motion.h1
           initial={{ opacity: 0, y: 30 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
           className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-wider leading-tight mb-8"
         >
           <span className="text-foreground">Diseñamos páginas web </span>
           <span className="gradient-text">inteligentes</span>
           <span className="text-foreground"> que convierten visitantes en </span>
           <span className="gradient-text">clientes</span>
         </motion.h1>
 
         {/* Subtitle */}
         <motion.p
           initial={{ opacity: 0, y: 30 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
           className="text-base sm:text-lg md:text-xl text-foreground/70 max-w-3xl mx-auto mb-12 leading-relaxed"
         >
           Analizamos tu negocio, definimos qué tipo de web necesitas y la
           construimos con inteligencia artificial para guiar al visitante desde
           el primer clic hasta convertirse en cliente.
         </motion.p>
 
         {/* CTA Button */}
         <motion.div
           initial={{ opacity: 0, y: 30 }}
           animate={{ opacity: 1, y: 0 }}
           transition={{ duration: 0.8, delay: 0.6, ease: 'easeOut' }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
         >
           <motion.button
             onClick={scrollToContact}
            className="gradient-button px-8 py-4 text-sm md:text-base tracking-wider text-primary-foreground animate-pulse-glow flex items-center gap-2"
             whileHover={{ scale: 1.05 }}
             whileTap={{ scale: 0.98 }}
           >
            Solicitar Consultoría Gratuita
            <ArrowRight className="w-4 h-4" />
           </motion.button>
          <motion.button
            onClick={scrollToServices}
            className="px-8 py-4 text-sm md:text-base tracking-wider text-foreground border border-foreground/30 rounded-full hover:border-foreground/60 transition-colors"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
          >
            Nuestros Servicios
          </motion.button>
         </motion.div>
 
         {/* Scroll indicator */}
         <motion.div
           initial={{ opacity: 0 }}
           animate={{ opacity: 1 }}
           transition={{ duration: 1, delay: 1.2 }}
           className="absolute bottom-8 left-1/2 -translate-x-1/2"
         >
           <motion.div
             animate={{ y: [0, 10, 0] }}
             transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
             className="w-6 h-10 rounded-full border-2 border-foreground/30 flex items-start justify-center p-2"
           >
             <motion.div
               animate={{ opacity: [0.5, 1, 0.5] }}
               transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
               className="w-1.5 h-1.5 rounded-full bg-primary"
             />
           </motion.div>
         </motion.div>
       </div>
     </section>
   );
 };
 
 export default HeroSection;