 import { motion } from 'framer-motion';
 import { Search, PenTool, Cog, Sparkles, Rocket, RefreshCw } from 'lucide-react';
import type { Variants } from 'framer-motion';
 
 const steps = [
   {
     number: '01',
     title: 'Diagnóstico',
     description:
       'Entendemos tu negocio, tus objetivos y lo que realmente debe lograr tu página web.',
     icon: Search,
   },
   {
     number: '02',
     title: 'Estructura',
     description:
       'Definimos el tipo de página ideal, sus secciones, los llamados a la acción y la ruta que debe seguir el visitante.',
     icon: PenTool,
   },
   {
     number: '03',
     title: 'Construcción',
     description:
       'Creamos tu web con inteligencia artificial: contenido claro, navegación simple y diseño optimizado para móviles.',
     icon: Cog,
   },
   {
     number: '04',
     title: 'Optimización',
     description:
       'Revisamos y ajustamos contigo cada detalle hasta que la página se vea coherente, profesional y enfocada en convertir.',
     icon: Sparkles,
   },
   {
     number: '05',
     title: 'Lanzamiento',
     description:
       'La dejamos publicada en tu dominio, lista para operar y empezar a generar resultados.',
     icon: Rocket,
   },
 ];
 
const containerVariants: Variants = {
   hidden: { opacity: 0 },
   visible: {
     opacity: 1,
     transition: {
       staggerChildren: 0.15,
     },
   },
 };
 
const itemVariants: Variants = {
   hidden: { opacity: 0, y: 30 },
   visible: {
     opacity: 1,
     y: 0,
     transition: {
       duration: 0.6,
      ease: 'easeOut' as const,
     },
   },
 };
 
 const MethodologySection = () => {
   return (
     <section id="nosotros" className="relative py-24 md:py-32 px-6">
       <div className="container mx-auto max-w-6xl relative z-10">
         {/* Section Title */}
         <motion.div
           initial={{ opacity: 0, y: 30 }}
           whileInView={{ opacity: 1, y: 0 }}
           viewport={{ once: true, margin: '-100px' }}
           transition={{ duration: 0.6 }}
           className="text-center mb-16"
         >
           <h2 className="section-title">
             <span className="text-foreground">NUESTRA </span>
             <span className="gradient-text">METODOLOGÍA</span>
             <span className="text-foreground"> EN 5 PASOS</span>
           </h2>
         </motion.div>
 
         {/* Steps Grid */}
         <motion.div
           variants={containerVariants}
           initial="hidden"
           whileInView="visible"
           viewport={{ once: true, margin: '-50px' }}
           className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
         >
           {steps.map((step) => (
             <motion.div
               key={step.number}
               variants={itemVariants}
               className="glass-card-hover p-8 group"
             >
               <div className="flex items-start justify-between mb-6">
                 <span className="step-number">{step.number}</span>
                 <motion.div
                   className="p-3 rounded-xl bg-primary/10 border border-primary/20"
                   whileHover={{ rotate: 360 }}
                   transition={{ duration: 0.5 }}
                 >
                   <step.icon className="w-6 h-6 text-primary" />
                 </motion.div>
               </div>
               <h3 className="text-xl font-semibold text-foreground mb-3 tracking-wide">
                 {step.title}
               </h3>
               <p className="text-sm text-foreground/60 leading-relaxed">
                 {step.description}
               </p>
             </motion.div>
           ))}
 
           {/* Maintenance Card */}
           <motion.div
             variants={itemVariants}
             className="glass-card-hover p-8 md:col-span-2 lg:col-span-3 bg-gradient-to-r from-primary/5 to-secondary/5"
           >
             <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
               <motion.div
                 className="p-4 rounded-2xl bg-gradient-to-r from-primary/20 to-secondary/20 border border-white/10"
                 whileHover={{ scale: 1.05 }}
               >
                 <RefreshCw className="w-8 h-8 text-muted" />
               </motion.div>
               <div>
                 <h3 className="text-xl font-semibold text-foreground mb-2 tracking-wide">
                   Mantenimiento y actualizaciones
                 </h3>
                 <p className="text-sm text-foreground/60 leading-relaxed">
                   Si lo deseas, también ofrecemos mantenimiento y actualizaciones
                   periódicas para mantener tu web al día y alineada con la
                   evolución de tu negocio.
                 </p>
               </div>
             </div>
           </motion.div>
         </motion.div>
       </div>
     </section>
   );
 };
 
 export default MethodologySection;