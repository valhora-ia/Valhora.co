import { useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Plus } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { services } from "./site-content";
import {
  projectFeatures,
  projectGoals,
  recommendService,
  sectionsForService,
  toggleSelection,
  type ProjectPlan,
} from "./project-plan";

export default function ProjectPlanner({
  onApply,
}: {
  onApply: (plan: ProjectPlan) => void;
}) {
  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState("empresa");
  const [sections, setSections] = useState(sectionsForService("corporativa"));
  const [features, setFeatures] = useState<string[]>(["WhatsApp"]);
  const service = recommendService(goal);
  const serviceName = services.find((item) => item.id === service)!.name;
  const options = [
    ...new Set([
      ...sectionsForService(service),
      "Preguntas frecuentes",
      "Equipo",
      "Galería",
    ]),
  ];
  const selectedGoal = projectGoals.find((item) => item.id === goal)!;
  const plan: ProjectPlan = {
    service,
    goal: selectedGoal.name,
    sections,
    features,
  };

  return (
    <Dialog>
      <div className="vh-planner-invitation">
        <div className="vh-planner-invitation-symbol" aria-hidden="true">
          <Plus size={24} />
        </div>
        <div>
          <h3>Tu próxima web puede empezar aquí.</h3>
          <p>Elige un objetivo, sus secciones y lo que te gustaría conectar.</p>
        </div>
        <DialogTrigger asChild>
          <button type="button" className="vh-button vh-button-outline">
            Armar mi idea <ArrowUpRight size={17} aria-hidden="true" />
          </button>
        </DialogTrigger>
      </div>
      <DialogContent
        className="vh-project-dialog vh-planner-dialog"
        onCloseAutoFocus={(event) => {
          if (window.location.hash === "#tu-proyecto") event.preventDefault();
        }}
      >
        <div className="vh-dialog-scroll">
          <DialogHeader>
            <p className="vh-eyebrow">TU PRIMERA ESTRUCTURA</p>
            <DialogTitle>Imagina lo que podemos construir.</DialogTitle>
            <DialogDescription>
              Una primera idea para conversar. El alcance y el presupuesto los
              definimos contigo.
            </DialogDescription>
          </DialogHeader>
          <nav
            className="vh-planner-steps"
            aria-label="Pasos para armar mi idea"
          >
            {["Objetivo", "Secciones", "Conexiones"].map((label, index) => (
              <button
                type="button"
                key={label}
                aria-current={step === index ? "step" : undefined}
                onClick={() => setStep(index)}
              >
                <span>
                  {index < step ? (
                    <Check size={13} aria-hidden="true" />
                  ) : (
                    `0${index + 1}`
                  )}
                </span>
                {label}
              </button>
            ))}
          </nav>
          <p className="sr-only" role="status">
            Paso {step + 1} de 3:{" "}
            {["Objetivo", "Secciones", "Conexiones"][step]}
          </p>
          <div className="vh-planner-layout">
            <div className="vh-planner-choices">
              {step === 0 && (
                <fieldset>
                  <legend>¿Qué necesitas conseguir?</legend>
                  <div className="vh-planner-goals">
                    {projectGoals.map((item) => (
                      <label
                        key={item.id}
                        className={goal === item.id ? "is-selected" : ""}
                      >
                        <input
                          type="radio"
                          name="planner-goal"
                          value={item.id}
                          checked={goal === item.id}
                          onChange={() => {
                            setGoal(item.id);
                            setSections(
                              sectionsForService(recommendService(item.id)),
                            );
                          }}
                        />
                        <span>
                          <strong>{item.name}</strong>
                          <small>{item.description}</small>
                        </span>
                        {goal === item.id && (
                          <Check size={15} aria-hidden="true" />
                        )}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              {step === 1 && (
                <fieldset>
                  <legend>¿Qué debería encontrar el visitante?</legend>
                  <p>
                    Selecciona al menos una sección. Después la ajustamos
                    contigo.
                  </p>
                  <div className="vh-planner-checks">
                    {options.map((item) => (
                      <label key={item}>
                        <input
                          type="checkbox"
                          checked={sections.includes(item)}
                          disabled={
                            sections.length === 1 && sections.includes(item)
                          }
                          onChange={() => {
                            const selected = toggleSelection(sections, item);
                            setSections(
                              options.filter((option) =>
                                selected.includes(option),
                              ),
                            );
                          }}
                        />
                        <span>{item}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              {step === 2 && (
                <fieldset>
                  <legend>¿Qué quieres que pueda hacer?</legend>
                  <p>
                    Selecciona lo que te interesa evaluar, o continúa sin
                    extras.
                  </p>
                  <div className="vh-planner-checks">
                    {projectFeatures.map((item) => (
                      <label key={item}>
                        <input
                          type="checkbox"
                          checked={features.includes(item)}
                          onChange={() =>
                            setFeatures(toggleSelection(features, item))
                          }
                        />
                        <span>{item}</span>
                      </label>
                    ))}
                  </div>
                  <p className="vh-planner-scope-note">
                    Cada integración se revisa según el servicio y las
                    herramientas que utilices.
                  </p>
                </fieldset>
              )}
            </div>
            <aside
              className="vh-plan-map"
              aria-label="Vista previa de la estructura elegida"
            >
              <p>Tu idea toma forma</p>
              <h3>{serviceName}</h3>
              <div className="vh-plan-map-browser">
                <span>
                  Tu marca<span>↗</span>
                </span>
                <div className="vh-plan-map-body">
                  <i />
                  <i />
                  <i />
                  <span>Tu mensaje principal.</span>
                </div>
              </div>
              <ul>
                {sections.map((item, index) => (
                  <li key={item}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {item}
                  </li>
                ))}
              </ul>
              <p className="vh-plan-map-count" aria-live="polite">
                {sections.length}{" "}
                {sections.length === 1 ? "sección" : "secciones"} ·{" "}
                {features.length}{" "}
                {features.length === 1
                  ? "conexión por evaluar"
                  : "conexiones por evaluar"}
              </p>
            </aside>
          </div>
          <div className="vh-planner-controls">
            <button
              type="button"
              className="vh-text-link"
              disabled={step === 0}
              onClick={() => setStep(step - 1)}
            >
              <ArrowLeft size={16} /> Atrás
            </button>
            {step < 2 ? (
              <button
                type="button"
                className="vh-button vh-button-primary"
                onClick={() => setStep(step + 1)}
              >
                Continuar <ArrowRight size={16} />
              </button>
            ) : (
              <DialogClose asChild>
                <a
                  href="#tu-proyecto"
                  className="vh-button vh-button-primary"
                  onClick={() => onApply(plan)}
                >
                  Llevar mi idea al contacto <ArrowUpRight size={16} />
                </a>
              </DialogClose>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
