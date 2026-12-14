import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
} from "lucide-react";

const stages = [
  {
    label: "Brief",
    title: "Entendemos tu negocio.",
    description:
      "Nos cuentas qué vendes, a quién le hablas y qué debe conseguir tu web. Con eso definimos las páginas, las funciones y el alcance del proyecto.",
    output: "Un brief y un alcance acordados.",
    review: "Objetivo, contenido necesario y qué incluye el desarrollo.",
  },
  {
    label: "Diseño",
    title: "Ves cómo será tu web.",
    description:
      "Organizamos la información y diseñamos las pantallas con tu identidad. Revisamos la propuesta contigo y ajustamos antes de pasar al desarrollo.",
    output: "El diseño de las pantallas para tu revisión.",
    review: "Estructura, textos, estilo visual y recorrido del visitante.",
  },
  {
    label: "Desarrollo",
    title: "La propuesta empieza a funcionar.",
    description:
      "Construimos las páginas y conectamos las funciones acordadas. Puedes recorrer una versión de prueba y ver cómo responde en celular y escritorio.",
    output: "Una versión de prueba que puedes navegar.",
    review: "Navegación, adaptación al celular, formularios e interacciones.",
  },
  {
    label: "Lanzamiento",
    title: "Tu web sale al aire.",
    description:
      "Hacemos una revisión final contigo, comprobamos enlaces y canales de contacto y publicamos en el dominio acordado.",
    output: "Tu sitio publicado y los accesos de entrega.",
    review: "Contenido final, funcionamiento y siguientes pasos de tu web.",
  },
];

export default function ProcessTimeline() {
  const [stage, setStage] = useState(0);
  const reduced = useReducedMotion();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = stages[stage];

  function chooseStage(next: number) {
    setStage(next);
    tabs.current[next]?.focus({ preventScroll: true });
  }

  function handleKeys(event: React.KeyboardEvent, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % stages.length;
    else if (event.key === "ArrowLeft")
      next = (index + stages.length - 1) % stages.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = stages.length - 1;
    else return;
    event.preventDefault();
    chooseStage(next);
  }

  return (
    <div className="vh-process-timeline">
      <p className="vh-process-hint">
        Explora cada etapa <ArrowRight size={14} aria-hidden="true" />
      </p>
      <div className="vh-process-navigation">
        <div className="vh-process-track" aria-hidden="true">
          <motion.span
            initial={false}
            animate={{ scaleX: stage / (stages.length - 1) }}
            transition={{
              duration: reduced ? 0 : 0.45,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        </div>
        <div
          className="vh-process-tabs"
          role="tablist"
          aria-label="Etapas del proyecto web"
        >
          {stages.map((item, index) => (
            <button
              key={item.label}
              ref={(element) => {
                tabs.current[index] = element;
              }}
              type="button"
              role="tab"
              id={`process-tab-${index}`}
              aria-controls="process-panel"
              aria-selected={stage === index}
              tabIndex={stage === index ? 0 : -1}
              data-reached={index < stage}
              onClick={() => setStage(index)}
              onKeyDown={(event) => handleKeys(event, index)}
            >
              <span className="vh-process-node" aria-hidden="true">
                {index < stage ? <Check size={15} /> : `0${index + 1}`}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="vh-process-panel-wrap">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={stage}
            className="vh-process-panel"
            id="process-panel"
            role="tabpanel"
            aria-labelledby={`process-tab-${stage}`}
            tabIndex={0}
            initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: reduced ? 1 : 0 }}
            transition={{ duration: reduced ? 0 : 0.16 }}
          >
            <div className="vh-process-description">
              <p className="vh-eyebrow">ETAPA 0{stage + 1} / 04</p>
              <h3>{current.title}</h3>
              <p>{current.description}</p>
            </div>
            <div className="vh-process-deliverable">
              <p className="vh-eyebrow">QUÉ RECIBES</p>
              <div className="vh-stage-sample" aria-hidden="true">
                <span>Ejemplo de entregable</span>
                {stage === 0 ? (
                  <div className="vh-sample-brief">
                    <b>Brief del proyecto</b>
                    <span>Objetivo</span>
                    <i />
                    <span>Contenido y alcance</span>
                    <i />
                    <i />
                  </div>
                ) : stage === 1 ? (
                  <div className="vh-sample-design">
                    <div>
                      <i />
                      <i />
                      <i />
                    </div>
                    <b>Tu marca.</b>
                    <span />
                    <div>
                      <i />
                      <i />
                      <i />
                    </div>
                  </div>
                ) : stage === 2 ? (
                  <div className="vh-sample-dev">
                    <div>
                      <i />
                      <strong>Versión de prueba</strong>
                      <span />
                      <span />
                      <b>
                        Explorar <ArrowUpRight size={12} />
                      </b>
                    </div>
                    <div>
                      <i />
                      <span />
                      <span />
                      <b />
                    </div>
                  </div>
                ) : (
                  <div className="vh-sample-launch">
                    <CheckCircle2 size={29} />
                    <span>Tu web está publicada.</span>
                    <div>
                      <i /> Dominio conectado
                    </div>
                  </div>
                )}
              </div>
              <p className="vh-process-output">{current.output}</p>
              <p className="vh-process-review">
                <span>Revisamos contigo</span>
                {current.review}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="vh-process-controls">
        <button
          type="button"
          disabled={stage === 0}
          onClick={() => chooseStage(stage - 1)}
          aria-label="Ver etapa anterior"
        >
          <ArrowLeft size={16} aria-hidden="true" /> Anterior
        </button>
        <span>
          0{stage + 1}
          <span> / 04</span>
        </span>
        <button
          type="button"
          disabled={stage === stages.length - 1}
          onClick={() => chooseStage(stage + 1)}
          aria-label="Ver siguiente etapa"
        >
          Siguiente <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
