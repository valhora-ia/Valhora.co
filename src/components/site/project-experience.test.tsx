import {
  fireEvent,
  render,
  screen,
  cleanup,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import ProjectContact from "./ProjectContact";
import WebformsExperience from "./WebformsExperience";
import {
  buildProjectMessage,
  recommendService,
  toggleSelection,
  whatsappDraftUrl,
  type ProjectPlan,
} from "./project-plan";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});
const plan: ProjectPlan = {
  service: "landing",
  goal: "Promocionar una oferta",
  sections: ["Oferta", "Beneficios", "Contacto"],
  features: ["WhatsApp", "Funciones con IA"],
};
const message = "Quiero presentar café & diseño.\nMi campaña: Bogotá / 2026.";

function fillContact(name = "  María & José  ") {
  fireEvent.change(screen.getByLabelText(/Tu nombre/), {
    target: { value: name },
  });
  fireEvent.change(screen.getByLabelText(/Tu empresa/), {
    target: { value: "  Estudio Ñ  " },
  });
  fireEvent.change(screen.getByLabelText(/Cuéntanos tu idea/), {
    target: { value: message },
  });
  fireEvent.submit(
    screen
      .getByRole("button", { name: /Preparar mi mensaje/ })
      .closest("form")!,
  );
}

describe("a project idea reaches the contact intact", () => {
  it("keeps reserved characters and the selected scope in the WhatsApp and email drafts", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(
      <ProjectContact
        selectedService="landing"
        onSelectService={() => {}}
        plan={plan}
        onClearPlan={() => {}}
      />,
    );
    expect(screen.queryByRole("link", { name: /Abrir WhatsApp/ })).toBeNull();
    fillContact();
    const link = screen.getByRole("link", { name: /Abrir WhatsApp/ });
    const text = new URL(link.getAttribute("href")!).searchParams.get("text")!;
    expect(text).toContain("Soy María & José, de Estudio Ñ.");
    expect(text).toContain(
      "Secciones iniciales: Oferta, Beneficios, Contacto.",
    );
    expect(text).toContain("Me gustaría evaluar: WhatsApp, Funciones con IA.");
    expect(text).toContain(message);
    expect(
      new URL(
        screen.getByRole("link", { name: /Usar correo/ }).getAttribute("href")!,
      ).searchParams.get("body"),
    ).toBe(text);
    fireEvent.click(screen.getByRole("button", { name: /Copiar mensaje/ }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(text));
    expect(await screen.findByText("Mensaje copiado.")).toBeVisible();
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "Listo para conversar." }),
      ).toHaveFocus(),
    );
    fireEvent.click(screen.getByRole("button", { name: /Editar mi mensaje/ }));
    expect(screen.getByLabelText(/Tu nombre/)).toHaveValue("  María & José  ");
    expect(screen.getByLabelText(/Cuéntanos tu idea/)).toHaveValue(message);
  });

  it("removes a previous configuration when the visitor changes service", () => {
    function Harness() {
      const [service, setService] = useState("landing");
      const [selectedPlan, setPlan] = useState<ProjectPlan | null>(plan);
      return (
        <ProjectContact
          selectedService={service}
          onSelectService={(next) => {
            setService(next);
            setPlan(null);
          }}
          plan={selectedPlan}
          onClearPlan={() => setPlan(null)}
        />
      );
    }
    render(<Harness />);
    expect(screen.getByText("LA IDEA QUE ARMASTE")).toBeVisible();
    fireEvent.click(screen.getByRole("radio", { name: /Rediseño web/ }));
    fillContact();
    const text = new URL(
      screen
        .getByRole("link", { name: /Abrir WhatsApp/ })
        .getAttribute("href")!,
    ).searchParams.get("text")!;
    expect(text).toContain("Me interesa: Rediseño web.");
    expect(text).not.toContain("Secciones iniciales");
    expect(text).not.toContain("Funciones con IA");
  });

  it("does not prepare a message from a blank name", () => {
    render(
      <ProjectContact
        selectedService="corporativa"
        onSelectService={() => {}}
        plan={null}
        onClearPlan={() => {}}
      />,
    );
    fillContact("   ");
    expect(screen.getByRole("alert")).toBeVisible();
    expect(screen.queryByRole("link", { name: /Abrir WhatsApp/ })).toBeNull();
  });

  it("treats recommendations as formats and never carries an incompatible plan", () => {
    expect(["empresa", "oferta", "renovar"].map(recommendService)).toEqual([
      "corporativa",
      "landing",
      "rediseno",
    ]);
    const text = buildProjectMessage({
      name: "Juan",
      company: "",
      message,
      service: "corporativa",
      plan,
    });
    expect(text).toContain("Web corporativa");
    expect(text).not.toContain("Secciones iniciales");
    expect(new URL(whatsappDraftUrl(text)).searchParams.get("text")).toBe(text);
    expect(
      toggleSelection(toggleSelection(["WhatsApp"], "Formulario"), "WhatsApp"),
    ).toEqual(["Formulario"]);
  });
});

describe("the Webforms demonstration", () => {
  it("downloads the edited example as a text file without contacting a server", () => {
    vi.useFakeTimers();
    const createObjectURL = vi.fn((_blob: Blob) => "blob:valhora-example");
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    render(<WebformsExperience />);
    fireEvent.change(screen.getByLabelText("¿Qué hace tu negocio?"), {
      target: { value: "Una marca de café" },
    });
    fireEvent.click(screen.getByRole("tab", { name: /Cierre/ }));
    fireEvent.click(screen.getByRole("button", { name: /Descargar ejemplo/ }));
    expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
    expect(createObjectURL.mock.calls[0][0].size).toBeGreaterThan(100);
    expect(click).toHaveBeenCalledOnce();
    const downloaded = click.mock.instances[0] as unknown as HTMLAnchorElement;
    expect(downloaded.download).toBe("ejemplo-brief-valhora.txt");
    expect(downloaded.href).toBe("blob:valhora-example");
    vi.runAllTimers();
  });
  it("preserves edited answers across the six areas and resets them explicitly", () => {
    render(<WebformsExperience />);
    fireEvent.change(screen.getByLabelText("¿Qué hace tu negocio?"), {
      target: { value: "Una marca de café" },
    });
    fireEvent.click(screen.getByRole("tab", { name: /Objetivo/ }));
    fireEvent.click(screen.getByRole("radio", { name: "Mostrar mi trabajo" }));
    fireEvent.click(screen.getByRole("tab", { name: /Negocio/ }));
    expect(screen.getByLabelText("¿Qué hace tu negocio?")).toHaveValue(
      "Una marca de café",
    );
    expect(screen.getByText("Mostrar mi trabajo")).toBeVisible();
    fireEvent.keyDown(screen.getByRole("tab", { name: /Negocio/ }), {
      key: "End",
    });
    expect(
      screen.getByRole("button", { name: /Descargar ejemplo/ }),
    ).toBeVisible();
    fireEvent.click(
      screen.getByRole("button", { name: /Reiniciar demostración/ }),
    );
    expect(screen.getByLabelText("¿Qué hace tu negocio?")).toHaveValue(
      "Un estudio de arquitectura",
    );
  });
});
