import { motion } from 'framer-motion';
import { Instagram, Mail } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import valhoraIcon from '@/assets/valhora-icon.png';
import valhoraTextLogo from '@/assets/valhora-text-logo.png';

const footerLinks = {
  navegacion: [
    { name: 'Inicio', href: '#inicio' },
    { name: 'Nosotros', href: '#nosotros' },
    { name: 'Servicios', href: '#servicios' },
    { name: 'Contacto', href: '#contacto' },
  ],
  legal: [
    { name: 'Términos y Condiciones', href: '/terminos-y-condiciones' },
    { name: 'Política de Privacidad', href: '/politica-de-privacidad' },
    { name: 'Política de Cookies', href: '/politica-de-cookies' },
  ],
};

const Footer = () => {
  const navigate = useNavigate();

  const scrollToSection = (href: string) => {
    if (href.startsWith('#')) {
      const element = document.querySelector(href);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <footer className="relative pt-16 pb-8 overflow-hidden">
      {/* Top Border Glow */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-valhora-purple/50 to-transparent" />

      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent to-valhora-navy-dark/50" />

      <div className="section-container relative z-10">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">
          {/* Brand */}
          <div className="lg:col-span-2">
            <motion.a
              href="/login"
              onClick={(e) => {
                e.preventDefault();
                navigate('/login');
              }}
              className="flex items-center gap-3 mb-4 cursor-pointer w-fit"
              whileHover={{ scale: 1.02 }}
            >
              <img 
                src={valhoraIcon} 
                alt="Logo de VALHORA - Diseño web con IA" 
                className="h-10 w-auto"
                width={40}
                height={40}
                loading="lazy"
              />
              <img 
                src={valhoraTextLogo} 
                alt="VALHORA" 
                className="h-6 w-auto"
                width={120}
                height={24}
                loading="lazy"
              />
            </motion.a>
            <p className="text-muted-foreground max-w-md mb-6 leading-relaxed">
              Diseñamos páginas web inteligentes que convierten visitantes en clientes. 
              Creamos tu web con IA para impulsar tu negocio.
            </p>
            <div className="flex items-center gap-3">
              <motion.a
                href="https://www.instagram.com/valhoracol/"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-xl glass-light flex items-center justify-center hover:bg-valhora-purple/20 transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
              >
                <Instagram className="w-5 h-5 text-valhora-light-purple" />
              </motion.a>
              <motion.a
                href="mailto:valhora.ia@gmail.com"
                className="w-10 h-10 rounded-xl glass-light flex items-center justify-center hover:bg-valhora-purple/20 transition-colors"
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
              >
                <Mail className="w-5 h-5 text-valhora-light-purple" />
              </motion.a>
            </div>
          </div>

          {/* Navigation Links */}
          <div>
            <h4 className="font-semibold text-foreground mb-4">Navegación</h4>
            <ul className="space-y-3">
              {footerLinks.navegacion.map((link) => (
                <li key={link.name}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(link.href);
                    }}
                    className="text-muted-foreground hover:text-valhora-light-purple transition-colors cursor-pointer"
                  >
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Links */}
          <div>
            <h4 className="font-semibold text-foreground mb-4">Legal</h4>
            <ul className="space-y-3">
              {footerLinks.legal.map((link) => (
                <li key={link.name}>
                  <a
                    href={link.href}
                    className="text-muted-foreground hover:text-valhora-light-purple transition-colors"
                  >
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="pt-8 border-t border-border/30">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-sm text-muted-foreground text-center md:text-left">
              © 2026 VALHORA. Todos los derechos reservados.
            </p>
            <p className="text-sm text-muted-foreground">
              Automatiza. Escala. Trasciende.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
