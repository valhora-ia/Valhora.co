import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Download, RotateCcw } from "lucide-react";
import { briefAreas } from "./site-content";
import { toggleSelection } from "./project-plan";

const initialAnswers = {
  business: "Un estudio de arquitectura",
  goal: "Recibir consultas",
  voice: "Sobria",
  content: ["Servicios", "Proyectos"],
  identity: "Ya tengo una identidad",
  note: "Mostrar el trabajo y facilitar el primer contacto.",
};

export default function WebformsExperience() {
  const [area, setArea] = useState(0);
  const [answers, setAnswers] = useState(initialAnswers);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const summary = [
    "EJEMPLO DE BRIEF · VALHORA WEBFORMS",
    "Datos de demostración, sin envío de información.",
    "",
    `Negocio: ${answers.business || "Por definir"}`,
    `Objetivo: ${answers.goal}`,
    `Voz: ${answers.voice}`,
    `Contenido: ${answers.content.join(", ") || "Por definir"}`,
    `Identidad: ${answers.identity}`,
    `Observaciones: ${answers.note || "Por definir"}`,
  ].join("\n");
  function choose(next: number, focus = false) {
    setArea(next);
    if (focus) tabs.current[next]?.focus();
  }
  function keys(event: React.KeyboardEvent, index: number) {
    const next =
      event.key === "ArrowRight"
        ? (index + 1) % 6
        : event.key === "ArrowLeft"
          ? (index + 5) % 6
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? 5
              : -1;
    if (next >= 0) {
      event.preventDefault();
      choose(next, true);
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([summary], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "ejemplo-brief-valhora.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const radioChoices = (
    name: string,
    options: string[],
    value: string,
    onChange: (value: string) => void,
  ) => (
    <div className="vh-demo-radio-options">
      {options.map((option) => (
        <label key={option}>
          <input
            type="radio"
            name={name}
            checked={value === option}
            onChange={() => onChange(option)}
          />
          <span>{option}</span>
        </label>
      ))}
    </div>
  );
  return (
    <div className="vh-webforms-demo">
      <div className="vh-demo-header">
        <div>
          <h3>Prueba una pequeña parte de Webforms.</h3>
          <p>
            Datos de muestra. Tus cambios se quedan en esta demostración y no se
            envían.
          </p>
        </div>
        <span>0{area + 1} / 06</span>
      </div>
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
            type="button"
            role="tab"
            id={`brief-tab-${index}`}
            aria-controls="brief-panel"
            aria-selected={area === index}
            tabIndex={area === index ? 0 : -1}
            onClick={() => choose(index)}
            onKeyDown={(event) => keys(event, index)}
          >
            <span>0{index + 1}</span>
            {item.name}
          </button>
        ))}
      </div>
      <div className="vh-demo-layout">
        <div
          id="brief-panel"
          role="tabpanel"
          aria-labelledby={`brief-tab-${area}`}
          tabIndex={0}
          className="vh-demo-fields"
        >
          <h4>{briefAreas[area].title}</h4>
          <p>{briefAreas[area].description}</p>
          {area === 0 && (
            <div className="vh-field">
              <label htmlFor="demo-business">¿Qué hace tu negocio?</label>
              <input
                id="demo-business"
                value={answers.business}
                maxLength={140}
                onChange={(event) =>
                  setAnswers({ ...answers, business: event.target.value })
                }
              />
            </div>
          )}
          {area === 1 && (
            <fieldset>
              <legend>¿Qué debería conseguir tu web?</legend>
              {radioChoices(
                "demo-goal",
                [
                  "Recibir consultas",
                  "Mostrar mi trabajo",
                  "Presentar servicios",
                ],
                answers.goal,
                (goal) => setAnswers({ ...answers, goal }),
              )}
            </fieldset>
          )}
          {area === 2 && (
            <fieldset>
              <legend>¿Cómo quieres que se sienta tu marca?</legend>
              {radioChoices(
                "demo-voice",
                ["Sobria", "Cercana", "Expresiva"],
                answers.voice,
                (voice) => setAnswers({ ...answers, voice }),
              )}
            </fieldset>
          )}
          {area === 3 && (
            <fieldset>
              <legend>¿Qué quieres mostrar?</legend>
              <div className="vh-demo-radio-options">
                {[
                  "Servicios",
                  "Proyectos",
                  "Equipo",
                  "Preguntas frecuentes",
                ].map((item) => (
                  <label key={item}>
                    <input
                      type="checkbox"
                      checked={answers.content.includes(item)}
                      onChange={() =>
                        setAnswers({
                          ...answers,
                          content: toggleSelection(answers.content, item),
                        })
                      }
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {area === 4 && (
            <fieldset>
              <legend>¿De dónde partimos visualmente?</legend>
              {radioChoices(
                "demo-identity",
                [
                  "Ya tengo una identidad",
                  "Necesito organizarla",
                  "Aún no la he definido",
                ],
                answers.identity,
                (identity) => setAnswers({ ...answers, identity }),
              )}
            </fieldset>
          )}
          {area === 5 && (
            <div className="vh-field">
              <label htmlFor="demo-note">
                ¿Qué no puede quedarse por fuera?
              </label>
              <textarea
                id="demo-note"
                rows={3}
                value={answers.note}
                maxLength={400}
                onChange={(event) =>
                  setAnswers({ ...answers, note: event.target.value })
                }
              />
            </div>
          )}
        </div>
        <aside className="vh-demo-summary">
          <p>ASÍ SE ORGANIZA TU IDEA</p>
          <h4>Un punto de partida claro.</h4>
          <dl>
            <dt>Negocio</dt>
            <dd>{answers.business || "Por definir"}</dd>
            <dt>Objetivo</dt>
            <dd>{answers.goal}</dd>
            <dt>Voz de marca</dt>
            <dd>{answers.voice}</dd>
            <dt>Contenido</dt>
            <dd>{answers.content.join(" · ") || "Por definir"}</dd>
            <dt>Identidad</dt>
            <dd>{answers.identity}</dd>
          </dl>
        </aside>
      </div>
      <div className="vh-demo-controls">
        <button
          type="button"
          className="vh-text-link"
          disabled={area === 0}
          onClick={() => choose(area - 1, true)}
        >
          <ArrowLeft size={15} /> Anterior
        </button>
        {area < 5 ? (
          <button
            type="button"
            className="vh-text-link"
            onClick={() => choose(area + 1, true)}
          >
            Siguiente área <ArrowRight size={15} />
          </button>
        ) : (
          <button type="button" className="vh-text-link" onClick={download}>
            <Download size={15} /> Descargar ejemplo (.txt)
          </button>
        )}
      </div>
      <button
        type="button"
        className="vh-demo-reset"
        onClick={() => {
          setAnswers(initialAnswers);
          choose(0, true);
        }}
      >
        <RotateCcw size={12} /> Reiniciar demostración
      </button>
    </div>
  );
}
