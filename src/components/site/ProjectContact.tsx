import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Mail,
  MessageCircle,
  X,
} from "lucide-react";
import { contact, services } from "./site-content";
import {
  buildProjectMessage,
  whatsappDraftUrl,
  type ProjectPlan,
} from "./project-plan";

export default function ProjectContact({
  selectedService,
  onSelectService,
  plan,
  onClearPlan,
}: {
  selectedService: string;
  onSelectService: (service: string) => void;
  plan: ProjectPlan | null;
  onClearPlan: () => void;
}) {
  const [draft, setDraft] = useState<{ text: string; url: string } | null>(
    null,
  );
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState("");
  const nameInput = useRef<HTMLInputElement>(null);
  const summaryTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    setDraft(null);
    setCopyStatus("");
  }, [selectedService, plan]);
  useEffect(() => {
    if (draft) summaryTitle.current?.focus();
  }, [draft]);
  function prepare(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const company = String(form.get("company") || "").trim();
    const message = String(form.get("message") || "").trim();
    if (name.length < 2 || message.length < 10) {
      setError(
        "Escribe tu nombre y cuéntanos un poco más sobre el proyecto (mínimo 10 caracteres).",
      );
      return;
    }
    const text = buildProjectMessage({
      name,
      company,
      message,
      service: selectedService,
      plan,
    });
    setError("");
    setDraft({
      text,
      url: whatsappDraftUrl(text),
    });
  }
  return (
    <div className="vh-contact-card" id="tu-proyecto" tabIndex={-1}>
      <form onSubmit={prepare} hidden={Boolean(draft)}>
        {plan && plan.service === selectedService && (
          <div className="vh-contact-plan">
            <div>
              <span>LA IDEA QUE ARMASTE</span>
              <strong>{plan.goal}</strong>
              <p>{plan.sections.join(" · ")}</p>
              {plan.features.length > 0 && (
                <p>Por evaluar: {plan.features.join(", ")}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClearPlan}
              aria-label="Quitar estructura del mensaje"
            >
              <X size={16} />
            </button>
          </div>
        )}
        <fieldset>
          <legend>¿Qué tienes en mente?</legend>
          <div className="vh-contact-options">
            {[
              ...services.map((item) => ({ id: item.id, name: item.name })),
              { id: "orientacion", name: "Necesito orientación" },
            ].map((item) => (
              <label
                key={item.id}
                className={selectedService === item.id ? "is-selected" : ""}
              >
                <input
                  type="radio"
                  name="service"
                  value={item.id}
                  checked={selectedService === item.id}
                  onChange={() => onSelectService(item.id)}
                />
                <span>{item.name}</span>
                {selectedService === item.id && (
                  <Check size={14} aria-hidden="true" />
                )}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="vh-field-row">
          <div className="vh-field">
            <label htmlFor="contact-name">
              Tu nombre <span aria-hidden="true">*</span>
            </label>
            <input
              id="contact-name"
              ref={nameInput}
              name="name"
              autoComplete="name"
              placeholder="¿Cómo te llamas?"
              required
              minLength={2}
              maxLength={80}
            />
          </div>
          <div className="vh-field">
            <label htmlFor="contact-company">
              Tu empresa <span className="vh-optional">(opcional)</span>
            </label>
            <input
              id="contact-company"
              name="company"
              autoComplete="organization"
              placeholder="Nombre de tu negocio"
              maxLength={100}
            />
          </div>
        </div>
        <div className="vh-field">
          <label htmlFor="contact-message">
            Cuéntanos tu idea <span aria-hidden="true">*</span>
          </label>
          <textarea
            id="contact-message"
            name="message"
            placeholder="Qué haces, qué necesitas y qué te gustaría lograr con tu web…"
            rows={3}
            required
            minLength={10}
            maxLength={1500}
            aria-describedby={error ? "contact-error" : undefined}
          />
        </div>
        {error && (
          <p id="contact-error" role="alert" className="vh-form-error">
            {error}
          </p>
        )}
        <button type="submit" className="vh-button vh-button-primary">
          Preparar mi mensaje <ArrowUpRight size={18} aria-hidden="true" />
        </button>
        <p className="vh-form-note">
          Revisarás tu mensaje antes de abrir WhatsApp. El envío lo completas
          allí.
        </p>
      </form>
      {draft && (
        <div className="vh-contact-summary" role="status">
          <span className="vh-summary-icon">
            <Check size={24} />
          </span>
          <h3 ref={summaryTitle} tabIndex={-1}>
            Listo para conversar.
          </h3>
          <p>
            Este es tu mensaje. Puedes editarlo o abrirlo en WhatsApp para
            enviarlo.
          </p>
          <pre>{draft.text}</pre>
          <a
            href={draft.url}
            target="_blank"
            rel="noopener noreferrer"
            className="vh-button vh-button-primary"
          >
            Abrir WhatsApp <MessageCircle size={18} aria-hidden="true" />
          </a>
          <div className="vh-summary-alternatives">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(draft.text);
                  setCopyStatus("Mensaje copiado.");
                } catch {
                  setCopyStatus(
                    "Puedes seleccionar y copiar el texto de arriba.",
                  );
                }
              }}
            >
              <Copy size={14} aria-hidden="true" /> Copiar mensaje
            </button>
            <a
              href={`mailto:${contact.email}?subject=${encodeURIComponent("Mi proyecto web con Valhora")}&body=${encodeURIComponent(draft.text)}`}
            >
              <Mail size={14} aria-hidden="true" /> Usar correo
            </a>
          </div>
          {copyStatus && (
            <p role="status" className="vh-copy-status">
              {copyStatus}
            </p>
          )}
          <button
            type="button"
            className="vh-text-link"
            onClick={() => {
              setDraft(null);
              requestAnimationFrame(() => nameInput.current?.focus());
            }}
          >
            <ArrowLeft size={16} aria-hidden="true" /> Editar mi mensaje
          </button>
        </div>
      )}
    </div>
  );
}
