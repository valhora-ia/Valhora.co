 import { motion } from 'framer-motion';
 import { Mail, Phone, MapPin, Send } from 'lucide-react';
 import { useState } from 'react';
 import valhoraIcon from '@/assets/valhora-icon.png';
 
 const ContactSection = () => {
   const [formData, setFormData] = useState({
     name: '',
     email: '',
     message: '',
   });
 
   const handleSubmit = (e: React.FormEvent) => {
     e.preventDefault();
     // Handle form submission
     console.log('Form submitted:', formData);
     // Reset form
     setFormData({ name: '', email: '', message: '' });
   };
 
   return (
     <section id="contacto" className="relative py-24 md:py-32 px-6">
       <div className="container mx-auto max-w-5xl relative z-10">
         {/* CTA Header */}
         <motion.div
           initial={{ opacity: 0, y: 30 }}
           whileInView={{ opacity: 1, y: 0 }}
           viewport={{ once: true, margin: '-100px' }}
           transition={{ duration: 0.6 }}
           className="text-center mb-16"
         >
           <h2 className="section-title mb-6">
             <span className="text-foreground">¿Listo para llevar tu negocio al </span>
             <span className="gradient-text">siguiente nivel</span>
             <span className="text-foreground">?</span>
           </h2>
           <p className="text-lg text-foreground/60 max-w-2xl mx-auto">
             Agenda una consultoría gratuita y descubre cómo podemos ayudarte.
           </p>
         </motion.div>
 
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
           {/* Contact Form */}
           <motion.div
             initial={{ opacity: 0, x: -30 }}
             whileInView={{ opacity: 1, x: 0 }}
             viewport={{ once: true }}
             transition={{ duration: 0.6 }}
             className="glass-card p-8"
           >
             <form onSubmit={handleSubmit} className="space-y-6">
               <div>
                 <label
                   htmlFor="name"
                   className="block text-sm text-foreground/80 mb-2 tracking-wider"
                 >
                   NOMBRE
                 </label>
                 <input
                   type="text"
                   id="name"
                   value={formData.name}
                   onChange={(e) =>
                     setFormData({ ...formData, name: e.target.value })
                   }
                   className="w-full px-4 py-3 bg-background/50 border border-white/10 rounded-xl text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 transition-colors"
                   placeholder="Tu nombre"
                   required
                 />
               </div>
 
               <div>
                 <label
                   htmlFor="email"
                   className="block text-sm text-foreground/80 mb-2 tracking-wider"
                 >
                   EMAIL
                 </label>
                 <input
                   type="email"
                   id="email"
                   value={formData.email}
                   onChange={(e) =>
                     setFormData({ ...formData, email: e.target.value })
                   }
                   className="w-full px-4 py-3 bg-background/50 border border-white/10 rounded-xl text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 transition-colors"
                   placeholder="tu@email.com"
                   required
                 />
               </div>
 
               <div>
                 <label
                   htmlFor="message"
                   className="block text-sm text-foreground/80 mb-2 tracking-wider"
                 >
                   MENSAJE
                 </label>
                 <textarea
                   id="message"
                   value={formData.message}
                   onChange={(e) =>
                     setFormData({ ...formData, message: e.target.value })
                   }
                   rows={4}
                   className="w-full px-4 py-3 bg-background/50 border border-white/10 rounded-xl text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 transition-colors resize-none"
                   placeholder="Cuéntanos sobre tu proyecto..."
                   required
                 />
               </div>
 
               <motion.button
                 type="submit"
                 className="gradient-button w-full py-4 text-sm tracking-wider text-primary-foreground flex items-center justify-center gap-2"
                 whileHover={{ scale: 1.02 }}
                 whileTap={{ scale: 0.98 }}
               >
                 Enviar mensaje
                 <Send className="w-4 h-4" />
               </motion.button>
             </form>
           </motion.div>
 
           {/* Contact Info */}
           <motion.div
             initial={{ opacity: 0, x: 30 }}
             whileInView={{ opacity: 1, x: 0 }}
             viewport={{ once: true }}
             transition={{ duration: 0.6 }}
             className="flex flex-col justify-center space-y-8"
           >
             <div className="space-y-6">
               <motion.a
                 href="mailto:hola@valhora.com"
                 className="flex items-center gap-4 glass-card p-4 group"
                 whileHover={{ x: 5 }}
               >
                 <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 group-hover:bg-primary/20 transition-colors">
                   <Mail className="w-5 h-5 text-primary" />
                 </div>
                 <div>
                   <p className="text-xs text-foreground/50 tracking-wider mb-1">
                     EMAIL
                   </p>
                   <p className="text-foreground">hola@valhora.com</p>
                 </div>
               </motion.a>
 
               <motion.a
                 href="tel:+521234567890"
                 className="flex items-center gap-4 glass-card p-4 group"
                 whileHover={{ x: 5 }}
               >
                 <div className="p-3 rounded-xl bg-secondary/10 border border-secondary/20 group-hover:bg-secondary/20 transition-colors">
                   <Phone className="w-5 h-5 text-secondary" />
                 </div>
                 <div>
                   <p className="text-xs text-foreground/50 tracking-wider mb-1">
                     TELÉFONO
                   </p>
                   <p className="text-foreground">+52 123 456 7890</p>
                 </div>
               </motion.a>
 
               <motion.div
                 className="flex items-center gap-4 glass-card p-4"
                 whileHover={{ x: 5 }}
               >
                 <div className="p-3 rounded-xl bg-accent/10 border border-accent/20">
                   <MapPin className="w-5 h-5 text-accent" />
                 </div>
                 <div>
                   <p className="text-xs text-foreground/50 tracking-wider mb-1">
                     UBICACIÓN
                   </p>
                   <p className="text-foreground">Ciudad de México, MX</p>
                 </div>
               </motion.div>
             </div>
           </motion.div>
         </div>
 
         {/* Footer */}
         <motion.footer
           initial={{ opacity: 0 }}
           whileInView={{ opacity: 1 }}
           viewport={{ once: true }}
           transition={{ duration: 0.6, delay: 0.3 }}
           className="mt-24 pt-12 border-t border-white/10"
         >
           <div className="flex flex-col md:flex-row items-center justify-between gap-6">
             <div className="flex items-center gap-3">
               <img src={valhoraIcon} alt="VALHORA" className="h-8 w-auto" />
               <span className="text-lg font-bold tracking-widest text-foreground">
                 VALHORA
               </span>
             </div>
 
             <div className="flex items-center gap-6 text-sm text-foreground/50">
               <a href="#" className="hover:text-foreground transition-colors">
                 Términos
               </a>
               <a href="#" className="hover:text-foreground transition-colors">
                 Privacidad
               </a>
             </div>
 
             <p className="text-sm text-foreground/50">
               © 2026 VALHORA. Todos los derechos reservados.
             </p>
           </div>
         </motion.footer>
       </div>
     </section>
   );
 };
 
 export default ContactSection;