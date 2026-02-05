 import { motion } from 'framer-motion';
 import { Search, LayoutGrid, Cog, Sparkles, Rocket, Wrench } from 'lucide-react';
 import type { Variants } from 'framer-motion';
 
 const steps = [
   {
     number: '01',
     title: 'Diagnóstico',
     description: 'Entendemos tu negocio y lo que tu web debe lograr.',
     icon: Search,
   },
   {
     number: '02',
     title: 'Estructura',
     description: 'Definimos secciones, mensajes y el recorrido del visitante.',
     icon: LayoutGrid,
   },
   {
     number: '03',
     title: 'Construcción',
     description: 'Creamos tu web con inteligencia artificial: contenido claro, navegación simple y diseño optimizado para móviles.',
     icon: Cog,
   },
   {
     number: '04',
     title: 'Optimización',
     description: 'Revisamos y ajustamos contigo cada detalle hasta que la página se vea coherente, profesional y enfocada en convertir.',
     icon: Sparkles,
   },
   {
     number: '05',
     title: 'Lanzamiento',
     description: 'La dejamos publicada en tu dominio, lista para operar y empezar a generar resultados.',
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
       ease: 'easeOut',
     },
   },
 };
 
 const MethodologySection = () => {
   return (
     <section id="nosotros" className="relative py-24 md:py-32 px-6">
       <div className="container mx-auto max-w-7xl relative z-10">
         {/* Section Title */}
         <motion.div
           initial={{ opacity: 0, y: 30 }}
           whileInView={{ opacity: 1, y: 0 }}
           viewport={{ once: true, margin: '-100px' }}
           transition={{ duration: 0.6 }}
           className="text-center mb-16"
         >
           <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-wider">
             <span className="text-foreground">NUESTRA METODOLOGÍA</span>
             <br />
             <span className="text-foreground">EN </span>
             <span className="gradient-text">5 PASOS</span>
           </h2>
         </motion.div>
 
         {/* Steps Grid */}
         <motion.div
           variants={containerVariants}
           initial="hidden"
           whileInView="visible"
           viewport={{ once: true, margin: '-50px' }}
           className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8"
         >
           {steps.map((step) => (
             <motion.div
               key={step.number}
               variants={itemVariants}
               className="glass-card-hover p-6 group relative overflow-hidden"
             >
               {/* Large background number */}
               <span className="absolute top-2 right-3 text-6xl font-bold text-foreground/5 select-none">
                 {step.number}
               </span>
               
               <div className="relative z-10">
                 <motion.div
                   className="p-3 rounded-xl bg-primary/10 border border-primary/20 w-fit mb-4"
                   whileHover={{ rotate: 360 }}
                   transition={{ duration: 0.5 }}
                 >
                   <step.icon className="w-6 h-6 text-primary" />
                 </motion.div>
                 <h3 className="text-lg font-semibold text-foreground mb-3 tracking-wide">
                   {step.title}
                 </h3>
                 <p className="text-sm text-foreground/60 leading-relaxed">
                   {step.description}
                 </p>
               </div>
             </motion.div>
           ))}
         </motion.div>
 
         {/* Maintenance Card */}
         <motion.div
           initial={{ opacity: 0, y: 30 }}
           whileInView={{ opacity: 1, y: 0 }}
           viewport={{ once: true }}
           transition={{ duration: 0.6, delay: 0.3 }}
           className="glass-card-hover p-6 bg-gradient-to-r from-primary/5 to-secondary/5"
         >
           <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
             <motion.div
               className="p-4 rounded-2xl bg-gradient-to-r from-primary/20 to-secondary/20 border border-white/10"
               whileHover={{ scale: 1.05 }}
             >
               <Wrench className="w-8 h-8 text-primary" />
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
       </div>
     </section>
   );
 };
 
 export default MethodologySection;