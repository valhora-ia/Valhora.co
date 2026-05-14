import { motion } from 'framer-motion';
import GradientText from '@/components/GradientText';
import { useInView } from 'framer-motion';
import { useRef, useState } from 'react';
import { Send, Mail, Phone, MapPin, Instagram, CheckCircle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useToast } from '@/hooks/use-toast';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(100),
  company: z.string().trim().min(2, 'El nombre de la empresa es requerido').max(100),
  email: z.string().trim().email('Correo electrónico inválido').max(255),
  phone: z.string().optional(),
  industry: z.string().optional(),
  message: z.string().trim().min(10, 'El mensaje debe tener al menos 10 caracteres').max(1000),
});

type ContactFormData = z.infer<typeof contactSchema>;

const industries = [
  'Selecciona tu industria',
  'Clínica / Consultorio Médico',
  'Inmobiliaria',
  'Spa / Centro de Estética',
  'Restaurante / Hostelería',
  'Gimnasio / Fitness',
  'Asesoría Legal',
  'Agencia de Marketing',
  'Otro',
];

const ContactSection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const [isSuccess, setIsSuccess] = useState(false);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
  });

  const onSubmit = (data: ContactFormData) => {
    const lines = [
      'Hola, quiero solicitar una consultoría gratuita.',
      '',
      `Nombre: ${data.name}`,
      `Empresa: ${data.company}`,
      `Email: ${data.email}`,
    ];
    if (data.phone) lines.push(`Teléfono: ${data.phone}`);
    if (data.industry) lines.push(`Industria: ${data.industry}`);
    lines.push('', `Mensaje: ${data.message}`);

    const message = encodeURIComponent(lines.join('\n'));
    window.open(`https://wa.me/573219670853?text=${message}`, '_blank');

    toast({
      title: '¡Redirigido a WhatsApp!',
      description: 'Completa el envío del mensaje en WhatsApp.',
    });

    reset();
    setIsSuccess(true);
    setTimeout(() => setIsSuccess(false), 3000);
  };

  return (
    <section id="contacto" className="py-24 lg:py-32 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <div 
          className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full blur-3xl opacity-15"
          style={{
            background: 'radial-gradient(circle, hsl(var(--valhora-purple) / 0.4) 0%, transparent 70%)',
          }}
        />
        <div 
          className="absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full blur-3xl opacity-15"
          style={{
            background: 'radial-gradient(circle, hsl(var(--valhora-blue) / 0.4) 0%, transparent 70%)',
          }}
        />
      </div>

      <div className="section-container relative z-10" ref={ref}>
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center max-w-3xl mx-auto mb-16"
        >
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-6">
            <span className="text-foreground">Solicita tu </span>
            <GradientText>Consultoría Gratuita</GradientText>
          </h2>
          <p className="text-lg text-muted-foreground">
            Cuéntanos sobre tu negocio y te ayudaremos a crear la página web perfecta
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Form */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-3"
          >
            <div className="glass rounded-3xl p-6 lg:p-10">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* Name */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Nombre completo *
                    </label>
                    <input
                      {...register('name')}
                      type="text"
                      placeholder="Tu nombre"
                      className="w-full input-glass rounded-xl px-4 py-3 text-foreground placeholder:text-muted-foreground"
                    />
                    {errors.name && (
                      <p className="text-red-400 text-sm mt-1">{errors.name.message}</p>
                    )}
                  </div>

                  {/* Company */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Empresa *
                    </label>
                    <input
                      {...register('company')}
                      type="text"
                      placeholder="Nombre de tu empresa"
                      className="w-full input-glass rounded-xl px-4 py-3 text-foreground placeholder:text-muted-foreground"
                    />
                    {errors.company && (
                      <p className="text-red-400 text-sm mt-1">{errors.company.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Email corporativo *
                    </label>
                    <input
                      {...register('email')}
                      type="email"
                      placeholder="tu@empresa.com"
                      className="w-full input-glass rounded-xl px-4 py-3 text-foreground placeholder:text-muted-foreground"
                    />
                    {errors.email && (
                      <p className="text-red-400 text-sm mt-1">{errors.email.message}</p>
                    )}
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Teléfono
                    </label>
                    <input
                      {...register('phone')}
                      type="tel"
                      placeholder="+57 300 123 4567"
                      className="w-full input-glass rounded-xl px-4 py-3 text-foreground placeholder:text-muted-foreground"
                    />
                  </div>
                </div>

                {/* Industry */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Industria / Sector
                  </label>
                  <select
                    {...register('industry')}
                    className="w-full input-glass rounded-xl px-4 py-3 text-foreground bg-transparent appearance-none cursor-pointer"
                  >
                    {industries.map((industry) => (
                      <option 
                        key={industry} 
                        value={industry === 'Selecciona tu industria' ? '' : industry}
                        className="bg-valhora-navy text-foreground"
                      >
                        {industry}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Message */}
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    ¿Qué necesitas para tu negocio? *
                  </label>
                  <textarea
                    {...register('message')}
                    rows={4}
                    placeholder="Cuéntanos sobre tu negocio y qué tipo de página web necesitas..."
                    className="w-full input-glass rounded-xl px-4 py-3 text-foreground placeholder:text-muted-foreground resize-none"
                  />
                  {errors.message && (
                    <p className="text-red-400 text-sm mt-1">{errors.message.message}</p>
                  )}
                </div>

                {/* Submit Button */}
                <motion.button
                  type="submit"
                  disabled={isSuccess}
                  className="w-full btn-gradient py-4 rounded-xl text-base font-semibold flex items-center justify-center gap-2 disabled:opacity-70"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {isSuccess ? (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      ¡Redirigido a WhatsApp!
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Solicitar Consultoría Gratuita
                    </>
                  )}
                </motion.button>
              </form>
            </div>
          </motion.div>

          {/* Contact Info */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="lg:col-span-2"
          >
            <div className="glass rounded-3xl p-6 lg:p-8 h-full flex flex-col">
              <h3 className="text-2xl font-bold text-foreground mb-6">
                Información de Contacto
              </h3>

              <div className="space-y-6 flex-1">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-valhora flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Email</p>
                    <a href="mailto:valhora.ia@gmail.com" className="text-muted-foreground hover:text-valhora-light-purple transition-colors">
                      valhora.ia@gmail.com
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-valhora flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">WhatsApp</p>
                    <a href="https://wa.me/573219670853" target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-valhora-light-purple transition-colors">
                      +57 321 967 0853
                    </a>
                  </div>
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-valhora flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Ubicación</p>
                    <p className="text-muted-foreground">
                      Bogotá, Colombia
                    </p>
                  </div>
                </div>
              </div>

              {/* Social Links */}
              <div className="mt-8 pt-6 border-t border-border/30">
                <p className="text-sm font-medium text-foreground mb-4">Síguenos</p>
                <div className="flex gap-3">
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
                </div>
              </div>

              {/* Office Hours */}
              <div className="mt-6 p-4 glass-light rounded-xl">
                <p className="text-sm font-medium text-foreground mb-1">Horario de Atención</p>
                <p className="text-sm text-muted-foreground">Lunes a Viernes: 8:00 AM - 6:00 PM</p>
                <p className="text-sm text-muted-foreground">Sábados: 9:00 AM - 1:00 PM</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
