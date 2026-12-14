import LegalPage, { LegalSection } from './LegalPage';

const sections: LegalSection[] = [
  { id: 'que-son', title: '1. ¿Qué son las cookies?', paragraphs: ['Las cookies son pequeños archivos o identificadores que un sitio puede guardar en el navegador para recordar preferencias, mantener sesiones o medir el uso. También existen tecnologías similares, como almacenamiento local del navegador.'] },
  { id: 'hallazgos', title: '2. Tecnologías identificadas en el proyecto', paragraphs: ['La revisión del código no encontró Google Analytics, Meta Pixel, publicidad comportamental ni una plataforma de newsletter. El proyecto sí utiliza almacenamiento local para preferencias y control temporal de intentos del acceso interno, y Supabase puede utilizar mecanismos técnicos necesarios para autenticación y sesión. El sitio también carga fuentes desde Google Fonts y enlaza con WhatsApp e Instagram cuando el usuario activa esos enlaces.'], items: ['Necesarias o funcionales: sesión, autenticación, seguridad y preferencias técnicas.', 'Preferencias locales: datos guardados en el navegador para funciones internas, sin que el sitio los presente como una base de marketing.', 'Analíticas o marketing: no se identificaron actualmente. Si se incorporan, se actualizará esta política y se implementará el consentimiento que corresponda.'] },
  { id: 'duracion', title: '3. Duración y terceros', paragraphs: ['La duración concreta depende del proveedor y del tipo de almacenamiento. Los identificadores de Supabase, hosting, WhatsApp, Instagram o Google Fonts pueden estar sujetos a sus propias políticas. Duraciones exactas de cada proveedor: [COMPLETAR tras confirmar la configuración de producción].'] },
  { id: 'control', title: '4. Cómo controlar cookies y almacenamiento', paragraphs: ['El usuario puede eliminar o bloquear cookies y almacenamiento desde la configuración del navegador. Si bloquea mecanismos necesarios, algunas funciones —como autenticación o preferencias— pueden dejar de funcionar. Las instrucciones dependen del navegador y sistema operativo utilizado.'] },
  { id: 'consentimiento', title: '5. Consentimiento y cambios', paragraphs: ['No se incorporó un banner de consentimiento porque no se identificaron rastreadores no esenciales activos en el código auditado. Antes de activar analítica, publicidad o tecnologías similares, VALHORA deberá revisar la necesidad de consentimiento, actualizar este documento y configurar la herramienta correspondiente. Última actualización: 30 de septiembre de 2026.'] },
];

const CookiesPolicy = () => (
  <LegalPage
    title="Política de Cookies"
    description="Conoce las cookies y tecnologías de almacenamiento que puede utilizar valhora.co y cómo controlarlas desde tu navegador."
    path="/politica-de-cookies"
    intro="Esta política describe las cookies y tecnologías similares observadas en el sitio y explica cómo controlar su uso."
    sections={sections}
  />
);

export default CookiesPolicy;
