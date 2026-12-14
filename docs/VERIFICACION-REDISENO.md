# Verificación del rediseño de Valhora

19 de octubre de 2026. Fuente visual: identidad existente de Valhora Webforms y dirección documentada en [REDISENO-VALHORA.md](./REDISENO-VALHORA.md).

La ampliación posterior que aplica la investigación de referencias, sus pruebas y capturas actuales se documenta en [EXPERIENCIA-REFERENCIAS.md](./EXPERIENCIA-REFERENCIAS.md) y [AUDITORIA-EXPERIENCIA.json](./AUDITORIA-EXPERIENCIA.json).

## Comprobaciones del código

- Compilación de producción con Vite: correcta.
- TypeScript del sitio público: correcto. Repetible con `npm.cmd run typecheck:site`. La configuración incluye la portada y su árbol de componentes, sin arrastrar las rutas del pipeline ni los tipos de las pruebas antiguas.
- ESLint de `src/pages/Index.tsx` y `src/components/site`: correcto, sin errores ni advertencias.
- `git diff --check` de los archivos existentes editados: correcto. Git muestra avisos de normalización LF/CRLF, sin errores de espacios.
- Canonical `https://valhora.co/`, título, metadescripción y datos estructurados de Organization, WebSite, Service y FAQPage comprobados en el DOM.
- Las seis preguntas del JSON-LD coinciden con las preguntas mostradas.
- Fuentes locales e imágenes de marca cargadas. Captura de Webforms e imagen social incluidas como archivos locales.

El chequeo TypeScript general de `tsconfig.app.json` **no pasa**: reporta errores en los componentes, hooks y acciones existentes del pipeline, y una referencia a `three` en el antiguo componente MagicRings. Esos archivos no se modificaron como parte de este rediseño. La compilación de Vite sí pasa, pero no reemplaza una validación de tipos global. Se conserva esa limitación de forma explícita.

## Comprobaciones en navegador

| Estado | Resultado |
| --- | --- |
| Anchos de 320, 390, 768 y 1440 px | Sin desbordamiento horizontal en la página. También se inspeccionó la portada en el tamaño predeterminado del navegador. |
| Portada, trabajo, servicios, proceso y contacto en escritorio | Revisión visual de tipografía, espaciado, jerarquía, identidad y medios. |
| Portada y servicios en móvil; proyecto en diálogo móvil | Sin solapamientos detectados. El diálogo puede desplazarse dentro del alto disponible. |
| Menú móvil | Abre, cierra y se cierra al seleccionar una sección. Escape está implementado para devolver foco al botón. |
| Servicios | Cambia el contenido y preselecciona el servicio correspondiente en contacto; comprobado con Landing page. |
| Recorrido Webforms | Abre y cambia entre áreas. Tecla End selecciona Cierre y muestra su contenido. Escape cierra el diálogo. |
| Contacto | Prepara un enlace WhatsApp con nombre, empresa opcional, servicio y mensaje correctamente codificados. El enlace no se abrió ni se envió un mensaje real. |
| Edición del contacto | Conserva nombre y mensaje y devuelve foco al campo de nombre. |
| Datos vacíos con espacios | Se rechazan y se muestra un mensaje de error. |
| Preguntas frecuentes | Despliegue comprobado para la pregunta sobre IA. |
| Movimiento ambiental | Tras retirar el botón solicitado por el usuario, ambas animaciones duran 4 segundos y una sola iteración; después quedan quietas. Comprobado en los estilos calculados. |
| Movimiento reducido | Implementado mediante MotionConfig, useReducedMotion y media query. No se cambió la preferencia del sistema para hacer una emulación. |
| Enlaces internos e imágenes | Ningún ancla de la portada rota y todas las imágenes cargadas. |
| Consola tras recarga final | Sin errores nuevos de aplicación. Se mantienen las advertencias de migración futura de React Router del proyecto. |

Se corrigieron dos tonos de bajo contraste y un aviso de React 18 por `fetchPriority` durante la revisión. Esta revisión no constituye una auditoría integral de accesibilidad ni una medición de Core Web Vitals en producción.

## Evidencia

- [Portada de escritorio](./screenshots/valhora-desktop.jpg)
- [Portada móvil](./screenshots/valhora-mobile.jpg)
- [Recorrido de Webforms en móvil](./screenshots/webforms-mobile.jpg)
- [Contacto en escritorio](./screenshots/contact-desktop.jpg)

## Ajustes de los nueve comentarios de la portada

- Retirados el botón de pausa, el texto «Diseño con intención», la franja de principios, los tres chips del caso y su etiqueta superior. La etiqueta de estudio ya se había retirado.
- La franja inferior de la portada enumera revisiones concretas antes de publicar: diseño, celular, formularios y enlaces.
- Los servicios muestran nombre, uso resumido, selección con borde y fondo, y el nombre del formato como título del panel. Se comprobaron las tres opciones, teclado y preselección del contacto.
- El título del proceso mantiene la frase original y distingue el punto de partida del resultado mediante tamaño, peso y contraste.
- La línea de tiempo tiene cuatro etapas seleccionables. El conector avanza mediante transformaciones; el panel muestra qué ocurre, qué recibe el cliente y qué se revisa. Se probaron selección directa, Siguiente, End y Home. Respeta movimiento reducido y no tiene avance automático.
- Revisión visual en escritorio y anchos de navegador de 390 y 320 px. Sin desbordamiento horizontal; a 320 px el ancho útil comprobado es 305 px, igual al ancho del documento.
- Vite build, TypeScript del sitio y ESLint de los archivos modificados: correctos.
- Evidencia actualizada: [proceso de escritorio](./screenshots/ajustes-proceso.jpg) y [proceso móvil](./screenshots/ajustes-proceso-mobile.jpg).

## Uso local y publicación

Desde la carpeta `Valhora.co`, `npm.cmd run dev -- --host 127.0.0.1 --port 5190` inicia la vista local. `npm.cmd run build` genera la versión de producción en `dist`.

No se realizó una publicación, push ni commit. Se preservaron los cambios locales que ya existían en el pipeline, toast y toaster. Webforms solo se leyó y ejecutó localmente para obtener su referencia; no se modificó su proyecto.

El blog anterior conserva sus rutas y contenido; no se destaca en la nueva portada. Sus afirmaciones necesitan una revisión editorial independiente antes de volver a promoverlo. Los contactos se conservaron del sitio anterior y requieren confirmación comercial antes de publicar.
