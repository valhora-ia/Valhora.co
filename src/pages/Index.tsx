import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Instagram,
  Mail,
  MessageCircle,
  Plus,
  Workflow,
} from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import ProjectStory from "@/components/site/ProjectStory";
import ProjectContact from "@/components/site/ProjectContact";
import { contact, faqs, services } from "@/components/site/site-content";
import SiteSchema from "@/components/site/SiteSchema";
import ProcessTimeline from "@/components/site/ProcessTimeline";
import HeroScene from "@/components/site/HeroScene";
import ServicePreview from "@/components/site/ServicePreview";
import ProjectPlanner from "@/components/site/ProjectPlanner";
import type { ProjectPlan } from "@/components/site/project-plan";
import { useSEO } from "@/lib/seo";
import symbol from "@/assets/valhora-symbol.png";
import "@/styles/valhora-site.css";
import "@/styles/valhora-experience.css";

function Reveal({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  useSEO({
    title: 'Diseño de Páginas Web en Bogotá con IA | VALHORA',
    description: 'Agencia de diseño de páginas web en Bogotá. Creamos sitios web con inteligencia artificial, rápidos y optimizados para Google que convierten visitas en clientes.',
    path: '/',
    ogType: 'website',
  });
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default function Index() {
  const reduced = useReducedMotion();
  const [service, setService] = useState(0);
  const [contactService, setContactService] = useState("corporativa");
  const [projectPlan, setProjectPlan] = useState<ProjectPlan | null>(null);
  const serviceTabs = useRef<(HTMLButtonElement | null)[]>([]);
  const { scrollYProgress } = useScroll();
  useSEO({
    title: "Valhora | Diseño y desarrollo web a la altura de tu negocio",
    description:
      "Diseñamos y desarrollamos páginas web con identidad, claridad y atención al detalle. Webs corporativas, landing pages y rediseño web desde Colombia.",
    path: "/",
    ogType: "website",
  });
  useEffect(() => {
    document.body.classList.add("vh-home-body");
    return () => document.body.classList.remove("vh-home-body");
  }, []);
  function chooseService(index: number) {
    setService(index);
    selectContactService(services[index].id);
  }
  function selectContactService(id: string) {
    setContactService(id);
    setProjectPlan(null);
  }
  function applyPlan(plan: ProjectPlan) {
    setProjectPlan(plan);
    setContactService(plan.service);
    const index = services.findIndex((item) => item.id === plan.service);
    if (index >= 0) setService(index);
  }
  function handleServiceKeys(event: React.KeyboardEvent, index: number) {
    let next = index;
    if (event.key === "ArrowDown" || event.key === "ArrowRight")
      next = (index + 1) % services.length;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft")
      next = (index + services.length - 1) % services.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = services.length - 1;
    else return;
    event.preventDefault();
    chooseService(next);
    serviceTabs.current[next]?.focus();
  }
  const active = services[service];
  return (
    <MotionConfig reducedMotion="user">
      <div className="vh-site">
        <a className="vh-skip" href="#contenido">
          Saltar al contenido
        </a>
        <motion.div
          className="vh-scroll-progress"
          style={{ scaleX: scrollYProgress }}
          aria-hidden="true"
        />
        <SiteSchema />
        <SiteHeader />
        <main id="contenido">
          <section id="inicio" className="vh-hero" aria-labelledby="hero-title">
            <div className="vh-hero-light" aria-hidden="true" />
            <div className="vh-container vh-hero-layout">
              <div className="vh-hero-copy">
                <motion.h1
                  id="hero-title"
                  initial={reduced ? false : { opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.7,
                    ease: [0.22, 1, 0.36, 1],
                    delay: 0.08,
                  }}
                >
                  Una web
                  <br />a la altura
                  <br />
                  <span>de tu negocio.</span>
                </motion.h1>
                <motion.div
                  initial={reduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.2 }}
                >
                  <p className="vh-hero-description">
                    Lo que haces merece verse bien.
                    <br />
                    Creamos páginas web que transmiten tu valor y hacen más
                    fácil dar el siguiente paso.
                  </p>
                  <div className="vh-hero-actions">
                    <a href="#contacto" className="vh-button vh-button-primary">
                      Hablemos de tu web{" "}
                      <ArrowUpRight size={19} aria-hidden="true" />
                    </a>
                    <a href="#trabajo" className="vh-button vh-button-quiet">
                      Explora nuestro trabajo{" "}
                      <ArrowDown size={17} aria-hidden="true" />
                    </a>
                  </div>
                </motion.div>
              </div>
              <HeroScene />
            </div>
            <div className="vh-container vh-hero-bottom">
              <p>Antes de publicar tu web</p>
              <ul>
                <li>
                  <span>01</span> Revisas el diseño con nosotros
                </li>
                <li>
                  <span>02</span> La probamos en celular
                </li>
                <li>
                  <span>03</span> Probamos formularios y enlaces
                </li>
              </ul>
            </div>
          </section>

          <section
            id="trabajo"
            className="vh-section vh-container"
            aria-labelledby="work-title"
          >
            <Reveal className="vh-section-heading">
              <div>
                <p className="vh-eyebrow">
                  <span className="vh-section-number">01 /</span> NUESTRO
                  TRABAJO
                </p>
                <h2 id="work-title">
                  El detalle se ve.
                  <br />
                  <span className="vh-muted-heading">Y se siente.</span>
                </h2>
              </div>
              <p>
                La mejor forma de contarte
                <br />
                cómo trabajamos es mostrártelo.
              </p>
            </Reveal>
            <Reveal>
              <ProjectStory />
            </Reveal>
          </section>

          <section
            id="servicios"
            className="vh-section vh-services-section"
            aria-labelledby="services-title"
          >
            <div className="vh-container">
              <Reveal className="vh-section-heading">
                <div>
                  <p className="vh-eyebrow">
                    <span className="vh-section-number">02 /</span> LO QUE
                    PODEMOS CONSTRUIR
                  </p>
                  <h2 id="services-title">
                    ¿Qué tipo de web
                    <br />
                    necesita tu negocio?
                  </h2>
                </div>
                <p>
                  Elige una opción para ver
                  <br />
                  qué incluye y cuándo te sirve.
                </p>
              </Reveal>
              <Reveal className="vh-services-layout">
                <div className="vh-service-nav">
                  <div
                    className="vh-service-tabs"
                    role="tablist"
                    aria-label="Tipos de desarrollo web"
                    aria-orientation="vertical"
                  >
                    {services.map((item, index) => (
                      <button
                        key={item.id}
                        ref={(element) => {
                          serviceTabs.current[index] = element;
                        }}
                        type="button"
                        role="tab"
                        id={`service-tab-${item.id}`}
                        aria-selected={service === index}
                        aria-controls="service-panel"
                        tabIndex={service === index ? 0 : -1}
                        onClick={() => chooseService(index)}
                        onKeyDown={(event) => handleServiceKeys(event, index)}
                      >
                        <span className="vh-service-tab-number">
                          {item.number}
                        </span>
                        <span className="vh-service-tab-copy">
                          <strong>{item.name}</strong>
                          <small>{item.summary}</small>
                        </span>
                        <ArrowRight size={20} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                  <p className="vh-service-help">
                    ¿Aún no sabes cuál necesitas?
                    <br />
                    <a
                      href="#contacto"
                      onClick={() => selectContactService("orientacion")}
                    >
                      Lo descubrimos contigo{" "}
                      <ArrowRight size={14} aria-hidden="true" />
                    </a>
                  </p>
                </div>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={active.id}
                    className="vh-service-panel"
                    role="tabpanel"
                    id="service-panel"
                    aria-labelledby={`service-tab-${active.id}`}
                    tabIndex={0}
                    initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: reduced ? 1 : 0 }}
                    transition={{ duration: 0.18 }}
                  >
                    <span className="vh-service-watermark" aria-hidden="true">
                      {active.number}
                    </span>
                    <p className="vh-service-format">{active.format}</p>
                    <h3>{active.name}</h3>
                    <p className="vh-service-description">
                      {active.description}
                    </p>
                    <ServicePreview service={active.id} />
                    <p className="vh-service-includes-label">Qué construimos</p>
                    <ul>
                      {active.includes.map((item) => (
                        <li key={item}>
                          <Check size={16} aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                    <div className="vh-service-panel-bottom">
                      <p>{active.ideal}</p>
                      <a
                        className="vh-text-link"
                        href="#contacto"
                        onClick={() => selectContactService(active.id)}
                      >
                        {active.cta} <ArrowRight size={18} aria-hidden="true" />
                      </a>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </Reveal>
              <Reveal>
                <ProjectPlanner onApply={applyPlan} />
              </Reveal>
            </div>
          </section>

          <section
            id="proceso"
            className="vh-section vh-container"
            aria-labelledby="process-title"
          >
            <Reveal className="vh-section-heading vh-process-heading">
              <div>
                <p className="vh-eyebrow">
                  <span className="vh-section-number">03 /</span> EL PROCESO
                </p>
                <h2 id="process-title" className="vh-process-title">
                  <span className="vh-process-title-from">
                    De «tengo una idea»
                  </span>
                  <motion.span
                    className="vh-process-title-to"
                    initial={reduced ? false : { opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.45, delay: 0.12 }}
                  >
                    a «esta es mi web». <ArrowUpRight aria-hidden="true" />
                  </motion.span>
                </h2>
              </div>
              <p>
                Sabes en qué estamos
                <br />y qué revisamos contigo.
              </p>
            </Reveal>
            <Reveal>
              <ProcessTimeline />
            </Reveal>
            <Reveal>
              <div className="vh-ai-band">
                <div className="vh-ai-icon">
                  <Workflow size={28} aria-hidden="true" />
                </div>
                <div>
                  <p className="vh-eyebrow">UN PASO MÁS, CUANDO LO NECESITES</p>
                  <h3>Tu web también puede conectarse.</h3>
                  <p>
                    Formularios, WhatsApp, integraciones y funciones con IA.
                    Evaluamos qué aporta a tu negocio y lo definimos como parte
                    del alcance.
                  </p>
                </div>
                <a
                  href="#contacto"
                  className="vh-round-link"
                  aria-label="Conversar sobre integraciones para mi web"
                  onClick={() => selectContactService("orientacion")}
                >
                  <ArrowUpRight size={25} />
                </a>
              </div>
            </Reveal>
          </section>

          <section
            id="preguntas"
            className="vh-section vh-faq-section"
            aria-labelledby="faq-title"
          >
            <div className="vh-container vh-faq-layout">
              <Reveal>
                <p className="vh-eyebrow">ANTES DE DAR EL PASO</p>
                <h2 id="faq-title">
                  Hablemos
                  <br />
                  con claridad.
                </h2>
                <p className="vh-faq-intro">
                  Es normal tener preguntas.
                  <br />
                  Estas son un buen comienzo.
                </p>
                <a href="#contacto" className="vh-text-link">
                  Tengo otra pregunta{" "}
                  <ArrowUpRight size={17} aria-hidden="true" />
                </a>
              </Reveal>
              <Reveal className="vh-faq-list">
                {faqs.map((faq) => (
                  <details key={faq.question} className="vh-faq">
                    <summary>
                      {faq.question}
                      <Plus size={19} aria-hidden="true" />
                    </summary>
                    <p>{faq.answer}</p>
                  </details>
                ))}
              </Reveal>
            </div>
          </section>

          <section
            id="contacto"
            className="vh-section vh-container vh-contact-section"
            aria-labelledby="contact-title"
          >
            <Reveal className="vh-contact-layout">
              <div className="vh-contact-copy">
                <p className="vh-eyebrow">
                  <span className="vh-section-number">04 /</span> TU SIGUIENTE
                  PASO
                </p>
                <h2 id="contact-title">
                  Hagamos que
                  <br />
                  tu negocio
                  <br />
                  <span className="vh-contact-highlight">
                    se vea como
                    <br />
                    lo imaginas.
                  </span>
                </h2>
                <p>
                  Cuéntanos en qué estás pensando.
                  <br />
                  Le damos forma contigo.
                </p>
                <ol className="vh-contact-next">
                  <li>
                    <span>01</span>
                    <div>
                      Revisamos tu idea.
                      <small>Qué necesitas y qué debería lograr la web.</small>
                    </div>
                  </li>
                  <li>
                    <span>02</span>
                    <div>
                      Aclaramos lo que vamos a construir.
                      <small>Páginas, contenido y funciones.</small>
                    </div>
                  </li>
                  <li>
                    <span>03</span>
                    <div>
                      Te presentamos una propuesta.
                      <small>Alcance, inversión y calendario acordados.</small>
                    </div>
                  </li>
                </ol>
                <a
                  className="vh-contact-direct"
                  href={`https://wa.me/${contact.whatsapp}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={19} aria-hidden="true" /> Prefiero ir
                  directo a WhatsApp{" "}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
                <a
                  className="vh-contact-email"
                  href={`mailto:${contact.email}`}
                >
                  <Mail size={15} aria-hidden="true" />
                  {contact.email}
                </a>
              </div>
              <ProjectContact
                selectedService={contactService}
                onSelectService={selectContactService}
                plan={projectPlan}
                onClearPlan={() => setProjectPlan(null)}
              />
            </Reveal>
          </section>
        </main>
        <footer className="vh-footer">
          <div className="vh-container">
            <a
              className="vh-footer-signature"
              href="/login"
              aria-label="Valhora, acceso al pipeline"
            >
              <span>VALHORA</span>
              <ArrowUpRight aria-hidden="true" />
            </a>
            <div className="vh-footer-top">
              <a
                href="#inicio"
                className="vh-brand"
                aria-label="Valhora, volver al inicio"
              >
                <img src={symbol} width="36" height="36" alt="" />
                <span>VALHORA</span>
              </a>
              <p>
                Diseño y desarrollo web.
                <br />
                Desde Colombia.
              </p>
              <a
                href={contact.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="vh-footer-social"
              >
                <Instagram size={17} aria-hidden="true" /> Instagram{" "}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
            <div className="vh-footer-bottom">
              <span>© {new Date().getFullYear()} Valhora</span>
              <span>Diseñado y desarrollado por Valhora.</span>
              <a href="#inicio">
                Volver arriba <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
