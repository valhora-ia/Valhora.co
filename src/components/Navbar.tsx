 import { useState, useEffect } from 'react';
 import { motion } from 'framer-motion';
 import { Menu, X } from 'lucide-react';
 import valhoraIcon from '@/assets/valhora-icon.png';
import valhoraText from '@/assets/valhora-text.png';
 
 const navItems = [
   { name: 'INICIO', href: '#inicio' },
   { name: 'NOSOTROS', href: '#nosotros' },
   { name: 'SERVICIOS', href: '#servicios' },
 ];
 
 const Navbar = () => {
   const [isScrolled, setIsScrolled] = useState(false);
   const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
   const [activeSection, setActiveSection] = useState('inicio');
 
   useEffect(() => {
     const handleScroll = () => {
       setIsScrolled(window.scrollY > 50);
       
       // Determine active section
       const sections = ['inicio', 'nosotros', 'servicios', 'contacto'];
       for (const section of sections.reverse()) {
         const element = document.getElementById(section);
         if (element) {
           const rect = element.getBoundingClientRect();
           if (rect.top <= 100) {
             setActiveSection(section);
             break;
           }
         }
       }
     };
 
     window.addEventListener('scroll', handleScroll);
     return () => window.removeEventListener('scroll', handleScroll);
   }, []);
 
   const scrollToSection = (href: string) => {
     const element = document.querySelector(href);
     if (element) {
       element.scrollIntoView({ behavior: 'smooth' });
     }
     setIsMobileMenuOpen(false);
   };
 
   return (
     <motion.nav
       initial={{ y: -100 }}
       animate={{ y: 0 }}
       transition={{ duration: 0.5, ease: 'easeOut' }}
       className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
         isScrolled ? 'glass-navbar-solid' : 'glass-navbar'
       }`}
     >
       <div className="container mx-auto px-6 py-4">
         <div className="flex items-center justify-between">
           {/* Logo */}
           <motion.a
             href="#inicio"
             onClick={(e) => {
               e.preventDefault();
               scrollToSection('#inicio');
             }}
             className="flex items-center gap-3"
             whileHover={{ scale: 1.02 }}
           >
             <img src={valhoraIcon} alt="VALHORA" className="h-10 w-auto" />
              <img src={valhoraText} alt="VALHORA" className="h-5 w-auto hidden sm:block" />
           </motion.a>
 
           {/* Desktop Navigation */}
           <div className="hidden md:flex items-center gap-8">
             {navItems.map((item) => (
               <motion.a
                 key={item.name}
                 href={item.href}
                 onClick={(e) => {
                   e.preventDefault();
                   scrollToSection(item.href);
                 }}
                 className={`relative text-sm tracking-wider transition-colors duration-300 ${
                   activeSection === item.href.slice(1)
                     ? 'text-primary'
                     : 'text-foreground/80 hover:text-foreground'
                 }`}
                 whileHover={{ y: -2 }}
               >
                 {item.name}
                 {activeSection === item.href.slice(1) && (
                   <motion.div
                     layoutId="activeNav"
                     className="absolute -bottom-1 left-0 right-0 h-0.5 bg-gradient-to-r from-primary to-secondary"
                   />
                 )}
               </motion.a>
             ))}
             
             {/* CTA Button */}
             <motion.a
               href="#contacto"
               onClick={(e) => {
                 e.preventDefault();
                 scrollToSection('#contacto');
               }}
               className="gradient-button px-6 py-2.5 text-sm tracking-wider text-primary-foreground"
               whileHover={{ scale: 1.05 }}
               whileTap={{ scale: 0.98 }}
             >
               CONTACTO
             </motion.a>
           </div>
 
           {/* Mobile Menu Button */}
           <motion.button
             className="md:hidden text-foreground p-2"
             onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
             whileTap={{ scale: 0.95 }}
           >
             {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
           </motion.button>
         </div>
 
         {/* Mobile Menu */}
         {isMobileMenuOpen && (
           <motion.div
             initial={{ opacity: 0, height: 0 }}
             animate={{ opacity: 1, height: 'auto' }}
             exit={{ opacity: 0, height: 0 }}
             className="md:hidden mt-4 pb-4"
           >
             <div className="flex flex-col gap-4">
               {navItems.map((item) => (
                 <a
                   key={item.name}
                   href={item.href}
                   onClick={(e) => {
                     e.preventDefault();
                     scrollToSection(item.href);
                   }}
                   className={`text-sm tracking-wider py-2 ${
                     activeSection === item.href.slice(1)
                       ? 'text-primary'
                       : 'text-foreground/80'
                   }`}
                 >
                   {item.name}
                 </a>
               ))}
               <a
                 href="#contacto"
                 onClick={(e) => {
                   e.preventDefault();
                   scrollToSection('#contacto');
                 }}
                 className="gradient-button px-6 py-2.5 text-sm tracking-wider text-primary-foreground text-center mt-2"
               >
                 CONTACTO
               </a>
             </div>
           </motion.div>
         )}
       </div>
     </motion.nav>
   );
 };
 
 export default Navbar;