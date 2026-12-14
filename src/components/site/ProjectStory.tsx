import { ArrowRight, ArrowUpRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import ProjectComparison from "./ProjectComparison";
import WebformsExperience from "./WebformsExperience";

export default function ProjectStory() {
  return (
    <Dialog>
      <article className="vh-case">
        <div className="vh-case-visual">
          <div className="vh-browser-bar" aria-hidden="true">
            <span className="vh-browser-dots">
              <i />
              <i />
              <i />
            </span>
            <span>Valhora Webforms</span>
            <ArrowUpRight size={15} />
          </div>
          <ProjectComparison />
          <DialogTrigger asChild>
            <button
              type="button"
              className="vh-case-open"
              aria-label="Explorar el proyecto Valhora Webforms"
            >
              Entra en la experiencia{" "}
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </DialogTrigger>
        </div>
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
            Una conversación mejor organizada.
            <br />
            Un proyecto que empieza con contexto.
          </p>
          <p className="vh-case-description">
            Creamos nuestra herramienta para recoger lo que importa antes de
            diseñar: el negocio, sus objetivos, el contenido y la identidad. Del
            primer acceso a un brief que se puede guardar y exportar.
          </p>
          <DialogTrigger asChild>
            <button className="vh-text-link" type="button">
              Conoce cómo lo hicimos <ArrowRight size={18} aria-hidden="true" />
            </button>
          </DialogTrigger>
        </div>
      </article>
      <div className="vh-case-storyline">
        <div>
          <span>01 / EL RETO</span>
          <p>Reunir el contexto sin perderlo entre mensajes y archivos.</p>
        </div>
        <div>
          <span>02 / LA DECISIÓN</span>
          <p>
            Un recorrido por áreas, con preguntas que ayudan a pensar el
            proyecto.
          </p>
        </div>
        <div>
          <span>03 / LA ENTREGA</span>
          <p>
            Acceso, respuestas guardadas y un brief que el equipo puede
            consultar y exportar.
          </p>
        </div>
      </div>
      <DialogContent className="vh-project-dialog vh-case-dialog">
        <div className="vh-dialog-scroll">
          <DialogHeader>
            <p className="vh-eyebrow">DENTRO DE WEBFORMS</p>
            <DialogTitle>Del contexto a un brief.</DialogTitle>
            <DialogDescription>
              Una herramienta propia de Valhora. Esta muestra resume seis áreas
              del producto para que puedas probar su lógica de interacción.
            </DialogDescription>
          </DialogHeader>
          <WebformsExperience />
          <p className="vh-case-product-note">
            El producto completo incluye acceso con cuenta, guardado de
            respuestas y exportación en PDF. Esta demo usa datos de ejemplo y
            permite descargar un resumen en texto.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
