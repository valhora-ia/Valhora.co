import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import symbol from "@/assets/valhora-symbol.png";

const links = [
  { label: "Nuestro trabajo", href: "#trabajo" },
  { label: "Servicios", href: "#servicios" },
  { label: "El proceso", href: "#proceso" },
];

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);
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
        {links.map((link) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </nav>
      <a href="#contacto" className="vh-nav-cta">
        Hablemos <ArrowUpRight size={16} aria-hidden="true" />
      </a>
      <button
        ref={toggle}
        type="button"
        className="vh-menu-toggle"
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={open}
        aria-controls="vh-mobile-menu"
        onClick={() => setOpen(!open)}
      >
        {open ? <X size={23} /> : <Menu size={23} />}
      </button>
      <nav
        id="vh-mobile-menu"
        className="vh-mobile-menu"
        aria-label="Navegación móvil"
        hidden={!open}
      >
        {links.map((link) => (
          <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
            {link.label}
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        ))}
        <a href="#contacto" onClick={() => setOpen(false)}>
          Hablemos de tu proyecto <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </nav>
    </header>
  );
}
