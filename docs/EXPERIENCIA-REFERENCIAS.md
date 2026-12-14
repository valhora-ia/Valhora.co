# Experiencia de Valhora a partir de la investigación

Objetivo: integrar las referencias aplicables en una web terminada, conservando Webforms como identidad principal, desarrollo web como oferta y las nueve correcciones del usuario.

## Dirección de implementación

| Área | Decisión | Referencias y función |
| --- | --- | --- |
| Portada | Pieza original con profundidad y luz que responde al puntero, sin bucles automáticos ni más etiquetas | Halo Lab, Lusion, OFF+BRAND y Dardo: una sola pieza de marca reconocible |
| Navegación | Menú accesible con vistas previas, contacto directo y sección activa | Bürocratik: explorar el sitio visualmente |
| Trabajo | Caso real amplio, comparación estructura/diseño y narrativa reto/decisiones/entrega | Monopo, Exo Ape, Build in Amsterdam, Locomotive, Contra, Bangluxor y A Unified Whole |
| Producto | Demostración opcional de un brief con datos de ejemplo, seis áreas y resumen descargable | Cuberto y Studio Freight: mostrar distintas partes del mismo producto; sin inventar clientes |
| Servicios | Miniaturas funcionales diferentes para corporativa, landing y rediseño | Cuberto, Beleaf y Hanzo: reconocer el formato antes de leer todo |
| Primera idea | Configurador opcional con objetivo, secciones e integraciones y traslado al contacto | Merci-Michel y Osmo: interacción con una finalidad comercial clara |
| Proceso | Línea ya aprobada, enriquecida con una muestra visual del entregable por etapa | KOTA, Hanzo e Immersive Garden: entender cómo una idea se convierte en web |
| Contacto | Resumen de configuración, expectativas del siguiente paso, revisión editable, copiar y alternativa por correo | Halo Lab y Fofo: hacer sencillo empezar una conversación |
| Cierre | Marca a gran escala y tratamiento de luz al interactuar | Zajno, Aerolab y Adoratorio: un cierre reconocible en la misma identidad |

## Límites de aplicación

Obys aporta la idea de vistas múltiples cuando exista un portafolio de varios proyectos: hoy se muestran distintas perspectivas del mismo Webforms, identificadas como tales. Unseen aporta profundidad y atmósfera, sin anteponer una escena o audio al contenido. ToyFight aporta descubrimiento e interacción, aplicado a las demos; su estética retro no corresponde a la identidad elegida. Immersive Garden se adapta a cambios controlados por el visitante y entregables visibles, sin secuestrar el desplazamiento. No se multiplican estilos, portafolios, métricas ni testimonios sin respaldo.

## Requisitos de cierre

- Todos los elementos retirados por el usuario siguen ausentes.
- Cada interacción tiene alternativa de teclado y uso móvil; movimiento reducido conserva el contenido.
- Configuración y formularios conservan los datos al retroceder y no envían información sin acción del visitante.
- Comparación y demos se identifican con precisión: la captura es real; el esquema y los datos de muestra son demostraciones.
- Compilación, tipos del sitio, lint, pruebas funcionales y recorrido en navegador comprobados.
- Evidencia final y correspondencia entre referencias e implementación registradas en este documento.

## Cierre comprobado

La nueva experiencia está implementada en `src/pages/Index.tsx`, los componentes de `src/components/site/` y `src/styles/valhora-experience.css`. Se reutilizan los activos originales de Valhora; los esquemas y muestras de entregables se construyeron en HTML/CSS. No se añadió una dependencia de ejecución.

| Requisito | Evidencia actual |
| --- | --- |
| Identidad y portada interactiva | `HeroScene.tsx`; en navegador se observaron rotaciones y desplazamiento de luz al mover el puntero. La imagen conserva el activo original. |
| Navegación visual y sección actual | `SiteHeader.tsx`; menú probado en escritorio y móvil, enlaces a secciones y cierre de diálogo. Tab recorre el menú, Shift+Tab vuelve al cierre y Escape devuelve el foco a «Explorar Valhora», comprobado en producción local. |
| Esquema/diseño de Webforms | `ProjectComparison.tsx`; Home y End llevan a 0% y 100%, con el valor anunciado por el control. Captura real y esquema diferenciados. |
| Caso con contexto | `ProjectStory.tsx`; reto, decisión y entrega se refieren al mismo producto propio, sin métricas o clientes añadidos. |
| Demo de seis áreas | `WebformsExperience.tsx`; edición, navegación, conservación de respuestas, reinicio y descarga local comprobados por pruebas y navegador. El archivo de ejemplo se identifica como texto, y la exportación PDF se describe como función del producto completo. |
| Tres servicios distinguibles | `ServicePreview.tsx`; navegación del ejemplo corporativo, acción de la landing y botones Antes/Después probados en navegador. |
| Configurador conectado al contacto | `ProjectPlanner.tsx` y `project-plan.ts`; objetivo, secciones e integraciones llegan al formulario. La última sección no se puede desmarcar; la selección mantiene el orden de la estructura. |
| Proceso con entregables visibles | `ProcessTimeline.tsx`; cuatro fases seleccionables, progreso animado y muestras diferenciadas de brief, diseño, versión de prueba y lanzamiento. |
| Contacto revisable y alternativas | `ProjectContact.tsx`; mensajes con estructura, nombre, empresa y caracteres especiales comprobados. Editar conserva campos. Copiar se probó con portapapeles simulado; correo conserva el mismo cuerpo del mensaje. No se envió una consulta real. |
| Uso adaptable | Se probaron 320, 390, 768 y 1440 px, además del escritorio predeterminado. Los diálogos desplazan su contenido, mantienen el cierre visible y no desbordan horizontalmente. El configurador lleva directamente a `#tu-proyecto`, observado a 108 px del borde superior en móvil. |
| Movimiento reducido | Prueba dedicada de `HeroScene` con preferencia de movimiento reducido: imagen visible y sin transformaciones interactivas. MotionConfig, transiciones reducidas y media query conservan contenido en los demás componentes. No se alteró la preferencia del sistema. |
| Nueve correcciones anteriores | La auditoría del DOM confirma ausencia de pausa, etiqueta superior, franja de principios, chips y etiqueta del caso. Se conservan los textos y jerarquías corregidos de portada, servicios y proceso. |
| Integridad de la página compilada | [Auditoría JSON](./AUDITORIA-EXPERIENCIA.json): seis secciones, un H1, sin anclas rotas ni IDs duplicados; imágenes y fuentes locales cargadas, canonical correcto y cero errores de aplicación. |
| Imagen para compartir | `public/images/valhora-home.jpg` actualizada con la portada final; copia idéntica comprobada en `dist/images/valhora-home.jpg`. |

### Validación del código

- Vite: compilación de producción correcta y recorrido de esa compilación en `http://127.0.0.1:5191/`.
- TypeScript del sitio público: correcto con `tsconfig.site.json`.
- ESLint de la portada y componentes del sitio: correcto.
- Vitest: ocho pruebas correctas (siete nuevas de experiencia y una existente). Cubren la continuidad y codificación del mensaje, cambio de servicio, datos vacíos, recomendación de formato, copia, descarga, estado de la demo y movimiento reducido.
- La ampliación no modifica el pipeline ni reescribe el blog anterior. El alcance del chequeo de tipos corresponde al sitio público.

### Capturas

- [Portada](./screenshots/experiencia-portada.jpg)
- [Menú con vistas previas](./screenshots/experiencia-menu.jpg)
- [Menú móvil](./screenshots/experiencia-menu-mobile.jpg)
- [Configurador](./screenshots/experiencia-configurador.jpg)
- [Proceso y entregables](./screenshots/experiencia-proceso.jpg)
- [Continuidad al formulario móvil](./screenshots/experiencia-contacto-mobile.jpg)
- [Cierre de marca](./screenshots/experiencia-footer.jpg)

La vista de trabajo permanece en `http://127.0.0.1:5190/`. Los archivos de producción quedan en `dist/`; no se hizo una publicación sobre el dominio oficial.
