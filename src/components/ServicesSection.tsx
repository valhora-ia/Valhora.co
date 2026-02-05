 import { motion } from 'framer-motion';
 import { Globe, TrendingUp, ArrowRight } from 'lucide-react';
 
 const services = [
   {
     title: 'Páginas web con inteligencia artificial',
     description:
       'Creamos tu página web con una estructura clara, diseño profesional y enfoque en resultados, lista para publicarse en tu dominio y alineada a la visión de tu marca.',
     icon: Globe,
     gradient: 'from-primary to-accent',
   },
   {
     title: 'Marketing digital',
     description:
       'Lanzamos y optimizamos campañas digitales para atraer clientes ideales y convertir visitas en contactos, citas o ventas.',
     icon: TrendingUp,
     gradient: 'from-secondary to-primary',
   },
 ];
 
 const ServicesSection = () => {
   const scrollToContact = () => {
     const element = document.getElementById('contacto');
     if (element) {
       element.scrollIntoView({ behavior: 'smooth' });
     }
   };
 
   return (
     <section id="servicios" className="relative py-24 md:py-32 px-6">
       <div className="container mx-auto max-w-5xl relative z-10">
         {/* Section Title */}
         <motion.div
           initial={{ opacity: 0, y: 30 }}
           whileInView={{ opacity: 1, y: 0 }}
           viewport={{ once: true, margin: '-100px' }}
           transition={{ duration: 0.6 }}
           className="text-center mb-16"
         >
           <h2 className="section-title">
             <span className="gradient-text">IMPULSAMOS</span>
             <span className="text-foreground"> TU NEGOCIO</span>
           </h2>
         </motion.div>
 
         {/* Services Grid */}
         <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
           {services.map((service, index) => (
             <motion.div
               key={service.title}
               initial={{ opacity: 0, y: 30 }}
               whileInView={{ opacity: 1, y: 0 }}
               viewport={{ once: true, margin: '-50px' }}
               transition={{ duration: 0.6, delay: index * 0.2 }}
               className="glass-card-hover p-8 md:p-10 group relative overflow-hidden"
             >
               {/* Gradient overlay on hover */}
               <div
                 className={`absolute inset-0 bg-gradient-to-br ${service.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-500`}
               />
 
               <div className="relative z-10">
                 {/* Icon */}
                 <motion.div
                   className={`inline-flex p-4 rounded-2xl bg-gradient-to-r ${service.gradient} mb-6`}
                   whileHover={{ scale: 1.1, rotate: 5 }}
                   transition={{ duration: 0.3 }}
                 >
                   <service.icon className="w-8 h-8 text-primary-foreground" />
                 </motion.div>
 
                 {/* Title */}
                 <h3 className="text-xl md:text-2xl font-semibold text-foreground mb-4 tracking-wide">
                   {service.title}
                 </h3>
 
                 {/* Description */}
                 <p className="text-foreground/60 leading-relaxed mb-8">
                   {service.description}
                 </p>
 
                 {/* CTA */}
                 <motion.button
                   onClick={scrollToContact}
                   className="flex items-center gap-2 text-primary font-medium text-sm tracking-wider group/btn"
                   whileHover={{ x: 5 }}
                 >
                   Solicitar cotización
                   <ArrowRight className="w-4 h-4 transition-transform group-hover/btn:translate-x-1" />
                 </motion.button>
               </div>
             </motion.div>
           ))}
         </div>
       </div>
     </section>
   );
 };
 
 export default ServicesSection;