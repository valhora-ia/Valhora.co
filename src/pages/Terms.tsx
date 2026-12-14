import LegalPage, { LegalSection } from './LegalPage';

const sections: LegalSection[] = [
  { id: 'objeto', title: '1. Objeto y aceptación', paragraphs: ['Estos Términos regulan el acceso y uso de valhora.co, su contenido, el chat de IA, el formulario de contacto y los enlaces a servicios de terceros. Al navegar o usar el sitio, el usuario acepta estos Términos en lo que resulte aplicable. Si no está de acuerdo, debe abstenerse de utilizar las funcionalidades correspondientes.'] },
  { id: 'servicios', title: '2. Servicios ofrecidos', paragraphs: ['VALHORA presenta servicios de diseño y desarrollo web con inteligencia artificial, landing pages, sitios corporativos, comercio electrónico, automatización empresarial, chatbots, sistemas de gestión, branding, SEO, marketing digital y consultoría tecnológica. La información del sitio es descriptiva y una propuesta comercial solo será vinculante cuando exista una cotización o contrato aceptado por las partes.'] },
  { id: 'usuario', title: '3. Obligaciones del usuario', items: ['Usar el sitio de forma lícita y respetuosa.', 'Proporcionar información veraz cuando solicite contacto o servicios.', 'No intentar acceder sin autorización al panel interno ni interferir con la seguridad o disponibilidad del sitio.', 'No introducir código malicioso, automatizar abusivamente solicitudes ni utilizar el chat para actividades ilícitas.', 'No enviar datos sensibles, secretos empresariales o datos de terceros sin contar con autorización y una finalidad legítima.'] },
  { id: 'ia', title: '4. Chat y herramientas de inteligencia artificial', paragraphs: ['El chat VAL puede generar respuestas automatizadas orientativas. No constituye asesoría legal, financiera, médica ni garantía de resultados. El usuario debe verificar cualquier información importante antes de tomar decisiones y no debe compartir contraseñas, claves, información financiera o datos sensibles. VALHORA puede aplicar límites razonables para prevenir abuso y proteger el servicio.'] },
  { id: 'propiedad', title: '5. Propiedad intelectual', paragraphs: ['La marca VALHORA, sus logotipos, textos, diseños, código, animaciones, imágenes y demás contenidos del sitio pertenecen a VALHORA o a sus licenciantes, salvo indicación contraria. Se permite el uso personal e informativo del sitio; no se permite copiar, distribuir, modificar, extraer o explotar el contenido sin autorización escrita, excepto cuando la ley lo permita.'] },
  { id: 'comercial', title: '6. Cotizaciones, pagos y reembolsos', paragraphs: ['Este sitio no muestra un flujo de compra, precios finales, pasarela de pago ni contratación automática. Los precios, alcance, entregables, impuestos, facturación, cronograma, cancelaciones, reembolsos y, cuando proceda, derecho de retracto, se definirán en la propuesta o contrato aplicable antes de iniciar el servicio. Los campos pendientes para contratación electrónica: [COMPLETAR].'] },
  { id: 'terceros', title: '7. Enlaces y servicios de terceros', paragraphs: ['El sitio enlaza con WhatsApp, Instagram, fuentes de Google, Supabase, servicios de Lovable y otros proveedores técnicos. Esos servicios tienen sus propios términos, disponibilidad y políticas de privacidad. VALHORA no controla las prácticas de terceros ni responde por cambios, interrupciones o contenidos externos.'] },
  { id: 'responsabilidad', title: '8. Disponibilidad y responsabilidad', paragraphs: ['VALHORA procura mantener el sitio disponible y actualizado, pero no garantiza que sea ininterrumpido, libre de errores o compatible con todos los dispositivos. En la medida permitida por la ley, VALHORA no será responsable por daños derivados de uso indebido, indisponibilidad de terceros, decisiones tomadas únicamente con base en contenido automatizado o información suministrada por el usuario.'] },
  { id: 'suspension', title: '9. Suspensión o terminación', paragraphs: ['VALHORA puede limitar o suspender el acceso a funcionalidades internas cuando sea necesario para proteger la seguridad, cumplir la ley, investigar abuso o atender una obligación contractual. La suspensión no afecta los derechos que correspondan al usuario por ley o contrato.'] },
  { id: 'ley', title: '10. Ley aplicable y contacto', paragraphs: ['Estos Términos se interpretan conforme a las leyes de Colombia, incluyendo las normas aplicables de protección al consumidor y comercio electrónico. Las partes procurarán resolver de buena fe cualquier diferencia y conservarán los mecanismos legales de reclamación y autoridad competente. Titular legal: [COMPLETAR]. Dirección de notificación judicial: [COMPLETAR]. Correo: valhora.ia@gmail.com.'] },
  { id: 'cambios', title: '11. Modificaciones', paragraphs: ['VALHORA puede actualizar estos Términos para reflejar cambios del sitio, los servicios o la regulación. La versión vigente será la publicada en esta URL y mostrará su fecha de actualización.'] },
];

const Terms = () => (
  <LegalPage
    title="Términos y Condiciones de Uso"
    description="Consulta los términos que regulan el uso de valhora.co, sus contenidos, formularios, chat de IA y servicios digitales."
    path="/terminos-y-condiciones"
    intro="Estos términos describen las reglas de uso de valhora.co y el alcance general de los servicios que VALHORA presenta a sus visitantes y potenciales clientes."
    sections={sections}
  />
);

export default Terms;
