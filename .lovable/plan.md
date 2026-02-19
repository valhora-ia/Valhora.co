

## Optimizacion SEO Completa para VALHORA

Este plan cubre las 9 areas de SEO solicitadas sin alterar el estilo visual del sitio.

---

### 1. Metadatos y HTML base

**Archivo: `index.html`**
- Cambiar `lang="en"` a `lang="es"`
- Actualizar title: "VALHORA | Diseno Web con IA en Bogota - Paginas que Convierten"
- Meta description orientada a intencion de busqueda: "Creamos paginas web inteligentes con IA en Bogota, Colombia. Diseno web optimizado para convertir visitantes en clientes. Consultoria gratuita."
- Agregar canonical: `<link rel="canonical" href="https://valhoracol.lovable.app/" />`
- Actualizar og:image y twitter:image con la URL real del sitio (en lugar de lovable.dev)
- Agregar og:url, og:locale

### 2. Estructura semantica

**Archivo: `src/components/Navbar.tsx`**
- Envolver la navegacion en etiqueta `<header>` semantica con role adecuado

**Archivo: `src/components/HeroSection.tsx`**
- Cambiar el H1 actual (slogan generico) por uno descriptivo del servicio:
  - H1: "Diseno de Paginas Web con Inteligencia Artificial en Bogota"
  - El subtitulo actual pasa a ser un parrafo descriptivo

**Archivo: `src/pages/Index.tsx`**
- Envolver las secciones en `<main>` (ya existe)
- Verificar que cada seccion tenga solo H2/H3 (no multiples H1)

**Archivo: `src/components/Footer.tsx`**
- Ya usa `<footer>`, correcto

### 3. Nuevas secciones de contenido

**Nuevo archivo: `src/components/FAQSection.tsx`**
- Seccion de Preguntas Frecuentes con 8 preguntas reales sobre diseno web con IA
- Usar el componente Accordion existente
- Preguntas como:
  1. Que incluye el servicio de diseno web con IA?
  2. Cuanto tiempo tarda en estar lista mi pagina web?
  3. Puedo usar mi propio dominio?
  4. Que pasa si necesito cambios despues del lanzamiento?
  5. Que es una pagina web inteligente?
  6. Trabajan con negocios fuera de Bogota?
  7. Como funciona la consultoria gratuita?
  8. Que resultados puedo esperar?

**Nuevo archivo: `src/components/CoverageSection.tsx`**
- Seccion "Donde Trabajamos" con ciudades principales de Colombia (Bogota, Medellin, Cali, Barranquilla, Cartagena)
- Texto indicando que trabajan en toda Colombia de forma remota

**Nuevo archivo: `src/components/ProjectsSection.tsx`**
- Seccion "Proyectos Destacados" con 3 casos de ejemplo (tipo de negocio, problema, resultado)
- Cards con estilo glass existente

**Archivo: `src/pages/Index.tsx`**
- Agregar las 3 nuevas secciones: ProjectsSection, CoverageSection, FAQSection (antes de ContactSection)

### 4. SEO tecnico

**Archivo: `public/robots.txt`**
- Agregar Sitemap: https://valhoracol.lovable.app/sitemap.xml
- Bloquear rutas internas si las hay

**Nuevo archivo: `public/sitemap.xml`**
- Sitemap estatico con la URL principal y lastmod

**Archivo: `index.html`**
- Agregar canonical tag
- Agregar meta robots: index, follow

### 5. Performance (Core Web Vitals)

**Archivo: `src/components/HeroSection.tsx`**
- Reducir particulas flotantes de 20 a 8 (menos DOM y animaciones)
- Agregar `loading="eager"` a la imagen principal del hero (LCP)
- Agregar width/height explicitos a imagenes

**Archivos de imagenes en componentes**
- Agregar `loading="lazy"` a todas las imagenes fuera del hero
- Agregar atributos width/height donde falten

### 6. Accesibilidad e imagenes SEO

**Todos los componentes con imagenes:**
- Navbar: alt="Logo de VALHORA - Diseno web con IA" y alt="VALHORA" (texto logo)
- HeroSection: alt="VALHORA - Plataforma de diseno web inteligente con inteligencia artificial"
- Footer: mismos alts descriptivos
- WhatsAppButton: alt ya es descriptivo, OK

### 7. Schema / Datos estructurados (JSON-LD)

**Nuevo archivo: `src/components/SEOSchema.tsx`**
- Componente que inyecta scripts JSON-LD en el head via `useEffect`
- Schemas incluidos:
  - **Organization**: VALHORA, logo, contacto, redes sociales
  - **LocalBusiness**: Bogota, Colombia, horarios, telefono, email
  - **WebSite**: con SearchAction (opcional, puede omitirse si no hay busqueda)
  - **FAQPage**: vinculado a las preguntas de la seccion FAQ
  - **Service**: x2 (Diseno web con IA, Marketing digital)

**Archivo: `src/pages/Index.tsx`**
- Incluir componente SEOSchema

### 8. SEO local

**Archivo: `src/components/ContactSection.tsx`**
- El NAP (Nombre, Direccion, Telefono) ya existe parcialmente
- Agregar "Bogota, Colombia" de forma mas visible
- Asegurar consistencia: VALHORA / Bogota, Colombia / +57 321 967 0853 / valhora.ia@gmail.com

**Archivo: `src/components/CoverageSection.tsx`** (nuevo)
- Referencia explicita a zonas de servicio

### 9. Blog (estructura base)

**Nuevo archivo: `src/pages/Blog.tsx`**
- Pagina de listado de blog con 5 articulos placeholder
- Metadatos propios (title, description diferente a la home)

**Nuevo archivo: `src/pages/BlogPost.tsx`**
- Template de post individual con:
  - Title/meta automaticos
  - Tabla de contenidos
  - H2/H3 correctos
  - Schema Article

**5 ideas de articulos iniciales:**
1. "5 razones para crear tu pagina web con inteligencia artificial en 2026"
2. "Como una pagina web optimizada puede duplicar tus clientes"
3. "Guia completa de marketing digital para negocios en Bogota"
4. "Diseno web para clinicas y consultorios: que necesitas"
5. "Por que tu restaurante necesita una pagina web profesional"

**Archivo: `src/App.tsx`**
- Agregar rutas: `/blog` y `/blog/:slug`

**Archivo: `src/components/Navbar.tsx`**
- Agregar enlace "Blog" en la navegacion

---

### Resumen de archivos a modificar/crear

| Accion | Archivo |
|--------|---------|
| Modificar | `index.html` |
| Modificar | `src/pages/Index.tsx` |
| Modificar | `src/components/HeroSection.tsx` |
| Modificar | `src/components/Navbar.tsx` |
| Modificar | `src/components/Footer.tsx` |
| Modificar | `src/components/WhatsAppButton.tsx` |
| Modificar | `src/components/ContactSection.tsx` |
| Modificar | `src/App.tsx` |
| Modificar | `public/robots.txt` |
| Crear | `src/components/FAQSection.tsx` |
| Crear | `src/components/CoverageSection.tsx` |
| Crear | `src/components/ProjectsSection.tsx` |
| Crear | `src/components/SEOSchema.tsx` |
| Crear | `public/sitemap.xml` |
| Crear | `src/pages/Blog.tsx` |
| Crear | `src/pages/BlogPost.tsx` |

### Notas tecnicas

- Los schemas JSON-LD se inyectan via `document.head.appendChild` en un `useEffect` para que funcionen en SPA
- El sitemap es estatico (no generado dinamicamente) dado que es una SPA con pocas rutas
- El blog usa datos hardcoded inicialmente; se puede migrar a Supabase despues
- No se instalan dependencias nuevas; todo se resuelve con React, Framer Motion y los componentes UI existentes
- El estilo visual se mantiene intacto: glass, gradientes, animaciones, paleta VALHORA

