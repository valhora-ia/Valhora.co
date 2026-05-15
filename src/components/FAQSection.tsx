import { motion } from 'framer-motion';
import GradientText from '@/components/GradientText';
import { useInView } from 'framer-motion';
import { useRef } from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const faqs = [
  {
    question: '¿Qué incluye el servicio de diseño web con IA?',
    answer: 'Nuestro servicio incluye análisis de tu negocio, diseño personalizado con inteligencia artificial, desarrollo responsive, optimización SEO, integración con redes sociales y WhatsApp, y soporte post-lanzamiento. Todo orientado a convertir visitantes en clientes reales.',
  },
  {
    question: '¿Cuánto tiempo tarda en estar lista mi página web?',
    answer: 'Dependiendo de la complejidad del proyecto, una página web profesional puede estar lista entre 5 y 15 días hábiles. Proyectos más complejos con funcionalidades especiales pueden tomar hasta 30 días.',
  },
  {
    question: '¿Puedo usar mi propio dominio?',
    answer: 'Sí, puedes conectar tu dominio existente o te ayudamos a registrar uno nuevo. Nos encargamos de toda la configuración técnica para que tu sitio esté disponible en tu dominio personalizado.',
  },
  {
    question: '¿Qué pasa si necesito cambios después del lanzamiento?',
    answer: 'Ofrecemos planes de mantenimiento y soporte continuo. Puedes solicitar cambios menores sin costo adicional durante el primer mes. Para actualizaciones mayores, ofrecemos paquetes de mantenimiento mensuales.',
  },
  {
    question: '¿Qué es una página web inteligente?',
    answer: 'Una página web inteligente utiliza inteligencia artificial para optimizar la experiencia del usuario, personalizar el contenido, mejorar la conversión y adaptarse al comportamiento de tus visitantes. Esto se traduce en más clientes y mejores resultados para tu negocio.',
  },
  {
    question: '¿Trabajan con negocios fuera de Bogotá?',
    answer: 'Sí, trabajamos con empresas en toda Colombia de forma remota. Atendemos clientes en Medellín, Cali, Barranquilla, Cartagena y cualquier ciudad del país. Nuestro proceso es 100% digital.',
  },
  {
    question: '¿Cómo funciona la consultoría gratuita?',
    answer: 'Agenda una llamada o escríbenos por WhatsApp. Analizamos tu negocio, tu competencia y tus objetivos. Te presentamos una propuesta personalizada sin compromiso, con estrategia, timeline y presupuesto claro.',
  },
  {
    question: '¿Qué resultados puedo esperar?',
    answer: 'Nuestros clientes reportan en promedio un aumento del 40-60% en consultas recibidas y un incremento significativo en la percepción profesional de su marca. Cada proyecto incluye métricas de seguimiento para medir resultados.',
  },
];

const FAQSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });

  return (
    <section id="faq" className="py-24 lg:py-32 relative overflow-hidden">
      <div className="section-container relative z-10" ref={ref}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-6">
            <span className="text-foreground">Preguntas </span>
            <GradientText>Frecuentes</GradientText>
          </h2>
          <p className="text-lg text-muted-foreground">
            Resolvemos tus dudas sobre diseño web con inteligencia artificial
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="max-w-3xl mx-auto"
        >
          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem
                key={index}
                value={`item-${index}`}
                className="glass rounded-2xl px-6 border-none"
              >
                <AccordionTrigger className="text-left text-foreground font-medium hover:no-underline py-5">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-5 leading-relaxed">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>
      </div>
    </section>
  );
};

export default FAQSection;
