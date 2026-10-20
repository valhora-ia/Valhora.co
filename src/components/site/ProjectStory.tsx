import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Layers3,
  MousePointer2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { briefAreas } from "./site-content";

export default function ProjectStory() {
  const [area, setArea] = useState(0);
  const reduced = useReducedMotion();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  function moveTab(event: React.KeyboardEvent, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % briefAreas.length;
    else if (event.key === "ArrowLeft")
      next = (index + briefAreas.length - 1) % briefAreas.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = briefAreas.length - 1;
    else return;
    event.preventDefault();
    setArea(next);
    tabs.current[next]?.focus();
  }
  return (
    <Dialog>
      <article className="vh-case">
        <DialogTrigger asChild>
          <button
            type="button"
            className="vh-case-visual"
            aria-label="Explorar el proyecto Valhora Webforms"
          >
            <div className="vh-browser-bar" aria-hidden="true">
              <span className="vh-browser-dots">
                <i />
                <i />
                <i />
              </span>
              <span>Valhora Webforms</span>
              <ArrowUpRight size={15} />
            </div>
            <div className="vh-case-image">
              <img
                src="/images/webforms-desktop.jpg"
                width="1280"
                height="720"
                alt="Pantalla real de Valhora Webforms con acceso al cuestionario e identidad violeta y azul"
                loading="lazy"
                decoding="async"
              />
            </div>
            <span className="vh-case-open">
              <MousePointer2 size={15} aria-hidden="true" /> Explora el proyecto{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </span>
          </button>
        </DialogTrigger>
        <div className="vh-case-info">
          <h3>
            Valhora
            <br />
            Webforms
            <span className="vh-small-star" aria-hidden="true">
              ✳
            </span>
          </h3>
          <p>
            Las preguntas correctas.
            <br />
            Un mejor punto de partida.
          </p>
          <p className="vh-case-description">
            Diseñamos una experiencia que transforma las ideas de un cliente en
            un brief organizado. La misma atención al detalle que llevamos a tu
            web.
          </p>
          <DialogTrigger asChild>
            <button className="vh-text-link" type="button">
              Conoce cómo lo hicimos <ArrowRight size={18} aria-hidden="true" />
            </button>
          </DialogTrigger>
        </div>
      </article>
      <DialogContent className="vh-project-dialog">
        <DialogHeader>
          <p className="vh-eyebrow">DE LA IDEA AL BRIEF</p>
          <DialogTitle>Un buen proyecto empieza por entenderte.</DialogTitle>
          <DialogDescription>
            Webforms es nuestra herramienta para organizar el contexto de cada
            proyecto. Explora las seis áreas que orientan el diseño.
          </DialogDescription>
        </DialogHeader>
        <div
          className="vh-brief-tabs"
          role="tablist"
          aria-label="Áreas de Webforms"
        >
          {briefAreas.map((item, index) => (
            <button
              key={item.name}
              ref={(element) => {
                tabs.current[index] = element;
              }}
              id={`brief-tab-${index}`}
              aria-controls="brief-panel"
              role="tab"
              aria-selected={area === index}
              tabIndex={area === index ? 0 : -1}
              onClick={() => setArea(index)}
              onKeyDown={(event) => moveTab(event, index)}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              {item.name}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={area}
            role="tabpanel"
            id="brief-panel"
            aria-labelledby={`brief-tab-${area}`}
            tabIndex={0}
            className="vh-brief-panel"
            initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: reduced ? 1 : 0 }}
            transition={{ duration: 0.16 }}
          >
            <span className="vh-brief-number" aria-hidden="true">
              {String(area + 1).padStart(2, "0")}
            </span>
            <Layers3 size={27} aria-hidden="true" />
            <h3>{briefAreas[area].title}</h3>
            <p>{briefAreas[area].description}</p>
            <div className="vh-case-tags">
              {briefAreas[area].tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>
        <div className="vh-project-outcomes">
          <span>
            <Check size={15} /> Recorrido guiado
          </span>
          <span>
            <Check size={15} /> Guardado de respuestas
          </span>
          <span>
            <Check size={15} /> Exportación en PDF
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
