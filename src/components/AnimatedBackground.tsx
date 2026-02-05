 import { motion } from 'framer-motion';
 
 const AnimatedBackground = () => {
   return (
     <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
       {/* Base gradient */}
       <div className="absolute inset-0 bg-gradient-to-b from-background via-background to-valhora-navy-secondary" />
       
       {/* Animated orbs */}
       <motion.div
         className="orb orb-purple w-[600px] h-[600px] -top-[200px] -left-[200px]"
         animate={{
           x: [0, 50, -30, 0],
           y: [0, -40, 20, 0],
           scale: [1, 1.1, 0.95, 1],
         }}
         transition={{
           duration: 20,
           repeat: Infinity,
           ease: 'easeInOut',
         }}
       />
       
       <motion.div
         className="orb orb-blue w-[500px] h-[500px] top-[20%] -right-[150px]"
         animate={{
           x: [0, -40, 30, 0],
           y: [0, 50, -30, 0],
           scale: [1, 0.9, 1.1, 1],
         }}
         transition={{
           duration: 18,
           repeat: Infinity,
           ease: 'easeInOut',
           delay: 2,
         }}
       />
       
       <motion.div
         className="orb orb-purple w-[400px] h-[400px] top-[50%] left-[10%]"
         animate={{
           x: [0, 30, -20, 0],
           y: [0, -30, 40, 0],
           scale: [1, 1.05, 0.98, 1],
         }}
         transition={{
           duration: 22,
           repeat: Infinity,
           ease: 'easeInOut',
           delay: 4,
         }}
       />
       
       <motion.div
         className="orb orb-blue w-[550px] h-[550px] bottom-[10%] right-[20%]"
         animate={{
           x: [0, -60, 40, 0],
           y: [0, 30, -50, 0],
           scale: [1, 0.95, 1.08, 1],
         }}
         transition={{
           duration: 25,
           repeat: Infinity,
           ease: 'easeInOut',
           delay: 1,
         }}
       />
       
       <motion.div
         className="orb orb-purple w-[300px] h-[300px] bottom-[30%] left-[30%]"
         animate={{
           x: [0, 40, -30, 0],
           y: [0, -40, 20, 0],
         }}
         transition={{
           duration: 17,
           repeat: Infinity,
           ease: 'easeInOut',
           delay: 3,
         }}
       />
       
       {/* Subtle grid overlay */}
       <div 
         className="absolute inset-0 opacity-[0.02]"
         style={{
           backgroundImage: `
             linear-gradient(rgba(188, 187, 242, 0.5) 1px, transparent 1px),
             linear-gradient(90deg, rgba(188, 187, 242, 0.5) 1px, transparent 1px)
           `,
           backgroundSize: '100px 100px',
         }}
       />
     </div>
   );
 };
 
 export default AnimatedBackground;