import { useId, useState } from "react";
import { Columns2 } from "lucide-react";

export default function ProjectComparison() {
  const [structure, setStructure] = useState(38);
  const id = useId();
  return (
    <div className="vh-comparison">
      <div className="vh-comparison-stage">
        <img
          src="/images/webforms-desktop.jpg"
          width="1280"
          height="720"
          alt="Pantalla real de acceso a Valhora Webforms, con identidad violeta y azul"
          loading="lazy"
          decoding="async"
        />
        <div
          className="vh-comparison-wireframe"
          style={{ clipPath: `inset(0 ${100 - structure}% 0 0)` }}
          aria-hidden="true"
        >
          <div className="vh-wire-window">
            <div className="vh-wire-form">
              <span>VALHORA · WEBFORMS</span>
              <strong>Accede a tu cuestionario</strong>
              <p>El punto de partida de tu proyecto.</p>
              <i>Correo</i>
              <i>Contraseña</i>
              <b>Iniciar sesión →</b>
              <em>Continuar con Google</em>
            </div>
            <div className="vh-wire-art">
              <strong>
                Un buen proyecto comienza con las preguntas correctas.
              </strong>
              <div>
                <span>↗</span>
              </div>
            </div>
          </div>
        </div>
        <span
          className="vh-comparison-divider"
          style={{ left: `${structure}%` }}
          aria-hidden="true"
        >
          <Columns2 size={16} />
        </span>
      </div>
      <div className="vh-comparison-control">
        <label htmlFor={id}>Descubre qué hay detrás del diseño</label>
        <div>
          <span>Esquema</span>
          <span>Diseño final</span>
        </div>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          value={structure}
          onChange={(event) => setStructure(Number(event.target.value))}
          aria-valuetext={`${structure}% esquema y ${100 - structure}% diseño final`}
        />
      </div>
      <p className="vh-comparison-note">
        Captura real del producto y esquema ilustrativo de su estructura.
      </p>
    </div>
  );
}
