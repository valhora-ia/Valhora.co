import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import HeroScene from "./HeroScene";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("keeps the brand image without interactive transforms when reduced motion is preferred", () => {
  vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
    matches: query === "(prefers-reduced-motion)",
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => true,
  }));
  const { container } = render(<HeroScene />);
  const scene = container.querySelector(".vh-hero-scene")!;
  const object = container.querySelector(".vh-scene-object")!;
  const light = container.querySelector(".vh-scene-light")!;
  fireEvent.pointerMove(scene, {
    clientX: 350,
    clientY: 100,
    pointerType: "mouse",
  });
  expect(screen.getByRole("img", { name: /símbolo de Valhora/ })).toBeVisible();
  expect(object.getAttribute("style")).toBeNull();
  expect(light.getAttribute("style")).toBeNull();
});
