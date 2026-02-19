import { motion } from 'framer-motion';
import valhoraIcon from '@/assets/valhora-icon.png';

const WhatsAppButton = () => {
  return (
    <motion.a
      href="https://wa.me/573219670853?text=Hola%2C%20quiero%20más%20información"
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-gradient-valhora flex items-center justify-center shadow-lg hover:shadow-valhora-purple/40 transition-shadow"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 1, type: 'spring', stiffness: 200 }}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.9 }}
    >
      <img src={valhoraIcon} alt="Contactar por WhatsApp" className="w-9 h-9 object-contain" />
    </motion.a>
  );
};

export default WhatsAppButton;
