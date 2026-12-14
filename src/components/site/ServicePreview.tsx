import { useState } from "react";
import { ArrowUpRight, Check } from "lucide-react";

export default function ServicePreview({ service }: { service: string }) {
  const [page, setPage] = useState("Inicio");
  const [after, setAfter] = useState(true);
  const [requested, setRequested] = useState(false);
  const corporate = service === "corporativa";
  const redesign = service === "rediseno";
  const pageCopy: Record<string, string> = {
    Inicio: "Lo que hace especial a tu empresa.",
    Servicios: "Cada servicio, bien explicado.",
    Contacto: "Una conversación empieza aquí.",
  };
  return (
    <div className="vh-service-example">
      <div className="vh-example-caption">
        <span>Ejemplo interactivo</span>
        {redesign ? (
          <div
            className="vh-example-switch"
            role="group"
            aria-label="Comparar ejemplo de rediseño"
          >
            <button
              type="button"
              aria-pressed={!after}
              onClick={() => setAfter(false)}
            >
              Antes
            </button>
            <button
              type="button"
              aria-pressed={after}
              onClick={() => setAfter(true)}
            >
              Después
            </button>
          </div>
        ) : (
          <span>
            {corporate
              ? "Explora las páginas ↓"
              : "Prueba la llamada a la acción ↓"}
          </span>
        )}
      </div>
      <div
        className={`vh-example-browser ${redesign && !after ? "is-before" : ""}`}
      >
        <div className="vh-example-header">
          <span>
            Tu marca<span className="vh-example-brand-dot">.</span>
          </span>
          {corporate ? (
            <nav aria-label="Páginas del ejemplo">
              {["Inicio", "Servicios", "Contacto"].map((item) => (
                <button
                  type="button"
                  key={item}
                  aria-pressed={page === item}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              ))}
            </nav>
          ) : (
            <span className="vh-example-header-detail">
              {redesign
                ? after
                  ? "Diseño renovado"
                  : "Sitio por renovar"
                : "Una oferta"}
            </span>
          )}
        </div>
        <div className="vh-example-body">
          <div className="vh-example-copy" aria-live="polite">
            <p>
              {corporate
                ? pageCopy[page]
                : redesign
                  ? after
                    ? "Tu oferta se entiende a primera vista."
                    : "Mucho contenido. Poca jerarquía."
                  : "Una oferta que merece toda la atención."}
            </p>
            <span className="vh-example-line" />
            <span className="vh-example-line short" />
            {corporate && page === "Contacto" ? (
              <div className="vh-example-contact">
                <span>Nombre</span>
                <span>¿En qué podemos ayudarte?</span>
              </div>
            ) : (
              <button
                type="button"
                className="vh-example-cta"
                onClick={() => setRequested(!requested)}
                aria-pressed={requested}
              >
                {requested ? (
                  <>
                    <Check size={12} /> Consulta iniciada
                  </>
                ) : (
                  <>
                    {corporate ? "Conocer más" : "Pedir información"}{" "}
                    <ArrowUpRight size={12} />
                  </>
                )}
              </button>
            )}
            {requested && (
              <span className="vh-example-feedback" role="status">
                En tu web, esta acción abriría el contacto.
              </span>
            )}
          </div>
          <div className="vh-example-composition" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </div>
        {corporate && (
          <div className="vh-example-pages" aria-hidden="true">
            <span>Empresa</span>
            <span>Servicios</span>
            <span>Trabajo</span>
          </div>
        )}
        {!corporate && !redesign && (
          <div className="vh-example-conversion" aria-hidden="true">
            <span>Oferta</span>
            <i />
            <span>Beneficios</span>
            <i />
            <span>Consulta</span>
          </div>
        )}
      </div>
    </div>
  );
}
