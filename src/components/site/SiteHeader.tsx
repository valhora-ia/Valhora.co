import { useEffect, useState } from "react";
import { ArrowUpRight, Grid2X2 } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import symbol from "@/assets/valhora-symbol.png";

const links = [
  {
    label: "Nuestro trabajo",
    href: "#trabajo",
    description: "Webforms, de la estructura al detalle.",
    preview: "work",
  },
  {
    label: "Servicios",
    href: "#servicios",
    description: "El formato que necesita tu negocio.",
    preview: "services",
  },
  {
    label: "El proceso",
    href: "#proceso",
    description: "Lo que construimos y revisamos contigo.",
    preview: "process",
  },
  {
    label: "Hablemos",
    href: "#contacto",
    description: "Tu siguiente web empieza con una idea.",
    preview: "contact",
  },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("#inicio");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) setActive(`#${entry.target.id}`);
      },
      { rootMargin: "-15% 0px -65% 0px", threshold: 0 },
    );
    document
      .querySelectorAll(".vh-site main > section[id]")
      .forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);
  return (
    <header className="vh-header">
      <a
        href="#inicio"
        className="vh-brand"
        aria-label="Valhora, ir al inicio"
        onClick={() => setOpen(false)}
      >
        <img src={symbol} width="38" height="38" alt="" />
        <span>VALHORA</span>
      </a>
      <nav className="vh-desktop-nav" aria-label="Navegación principal">
        {links.slice(0, 3).map((link) => (
          <a
            key={link.href}
            href={link.href}
            aria-current={active === link.href ? "location" : undefined}
          >
            {link.label}
          </a>
        ))}
      </nav>
      <a href="#contacto" className="vh-nav-cta">
        Hablemos <ArrowUpRight size={16} aria-hidden="true" />
      </a>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button
            type="button"
            className="vh-explore-trigger"
            aria-label="Explorar Valhora"
          >
            <Grid2X2 size={18} aria-hidden="true" />
            <span>Explorar</span>
          </button>
        </DialogTrigger>
        <DialogContent className="vh-project-dialog vh-explore-dialog">
          <div className="vh-dialog-scroll">
            <DialogHeader>
              <p className="vh-eyebrow">VALHORA</p>
              <DialogTitle>Elige por dónde empezar.</DialogTitle>
              <DialogDescription>
                Conoce el trabajo, encuentra tu formato o cuéntanos qué tienes
                en mente.
              </DialogDescription>
            </DialogHeader>
            <nav
              className="vh-explore-grid"
              aria-label="Explorar las secciones de Valhora"
            >
              {links.map((link, index) => (
                <DialogClose asChild key={link.href}>
                  <a
                    href={link.href}
                    aria-current={active === link.href ? "location" : undefined}
                    className={`vh-explore-card vh-explore-${link.preview}`}
                  >
                    <div className="vh-explore-preview" aria-hidden="true">
                      {link.preview === "work" ? (
                        <img
                          src="/images/webforms-desktop.jpg"
                          width="1280"
                          height="720"
                          alt=""
                        />
                      ) : link.preview === "services" ? (
                        <div className="vh-explore-pages">
                          <i />
                          <i />
                          <i />
                        </div>
                      ) : link.preview === "process" ? (
                        <div className="vh-explore-timeline">
                          <i>01</i>
                          <span />
                          <i>02</i>
                          <span />
                          <i>03</i>
                        </div>
                      ) : (
                        <img
                          className="vh-explore-symbol"
                          src={symbol}
                          width="120"
                          height="120"
                          alt=""
                        />
                      )}
                    </div>
                    <span className="vh-explore-card-title">
                      <span>
                        <small>0{index + 1}</small>
                        {link.label}
                      </span>
                      <ArrowUpRight size={20} aria-hidden="true" />
                    </span>
                    <span className="vh-explore-description">
                      {link.description}
                    </span>
                  </a>
                </DialogClose>
              ))}
            </nav>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
