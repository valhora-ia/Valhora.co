import LegalPage, { LegalSection } from './LegalPage';

const sections: LegalSection[] = [
  {
    id: 'responsable',
    title: '1. Responsable del tratamiento',
    paragraphs: [
      'El responsable identificado públicamente en el sitio es VALHORA, empresa dedicada al diseño y desarrollo de páginas web, automatización y soluciones con inteligencia artificial para negocios.',
      'Razón social o nombre legal: [COMPLETAR]. NIT o documento de identificación: [COMPLETAR]. Dirección de notificación judicial: [COMPLETAR]. Ciudad y país: Bogotá, Colombia. Correo para asuntos de datos personales: valhora.ia@gmail.com. Teléfono/WhatsApp: +57 321 967 0853.',
    ],
  },
  {
    id: 'datos',
    title: '2. Datos personales que podemos recolectar',
    paragraphs: ['Según las funcionalidades visibles en el proyecto, podemos recibir o tratar los siguientes datos:'],
    items: [
      'Nombre, nombre de empresa, correo electrónico, teléfono, industria o sector y el contenido del mensaje enviado desde el formulario de contacto.',
      'El contenido que una persona escriba voluntariamente en el chat de IA VAL, junto con los datos técnicos necesarios para atender la solicitud.',
      'Datos de autenticación y cuenta de usuarios autorizados del panel interno de pipeline, gestionados mediante Supabase Auth.',
      'Datos técnicos básicos que puedan generar el navegador, el hosting, Supabase, WhatsApp o proveedores de fuentes externas al cargar o utilizar sus servicios.',
    ],
  },
  {
    id: 'finalidades',
    title: '3. Finalidades del tratamiento',
    items: [
      'Responder solicitudes de contacto, consultoría, cotización o información comercial.',
      'Contactar al interesado por WhatsApp, correo electrónico o teléfono cuando el interesado lo solicite o proporcione esos datos para ese fin.',
      'Prestar, mantener, proteger y mejorar el sitio, el chat de IA y las funcionalidades internas de gestión.',
      'Gestionar autenticación, control de acceso, seguridad, prevención de abuso y atención de incidentes.',
      'Cumplir obligaciones legales, atender requerimientos de autoridades y ejercer o defender derechos.',
    ],
  },
  {
    id: 'autorizacion',
    title: '4. Autorización y bases del tratamiento',
    paragraphs: [
      'En Colombia, el tratamiento de datos personales se realizará conforme a la Ley 1581 de 2012 y sus normas reglamentarias. Cuando la ley lo exija, solicitaremos autorización previa, expresa e informada. El suministro de datos no sensibles es voluntario, pero algunos datos son necesarios para responder una solicitud concreta.',
      'El sitio no solicita datos sensibles ni datos de niños, niñas o adolescentes como requisito. Si una persona los incluye voluntariamente en un mensaje, deberá abstenerse de hacerlo salvo que exista una finalidad legítima y autorización aplicable.',
    ],
  },
  {
    id: 'derechos',
    title: '5. Derechos del titular y procedimiento',
    paragraphs: [
      'El titular puede conocer, actualizar, rectificar y solicitar prueba de la autorización; ser informado sobre el uso de sus datos; presentar quejas ante la Superintendencia de Industria y Comercio; revocar la autorización y solicitar la supresión cuando proceda; y acceder gratuitamente a sus datos personales.',
      'Las consultas o reclamos deben enviarse a valhora.ia@gmail.com indicando el nombre del titular, la solicitud concreta y los datos necesarios para verificar la identidad. Las consultas y reclamos se atenderán dentro de los términos previstos por la Ley 1581 de 2012 y el Decreto 1074 de 2015. Si se requiere información adicional, se solicitará por el mismo canal.',
    ],
  },
  {
    id: 'terceros',
    title: '6. Encargados, terceros y transferencias',
    paragraphs: [
      'El sitio utiliza o puede utilizar proveedores tecnológicos para hosting, autenticación, base de datos, funciones serverless y procesamiento de solicitudes de IA. El formulario abre WhatsApp para que el usuario decida si envía el mensaje al número de VALHORA; WhatsApp aplicará sus propios términos y política de privacidad.',
      'La función de chat utiliza servicios de Supabase y el gateway de IA de Lovable para procesar los mensajes necesarios para generar respuestas. Estos proveedores pueden operar infraestructura fuera de Colombia. VALHORA deberá verificar y documentar las condiciones contractuales, garantías y transferencias internacionales aplicables antes de ampliar el tratamiento.',
      'No se identificaron en el código integraciones activas de Google Analytics, Meta Pixel, pasarelas de pago o newsletter. Si se agregan, esta política deberá actualizarse antes de activarlas.',
    ],
  },
  {
    id: 'seguridad',
    title: '7. Seguridad y conservación',
    paragraphs: [
      'Se aplican medidas razonables de seguridad técnica y organizativa, incluyendo control de acceso para el panel interno, autenticación gestionada por Supabase y validación de entradas en el chat. Ningún sistema conectado a Internet puede garantizar seguridad absoluta.',
      'Los datos se conservarán durante el tiempo necesario para cumplir la finalidad informada, mantener soportes de relaciones comerciales, atender obligaciones legales y resolver controversias. El plazo concreto de cada base de datos: [COMPLETAR].',
    ],
  },
  {
    id: 'rnbd',
    title: '8. Registro Nacional de Bases de Datos',
    paragraphs: ['La obligación de inscripción en el RNBD depende de la calidad del responsable, el tamaño de la entidad y las condiciones previstas en la regulación vigente. VALHORA debe confirmar con su asesor si está obligada a inscribir sus bases de datos y, si aplica, mantener actualizado el registro.'],
  },
  {
    id: 'cambios',
    title: '9. Cambios y contacto',
    paragraphs: ['Esta política puede actualizarse para reflejar cambios legales, tecnológicos o funcionales. La fecha de actualización será visible al inicio del documento. Para ejercer derechos o formular preguntas, está disponible valhora.ia@gmail.com.'],
  },
];

const PrivacyPolicy = () => (
  <LegalPage
    title="Política de Privacidad y Tratamiento de Datos Personales"
    description="Conoce cómo VALHORA recolecta, usa, protege y conserva datos personales en su sitio web y servicios digitales."
    path="/politica-de-privacidad"
    intro="Esta política explica el tratamiento de datos personales realizado a través de valhora.co, sus formularios, el chat de IA y las funcionalidades internas relacionadas."
    sections={sections}
  />
);

export default PrivacyPolicy;
