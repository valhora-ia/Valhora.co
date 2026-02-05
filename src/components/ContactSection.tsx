 import { motion } from 'framer-motion';
 import { Mail, Phone, MapPin, Send, Instagram, Clock } from 'lucide-react';
 import { useState } from 'react';
 import valhoraIcon from '@/assets/valhora-icon.png';
 import valhoraText from '@/assets/valhora-text.png';
 import { useToast } from '@/hooks/use-toast';
 
 const industries = [
   'Tecnología',
   'Salud y Bienestar',
   'Educación',
   'Comercio / Retail',
   'Servicios Profesionales',
   'Gastronomía',
   'Inmobiliario',
   'Finanzas',
   'Otro',
 ];
 
 const ContactSection = () => {
   const { toast } = useToast();
   const [formData, setFormData] = useState({
     name: '',
     company: '',
     email: '',
     phone: '',
     industry: '',
     needs: '',
   });
 
   const handleSubmit = (e: React.FormEvent) => {
     e.preventDefault();
     
     const message = `Hola VALHORA! 👋
 
 *Solicitud de Consultoría Gratuita*
 
 📋 *Datos de contacto:*
 • Nombre: ${formData.name}
 • Empresa: ${formData.company}
 • Email: ${formData.email}
 • Teléfono: ${formData.phone}
 • Industria: ${formData.industry}
 
 💬 *¿Qué necesita para su negocio?*
 ${formData.needs}
 
 Espero su respuesta. ¡Gracias!`;
 
     const encodedMessage = encodeURIComponent(message);
     const whatsappUrl = `https://wa.me/573219670853?text=${encodedMessage}`;
     
     window.open(whatsappUrl, '_blank');
     
     toast({
       title: "¡Mensaje preparado!",
       description: "Serás redirigido a WhatsApp para enviar tu solicitud.",
     });
     
     setFormData({
       name: '',
       company: '',
       email: '',
       phone: '',
       industry: '',
       needs: '',
     });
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
           <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-wider mb-6">
             <span className="text-foreground">Solicita tu </span>
             <span className="gradient-text">Consultoría Gratuita</span>
           </h2>
           <p className="text-lg text-foreground/60 max-w-2xl mx-auto">
             Cuéntanos sobre tu negocio y te ayudaremos a crear la página web perfecta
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
               {/* Name and Company */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                   <label htmlFor="name" className="block text-sm text-foreground/80 mb-2 tracking-wider">
                     Nombre completo *
                   </label>
                   <input
                     type="text"
                     id="name"
                     value={formData.name}
                     onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                     className="w-full px-4 py-3 bg-background/50 border border-white/10 rounded-xl text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 transition-colors"
                     placeholder="Tu nombre"
                     required
                   />
                 </div>
                 <div>
                   <label htmlFor="company" className="block text-sm text-foreground/80 mb-2 tracking-wider">
                     Empresa *
                   </label>
                   <input
                     type="text"
                     id="company"
                     value={formData.company}
                     onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                     className="w-full px-4 py-3 bg-background/50 border border-white/10 rounded-xl text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 transition-colors"
                     placeholder="Nombre de tu empresa"
                     required
                   />
                 </div>
               </div>
 
               {/* Email and Phone */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                   <label htmlFor="email" className="block text-sm text-foreground/80 mb-2 tracking-wider">
                     Email corporativo *
                   </label>
                   <input
                     type="email"
                     id="email"
                     value={formData.email}
                     onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                     className="w-full px-4 py-3 bg-background/50 border border-white/10 rounded-xl text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 transition-colors"
                     placeholder="tu@empresa.com"
                     required
                   />
                 </div>
                 <div>
                   <label htmlFor="phone" className="block text-sm text-foreground/80 mb-2 tracking-wider">
                     Teléfono
                   </label>
                   <input
                     type="tel"
                     id="phone"
                     value={formData.phone}
                     onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                     className="w-full px-4 py-3 bg-background/50 border border-white/10 rounded-xl text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 transition-colors"
                     placeholder="+57 300 123 4567"
                   />
                 </div>
               </div>
 
               {/* Industry */}
               <div>
                 <label htmlFor="industry" className="block text-sm text-foreground/80 mb-2 tracking-wider">
                   Industria / Sector
                 </label>
                 <select
                   id="industry"
                   value={formData.industry}
                   onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                   className="w-full px-4 py-3 bg-background/50 border border-white/10 rounded-xl text-foreground focus:outline-none focus:border-primary/50 transition-colors appearance-none cursor-pointer"
                 >
                   <option value="" className="bg-background text-foreground/50">Selecciona tu industria</option>
                   {industries.map((industry) => (
                     <option key={industry} value={industry} className="bg-background text-foreground">
                       {industry}
                     </option>
                   ))}
                 </select>
               </div>
 
               {/* Needs */}
               <div>
                 <label htmlFor="needs" className="block text-sm text-foreground/80 mb-2 tracking-wider">
                   ¿Qué necesitas para tu negocio? *
                 </label>
                 <textarea
                   id="needs"
                   value={formData.needs}
                   onChange={(e) => setFormData({ ...formData, needs: e.target.value })}
                   rows={3}
                   className="w-full px-4 py-3 bg-background/50 border border-white/10 rounded-xl text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 transition-colors resize-none"
                   placeholder="Cuéntanos sobre tu negocio y qué tipo de página web necesitas..."
                   required
                 />
               </div>
 
               <motion.button
                 type="submit"
                 className="gradient-button w-full py-4 text-sm tracking-wider text-primary-foreground flex items-center justify-center gap-2 mt-4"
                 whileHover={{ scale: 1.02 }}
                 whileTap={{ scale: 0.98 }}
               >
                 <Send className="w-4 h-4" />
                 Solicitar Consultoría Gratuita
               </motion.button>
             </form>
           </motion.div>
 
           {/* Contact Info */}
           <motion.div
             initial={{ opacity: 0, x: 30 }}
             whileInView={{ opacity: 1, x: 0 }}
             viewport={{ once: true }}
             transition={{ duration: 0.6 }}
             className="flex flex-col justify-start space-y-6"
           >
             <h3 className="text-xl font-semibold text-foreground tracking-wide">
               Información de Contacto
             </h3>
             
             <div className="space-y-4">
               <motion.a
                 href="mailto:valhora.ia@gmail.com"
                 className="flex items-center gap-4 glass-card p-4 group hover:border-primary/30 transition-colors"
                 whileHover={{ x: 5 }}
               >
                 <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 group-hover:bg-primary/20 transition-colors">
                   <Mail className="w-5 h-5 text-primary" />
                 </div>
                 <div>
                   <p className="text-sm font-medium text-foreground">Email</p>
                   <p className="text-sm text-foreground/60">valhora.ia@gmail.com</p>
                 </div>
               </motion.a>
 
               <motion.a
                 href="https://wa.me/573219670853"
                 target="_blank"
                 rel="noopener noreferrer"
                 className="flex items-center gap-4 glass-card p-4 group hover:border-primary/30 transition-colors"
                 whileHover={{ x: 5 }}
               >
                 <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 group-hover:bg-primary/20 transition-colors">
                   <Phone className="w-5 h-5 text-primary" />
                 </div>
                 <div>
                   <p className="text-sm font-medium text-foreground">WhatsApp</p>
                   <p className="text-sm text-foreground/60">+57 321 967 0853</p>
                 </div>
               </motion.a>
 
               <motion.div
                 className="flex items-center gap-4 glass-card p-4 hover:border-primary/30 transition-colors"
                 whileHover={{ x: 5 }}
               >
                 <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
                   <MapPin className="w-5 h-5 text-primary" />
                 </div>
                 <div>
                   <p className="text-sm font-medium text-foreground">Ubicación</p>
                   <p className="text-sm text-foreground/60">Bogotá, Colombia</p>
                 </div>
               </motion.div>
             </div>
 
             {/* Social Media */}
             <div className="pt-4">
               <p className="text-sm font-medium text-foreground mb-3">Síguenos</p>
               <motion.a
                 href="https://www.instagram.com/valhoracol/"
                 target="_blank"
                 rel="noopener noreferrer"
                 className="inline-flex items-center justify-center p-3 rounded-xl bg-primary/10 border border-primary/20 hover:bg-primary/20 transition-colors"
                 whileHover={{ scale: 1.1 }}
                 whileTap={{ scale: 0.95 }}
               >
                 <Instagram className="w-5 h-5 text-primary" />
               </motion.a>
             </div>
 
             {/* Business Hours */}
             <div className="glass-card p-4 mt-4">
               <div className="flex items-center gap-3 mb-2">
                 <Clock className="w-5 h-5 text-primary" />
                 <p className="text-sm font-medium text-foreground">Horario de Atención</p>
               </div>
               <p className="text-sm text-foreground/60 ml-8">Lunes a Viernes: 8:00 AM - 6:00 PM</p>
               <p className="text-sm text-foreground/60 ml-8">Sábados: 9:00 AM - 1:00 PM</p>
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
               <img src={valhoraText} alt="VALHORA" className="h-4 w-auto" />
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